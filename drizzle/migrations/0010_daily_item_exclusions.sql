CREATE TABLE public.daily_item_exclusions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL,
  item_type TEXT NOT NULL CHECK (item_type IN ('habit', 'task')),
  item_id UUID NOT NULL,
  date DATE NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, item_type, item_id, date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.daily_item_exclusions TO authenticated;
GRANT ALL ON public.daily_item_exclusions TO service_role;

ALTER TABLE public.daily_item_exclusions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own daily exclusions"
ON public.daily_item_exclusions FOR SELECT TO authenticated
USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create their own daily exclusions"
ON public.daily_item_exclusions FOR INSERT TO authenticated
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update their own daily exclusions"
ON public.daily_item_exclusions FOR UPDATE TO authenticated
USING ((select auth.uid()) = user_id)
WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete their own daily exclusions"
ON public.daily_item_exclusions FOR DELETE TO authenticated
USING ((select auth.uid()) = user_id);

CREATE INDEX daily_item_exclusions_user_date_idx
ON public.daily_item_exclusions (user_id, date);

COMMENT ON TABLE public.daily_item_exclusions IS 'Excludes a habit or task from one day without deleting the underlying item or its history on other dates.';