alter table items
  add column if not exists place text,
  add column if not exists parent bigint references items(id) on delete cascade,
  add column if not exists paths text[],
  add column if not exists author text default (auth.jwt()->>'email');
create or replace function is_us() returns boolean language sql stable as
$$ select coalesce(auth.jwt()->>'email','') = 'us@example.com' $$;
