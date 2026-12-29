-- Size and place of the texts on Hoje, as each person arranged them.
-- Only adds an optional column: nothing existing changes, and the current
-- "own profile" policy already keeps each account to its own row.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS home_layout JSONB;
