-- Reject impossible or remote-image leaderboard rows sent with the public anon key. Pending: apply via SQL editor or `supabase db push`.
-- NOT VALID keeps existing rows and checks new ones. After cleaning old rows, run `validate constraint` on each.
alter table public.race_results
  drop constraint if exists race_results_top_speed_range,
  drop constraint if exists race_results_finish_position_range,
  drop constraint if exists race_results_nickname_length,
  drop constraint if exists race_results_cat_image_url_bucket;
-- top_speed must be present: the leaderboard sorts it descending, which puts nulls first.
alter table public.race_results
  add constraint race_results_top_speed_range check (top_speed is not null and top_speed between 0 and 10) not valid,
  -- A room holds 10 players, and up to 4 bots added before the others joined can still be in the race.
  add constraint race_results_finish_position_range check (finish_position between 1 and 14) not valid,
  add constraint race_results_nickname_length check (char_length(nickname) <= 16) not valid,
  -- Any Supabase project (or a local stack) so forks can use this file; the app itself only shows images from its own project.
  add constraint race_results_cat_image_url_bucket check (
    cat_image_url ~ '^(https://[a-z0-9]+\.supabase\.co|http://(localhost|127\.0\.0\.1):[0-9]+)/storage/v1/object/public/cats/[A-Za-z0-9_.-]+$'
  ) not valid;
