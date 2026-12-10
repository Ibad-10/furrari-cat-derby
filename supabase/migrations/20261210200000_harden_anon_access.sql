-- Tighten anon privileges and the cats bucket. Pending: apply via SQL editor or `supabase db push`.
revoke truncate, delete, references, trigger on public.rooms, public.players, public.race_results, public.roast_lines, public.leaderboard from anon, authenticated;
revoke update on public.players, public.race_results, public.roast_lines, public.leaderboard from anon, authenticated;
revoke insert on public.leaderboard from anon, authenticated;
revoke update on public.rooms from anon, authenticated;
grant update (status, started_at) on public.rooms to anon, authenticated;
drop policy if exists "public update players" on public.players;
drop policy if exists "public update rooms" on public.rooms;
create policy "public update room status" on public.rooms for update to anon, authenticated using (true) with check (status in ('lobby','racing','finished'));
update storage.buckets set file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif','image/heic'] where id = 'cats';
drop policy if exists "public upload cats" on storage.objects;
create policy "public upload cats" on storage.objects for insert to anon, authenticated with check (bucket_id = 'cats' and lower(storage.extension(name)) in ('jpg','jpeg','png','webp','gif','heic'));
create index if not exists players_room_id_idx on public.players(room_id);
create index if not exists race_results_room_id_idx on public.race_results(room_id);
-- QA cleanup
delete from public.race_results where nickname = 'QA Cat' and cat_id = 'qa';
delete from storage.objects where bucket_id = 'cats' and name like 'qa-%';
