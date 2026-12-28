-- Secures shared tasks:
--  * the recipient can no longer take over a task or move it to another account;
--  * sharing never reveals whether an e-mail has an account;
--  * either side can end the sharing.
-- Safe to run whether or not 20261228160000_shared_tasks.sql has been applied.
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS shared_with_email TEXT;

-- Who actually receives each task. The owner cannot read this table: a row here
-- means "this e-mail has an account".
CREATE TABLE IF NOT EXISTS public.task_shares (
  task_id UUID PRIMARY KEY REFERENCES public.tasks(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS task_shares_user_idx ON public.task_shares(user_id);
ALTER TABLE public.task_shares ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.task_shares FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.task_shares TO authenticated;
GRANT ALL ON public.task_shares TO service_role;
DROP POLICY IF EXISTS "own received shares" ON public.task_shares;
CREATE POLICY "own received shares" ON public.task_shares FOR SELECT TO authenticated
  USING (user_id = (SELECT auth.uid()));

DROP POLICY IF EXISTS "shared tasks read" ON public.tasks;
DROP POLICY IF EXISTS "shared tasks update" ON public.tasks;

-- Keep the shares that already exist, then drop the column that exposed them.
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'tasks' AND column_name = 'shared_with_user_id'
  ) THEN
    INSERT INTO public.task_shares (task_id, user_id)
    SELECT id, shared_with_user_id FROM public.tasks
    WHERE shared_with_user_id IS NOT NULL AND shared_with_user_id <> user_id
    ON CONFLICT (task_id) DO NOTHING;
    ALTER TABLE public.tasks DROP COLUMN shared_with_user_id;
  END IF;
END;
$$;

CREATE POLICY "shared tasks read" ON public.tasks FOR SELECT TO authenticated
  USING (EXISTS (SELECT 1 FROM public.task_shares s WHERE s.task_id = tasks.id AND s.user_id = (SELECT auth.uid())));
CREATE POLICY "shared tasks update" ON public.tasks FOR UPDATE TO authenticated
  USING (EXISTS (SELECT 1 FROM public.task_shares s WHERE s.task_id = tasks.id AND s.user_id = (SELECT auth.uid())))
  WITH CHECK (EXISTS (SELECT 1 FROM public.task_shares s WHERE s.task_id = tasks.id AND s.user_id = (SELECT auth.uid())));

-- RLS cannot compare old and new values, so a trigger protects ownership and
-- sharing. SECURITY INVOKER on purpose: inside share_task/unshare_task
-- current_user is the function owner, so only those may change the sharing.
CREATE OR REPLACE FUNCTION public.protect_task_ownership()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('authenticated', 'anon') THEN
    RETURN NEW;
  END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.shared_with_email := NULL;
  ELSIF NEW.id IS DISTINCT FROM OLD.id
     OR NEW.user_id IS DISTINCT FROM OLD.user_id
     OR NEW.shared_with_email IS DISTINCT FROM OLD.shared_with_email THEN
    RAISE EXCEPTION 'Não é permitido mudar o dono ou o compartilhamento da tarefa.' USING ERRCODE = '42501';
  END IF;
  RETURN NEW;
END;
$$;
DROP TRIGGER IF EXISTS t_tasks_protect_ownership ON public.tasks;
CREATE TRIGGER t_tasks_protect_ownership BEFORE INSERT OR UPDATE ON public.tasks
  FOR EACH ROW EXECUTE FUNCTION public.protect_task_ownership();

-- Same answer whether or not the e-mail has an account.
CREATE OR REPLACE FUNCTION public.share_task(p_task_id UUID, p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_email TEXT := lower(trim(p_email));
  v_target UUID;
BEGIN
  IF v_email IS NULL OR v_email = '' THEN
    RAISE EXCEPTION 'Informe um e-mail.';
  END IF;
  IF EXISTS (SELECT 1 FROM auth.users WHERE id = auth.uid() AND lower(email) = v_email) THEN
    RAISE EXCEPTION 'Esse é o seu próprio e-mail.';
  END IF;
  UPDATE public.tasks SET shared_with_email = v_email
   WHERE id = p_task_id AND user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tarefa não encontrada.';
  END IF;

  DELETE FROM public.task_shares WHERE task_id = p_task_id;
  SELECT id INTO v_target FROM auth.users WHERE lower(email) = v_email LIMIT 1;
  IF v_target IS NOT NULL THEN
    INSERT INTO public.task_shares (task_id, user_id) VALUES (p_task_id, v_target);
  END IF;
  RETURN v_email;
END;
$$;

-- The owner stops sharing, or the recipient leaves the task.
CREATE OR REPLACE FUNCTION public.unshare_task(p_task_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id = p_task_id AND user_id = auth.uid())
     AND NOT EXISTS (SELECT 1 FROM public.task_shares WHERE task_id = p_task_id AND user_id = auth.uid()) THEN
    RAISE EXCEPTION 'Tarefa não encontrada.';
  END IF;
  DELETE FROM public.task_shares WHERE task_id = p_task_id;
  UPDATE public.tasks SET shared_with_email = NULL WHERE id = p_task_id;
END;
$$;

REVOKE ALL ON FUNCTION public.share_task(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.unshare_task(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.share_task(UUID, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.unshare_task(UUID) TO authenticated;
