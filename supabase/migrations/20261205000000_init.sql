-- 모든 사용자 데이터를 담는 단일 테이블. kind별 JSON 문서로 저장한다.
create table if not exists public.records (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  kind text not null check (kind in ('profile', 'meal', 'food', 'weight', 'workout', 'routine', 'exercise')),
  date date,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create index if not exists records_user_kind_date on public.records (user_id, kind, date);

alter table public.records enable row level security;

create policy "own records: select" on public.records for select using (auth.uid() = user_id);
create policy "own records: insert" on public.records for insert with check (auth.uid() = user_id);
create policy "own records: update" on public.records for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "own records: delete" on public.records for delete using (auth.uid() = user_id);

-- 실시간 동기화: 삭제 이벤트에도 user_id가 오도록 replica identity full
alter table public.records replica identity full;
alter publication supabase_realtime add table public.records;
