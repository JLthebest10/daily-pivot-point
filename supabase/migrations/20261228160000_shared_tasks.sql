-- Shared tasks: owner shares a task with another Cerebrum user by e-mail.
-- Both see the same row; checking it on one phone checks it on the other.
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS shared_with_user_id UUID REFERENCES auth.users ON DELETE SET NULL;
ALTER TABLE public.tasks ADD COLUMN IF NOT EXISTS shared_with_email TEXT;

DROP POLICY IF EXISTS "shared tasks read" ON public.tasks;
CREATE POLICY "shared tasks read" ON public.tasks FOR SELECT TO authenticated
  USING (auth.uid() = shared_with_user_id);
DROP POLICY IF EXISTS "shared tasks update" ON public.tasks;
CREATE POLICY "shared tasks update" ON public.tasks FOR UPDATE TO authenticated
  USING (auth.uid() = shared_with_user_id)
  WITH CHECK (auth.uid() = shared_with_user_id);

CREATE OR REPLACE FUNCTION public.share_task(p_task_id UUID, p_email TEXT)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_target UUID;
BEGIN
  SELECT id INTO v_target FROM auth.users WHERE lower(email) = lower(trim(p_email));
  IF v_target IS NULL THEN
    RAISE EXCEPTION 'Nenhum usuário do Cerebrum com esse e-mail.';
  END IF;
  IF v_target = auth.uid() THEN
    RAISE EXCEPTION 'Esse é o seu próprio e-mail.';
  END IF;
  UPDATE public.tasks
     SET shared_with_user_id = v_target, shared_with_email = lower(trim(p_email))
   WHERE id = p_task_id AND user_id = auth.uid();
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Tarefa não encontrada.';
  END IF;
  RETURN lower(trim(p_email));
END;
$$;
GRANT EXECUTE ON FUNCTION public.share_task(UUID, TEXT) TO authenticated;
