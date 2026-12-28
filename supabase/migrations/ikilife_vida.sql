-- Opcional. Ejecutar una vez en el proyecto de la sesión de Diario.
-- Cada usuario solo accede a sus propios elementos. Las tablas anteriores quedan intactas.
create table if not exists public.iki_vida (
  owner_id uuid not null references auth.users(id) on delete cascade,
  item_id text not null,
  payload jsonb not null,
  primary key(owner_id,item_id),
  check (jsonb_typeof(payload) = 'object' and payload ? 'id' and payload->>'id'=item_id
         and payload ? 'rev' and jsonb_typeof(payload->'rev')='number')
);
alter table public.iki_vida enable row level security;
revoke all on public.iki_vida from public, anon;
grant select,insert,update on public.iki_vida to authenticated;
do $$
begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='iki_vida' and policyname='iki_vida_owner') then
    create policy iki_vida_owner on public.iki_vida for all to authenticated
      using (owner_id=(select auth.uid())) with check (owner_id=(select auth.uid()));
  end if;
end $$;

-- Una edición atrasada de otro dispositivo no puede reemplazar una más reciente.
create or replace function public.iki_vida_check_revision() returns trigger
language plpgsql set search_path = '' as $$
begin
  if (new.payload->>'rev')::numeric <= (old.payload->>'rev')::numeric then
    return null;
  end if;
  return new;
end $$;
drop trigger if exists iki_vida_revision on public.iki_vida;
create trigger iki_vida_revision before update on public.iki_vida
for each row execute function public.iki_vida_check_revision();
