-- How each person's profile photo is drawn (style, framing, size and particles).
-- Only adds an optional column: nothing existing changes, and the current
-- "own profile" policy already keeps each account to its own row.
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_settings JSONB;
