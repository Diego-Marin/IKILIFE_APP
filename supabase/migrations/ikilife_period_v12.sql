-- IKILIFE V12: cache independiente por periodo, sin borrar datos previos.
begin;
create table if not exists public.ikilife_period_balance (
 owner_id uuid not null, period text not null check (period in ('week','month','all')),
 fingerprint text not null, balance jsonb not null, updated_at timestamptz not null default now(),
 primary key (owner_id,period)
);
alter table public.ikilife_period_balance enable row level security;
revoke all on public.ikilife_period_balance from anon,authenticated;
grant select,insert,update on public.ikilife_period_balance to authenticated;
drop policy if exists iki_period_balance_owner on public.ikilife_period_balance;
create policy iki_period_balance_owner on public.ikilife_period_balance for all to authenticated
using (owner_id=auth.uid() and auth.uid()='8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid)
with check (owner_id=auth.uid() and auth.uid()='8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid);
commit;
