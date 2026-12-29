-- Fichas de treino, and how long each exercise took.
-- Only adds: no workout, exercise, load or session is changed or removed.
CREATE TABLE IF NOT EXISTS public.training_plans (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  name TEXT NOT NULL,
  level INT NOT NULL DEFAULT 1 CHECK (level BETWEEN 0 AND 2),
  kind TEXT NOT NULL DEFAULT 'week' CHECK (kind IN ('week', 'number')),
  active BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.training_plans TO authenticated;
GRANT ALL ON public.training_plans TO service_role;
ALTER TABLE public.training_plans ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own training plans" ON public.training_plans;
CREATE POLICY "own training plans" ON public.training_plans FOR ALL TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE INDEX IF NOT EXISTS training_plans_user_idx ON public.training_plans (user_id);
DROP TRIGGER IF EXISTS t_training_plans_upd ON public.training_plans;
CREATE TRIGGER t_training_plans_upd BEFORE UPDATE ON public.training_plans
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

ALTER TABLE public.workouts
  ADD COLUMN IF NOT EXISTS plan_id UUID REFERENCES public.training_plans ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS order_index INT NOT NULL DEFAULT 0,
  -- Deleting a workout would take its loads along: it is put away instead.
  ADD COLUMN IF NOT EXISTS archived BOOLEAN NOT NULL DEFAULT false;
CREATE INDEX IF NOT EXISTS workouts_plan_idx ON public.workouts (plan_id);

-- Seconds of training (pauses left out) when the set was checked: gives the time of each exercise.
ALTER TABLE public.exercise_sets ADD COLUMN IF NOT EXISTS done_sec INT;

-- Whoever already has workouts gets one ficha with all of them.
WITH owners AS (
  SELECT user_id, bool_or(cardinality(weekdays) > 0) AS by_day
  FROM public.workouts w
  WHERE NOT EXISTS (SELECT 1 FROM public.training_plans p WHERE p.user_id = w.user_id)
  GROUP BY user_id
), made AS (
  INSERT INTO public.training_plans (user_id, name, kind, active)
  SELECT user_id, 'Meus treinos', CASE WHEN by_day THEN 'week' ELSE 'number' END, true FROM owners
  RETURNING id, user_id
), numbered AS (
  SELECT id, user_id, row_number() OVER (PARTITION BY user_id ORDER BY created_at, id) AS n FROM public.workouts
)
UPDATE public.workouts w
SET plan_id = made.id, order_index = numbered.n
FROM made JOIN numbered USING (user_id)
WHERE numbered.id = w.id;

-- Tells the API about the new table and columns right away.
NOTIFY pgrst, 'reload schema';

-- Conferência: as três colunas devem mostrar "true".
SELECT
  to_regclass('public.training_plans') IS NOT NULL AS fichas,
  EXISTS (SELECT 1 FROM information_schema.columns
          WHERE table_schema = 'public' AND table_name = 'exercise_sets' AND column_name = 'done_sec') AS tempo,
  NOT EXISTS (SELECT 1 FROM public.workouts WHERE plan_id IS NULL AND NOT archived) AS treinos_na_ficha;
