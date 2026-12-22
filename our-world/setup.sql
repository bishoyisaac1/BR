-- غيّر الإيميل ده لنفس اللي في config.js قبل التشغيل
create or replace function is_us() returns boolean language sql stable as
$$ select coalesce(auth.jwt()->>'email','') = 'us@example.com' $$;

create table items (
  id bigint generated always as identity primary key,
  kind text not null, title text not null, body text, day date, path text
);
alter table items enable row level security;
create policy us_items on items for all to authenticated using (is_us()) with check (is_us());

insert into storage.buckets (id, name, public) values ('media','media',false);
create policy us_media on storage.objects for all to authenticated
  using (bucket_id='media' and is_us()) with check (bucket_id='media' and is_us());
