begin;
-- Ejecutar una vez en SQL Editor. No elimina ni cambia registros existentes.
create table if not exists public.ikilife_daily_entries (
 id uuid primary key, owner_id uuid not null default auth.uid(), day date not null,
 narrative text not null, records jsonb not null, created_at timestamptz not null default now()
);
alter table public.ikilife_daily_entries enable row level security;
revoke all on public.ikilife_daily_entries from anon, authenticated;
grant select on public.ikilife_daily_entries to authenticated;
drop policy if exists iki_daily_read on public.ikilife_daily_entries;
create policy iki_daily_read on public.ikilife_daily_entries for select to authenticated using (owner_id = auth.uid() and auth.uid() = '8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid);
-- BrainDump es la fuente única del relato. El historial diario conserva solo metadatos.
alter table public.ikilife_daily_entries add column if not exists idea_id bigint;
create table if not exists public.ikilife_week_balance (
 owner_id uuid primary key, fingerprint text not null, balance jsonb not null,
 updated_at timestamptz not null default now()
);
alter table public.ikilife_week_balance enable row level security;
revoke all on public.ikilife_week_balance from anon, authenticated;
grant select,insert,update on public.ikilife_week_balance to authenticated;
drop policy if exists iki_balance_owner on public.ikilife_week_balance;
create policy iki_balance_owner on public.ikilife_week_balance for all to authenticated
using (owner_id=auth.uid() and auth.uid()='8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid)
with check (owner_id=auth.uid() and auth.uid()='8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid);
-- Migrar relatos anteriores sin repetir el contenido ya guardado en BrainDump.
do $$
declare d record; linked bigint;
begin
 for d in select id,day,narrative,created_at from public.ikilife_daily_entries where idea_id is null and length(narrative)>0 and owner_id='8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid order by created_at loop
  select i.id into linked from public.ideas_logs i where i.content=d.narrative and (i.created_at at time zone 'America/Bogota')::date=d.day order by i.id limit 1;
  if linked is null then
   insert into public.ideas_logs(content,created_at) values(d.narrative,(d.day + (d.created_at at time zone 'America/Bogota')::time) at time zone 'America/Bogota') returning id into linked;
  end if;
  update public.ikilife_daily_entries set idea_id=linked,narrative='' where id=d.id;
 end loop;
end $$;
create or replace function public.ikilife_save_day(p_id uuid,p_day date,p_narrative text,p_records jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; h record; n text; s text; m bigint; v integer; t bigint; old_day date; linked bigint;
begin
 if auth.uid() is distinct from '8c546182-a28c-424a-a505-7ef6f8e2bcaf'::uuid then raise exception 'Acceso no autorizado'; end if;
 if p_id is null or p_day is null or p_day > (now() at time zone 'America/Bogota')::date or p_day < (now() at time zone 'America/Bogota')::date-30 or p_narrative is null or length(p_narrative) not between 1 and 8000 or jsonb_typeof(p_records) is distinct from 'array' or jsonb_array_length(p_records)>80 then raise exception 'Registro inválido'; end if;
 perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended('ikilife-daily-owner',0));
 select day into old_day from public.ikilife_daily_entries where id=p_id and owner_id=auth.uid();
 if found then return jsonb_build_object('ok',true,'repeated',true); end if;
 for r in select value from jsonb_array_elements(p_records) loop
  s:=r->>'status';
  case r->>'kind'
  when 'habit' then
   n:=r->>'name';
   select habit_name,project_tag into h from public.habit_logs where habit_name=n order by id desc limit 1;
   if not found or s is null or s not in ('done','not_done','partial','planned','unknown') then raise exception 'Hábito inválido'; end if;
   if s in ('done','not_done') then
    update public.habit_logs set is_completed=(s='done') where habit_name=n and log_date=p_day;
    if not found then insert into public.habit_logs(habit_name,project_tag,log_date,is_completed) values(h.habit_name,h.project_tag,p_day,s='done'); end if;
   end if;
  when 'mood' then
   m:=(r->>'id')::bigint; v:=(r->>'intensity')::integer;
   if not exists(select 1 from public.sentimientos_logs where id=m) then raise exception 'Sentimiento inválido'; end if;
   if v is not null then
    if v not between 1 and 10 then raise exception 'Intensidad inválida'; end if;
    insert into public.sentimientos_registros(sentimiento_id,valor,fecha) values(m,v,p_day);
   end if;
  when 'task' then
   t:=(r->>'id')::bigint;
   if not exists(select 1 from public.tareas_semanales x where x.id=t and extract(isodow from p_day)::smallint=any(x.dias) and p_day>=x.inicio and ((date_trunc('week',p_day::timestamp)::date-date_trunc('week',x.inicio::timestamp)::date)/7)%greatest(x.cada_semanas,1)=0) or s is null or s not in ('done','not_done','planned','unknown') then raise exception 'Tarea no programada o inválida'; end if;
   if s='done' then insert into public.tareas_semanales_logs(tarea_id,fecha) values(t,p_day) on conflict(tarea_id,fecha) do nothing;
   elsif s='not_done' then delete from public.tareas_semanales_logs where tarea_id=t and fecha=p_day; end if;
  when 'experience' then
   if coalesce(length(r->>'name'),0) not between 1 and 300 then raise exception 'Experiencia inválida'; end if;
  else raise exception 'Tipo de registro inválido';
  end case;
 end loop;
 insert into public.ideas_logs(content,created_at) values(p_narrative,(p_day + (now() at time zone 'America/Bogota')::time) at time zone 'America/Bogota') returning id into linked;
 insert into public.ikilife_daily_entries(id,owner_id,day,narrative,records,idea_id) values(p_id,auth.uid(),p_day,'',p_records,linked);
 return jsonb_build_object('ok',true,'repeated',false);
end $$;
revoke all on function public.ikilife_save_day(uuid,date,text,jsonb) from public,anon,authenticated;
grant execute on function public.ikilife_save_day(uuid,date,text,jsonb) to authenticated;

commit;
