-- Góc học Kaeru: chạy toàn bộ file này trong Supabase > SQL Editor.
-- Chạy lại nhiều lần cũng không mất dữ liệu.

create table if not exists public.items (
  user_id uuid    not null default auth.uid() references auth.users (id) on delete cascade,
  id      text    not null check (id ~ '^[A-Za-z0-9_-]{1,80}$'),
  data    jsonb   not null default '{}'::jsonb check (octet_length(data::text) < 262144),
  deleted boolean not null default false,
  rev     bigint  not null default 0,
  primary key (user_id, id)
);

create index if not exists items_user_rev on public.items (user_id, rev);

-- rev do máy chủ đặt, để các thiết bị biết bản nào mới hơn
create or replace function public.items_set_rev() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.rev := greatest(
    (extract(epoch from clock_timestamp()) * 1000000)::bigint,
    case when tg_op = 'UPDATE' then old.rev + 1 else 0 end
  );
  return new;
end $$;

drop trigger if exists items_rev on public.items;
create trigger items_rev before insert or update on public.items
  for each row execute function public.items_set_rev();

-- Mỗi người chỉ đọc và ghi được dữ liệu của chính mình.
-- Không cấp quyền DELETE: xoá trong trang là đánh dấu deleted = true.
alter table public.items enable row level security;
revoke all on public.items from anon, authenticated;
grant select, insert, update on public.items to authenticated;

drop policy if exists "items_select_own" on public.items;
drop policy if exists "items_insert_own" on public.items;
drop policy if exists "items_update_own" on public.items;
create policy "items_select_own" on public.items for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "items_insert_own" on public.items for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "items_update_own" on public.items for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Bật cập nhật tức thì giữa các thiết bị
do $$ begin
  if not exists (select 1 from pg_publication_tables
                 where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'items') then
    alter publication supabase_realtime add table public.items;
  end if;
end $$;
