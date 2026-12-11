create schema orbit_internal;
revoke all on schema orbit_internal from public,anon,authenticated,service_role;
create table public.taskring_orbit_honors (
 user_id uuid not null references auth.users(id) on delete cascade,
 code text not null check(code in ('A','A+','S','S+','return','vitality','academy')),
 scope_key text not null,
 earned_on date not null,
 earned_at timestamptz not null default now(),
 played_at timestamptz,
 primary key(user_id,code,scope_key),
 check((code in ('A','A+','S','S+') and scope_key=earned_on::text) or (code in ('return','vitality','academy') and scope_key='lifetime'))
);
alter table public.taskring_orbit_honors enable row level security;
revoke all on public.taskring_orbit_honors from public,anon,authenticated,service_role;
grant select on public.taskring_orbit_honors to authenticated;
grant update(played_at) on public.taskring_orbit_honors to authenticated;
create policy orbit_honor_read on public.taskring_orbit_honors for select to authenticated using ((select auth.uid())=user_id);
create policy orbit_honor_claim on public.taskring_orbit_honors for update to authenticated using ((select auth.uid())=user_id and played_at is null and earned_on=((now() at time zone 'Asia/Tokyo')-interval '4 hours')::date) with check ((select auth.uid())=user_id and played_at is not null);
create function orbit_internal.honor_claim_time() returns trigger language plpgsql set search_path='' as $claim$
begin
 if old.played_at is not null or new.played_at is null then return old;end if;
 new.played_at=clock_timestamp();
 return new;
end $claim$;
create trigger orbit_honor_claim_time before update on public.taskring_orbit_honors for each row execute function orbit_internal.honor_claim_time();
create function orbit_internal.honors_from_snapshot() returns trigger language plpgsql security definer set search_path='' as $award$
declare
 s jsonb:=new.snapshot;
 r text;
 aligned boolean;
 explored boolean;
 stars boolean;
 domain_name text;
 honor_code text;
 n bigint;
begin
 if s->>'version' is distinct from '1' or jsonb_typeof(s->'primary'->'done') is distinct from 'number' or jsonb_typeof(s->'primary'->'total') is distinct from 'number' or jsonb_typeof(s->'free'->'done') is distinct from 'number' or jsonb_typeof(s->'free'->'total') is distinct from 'number' or jsonb_typeof(s->'starlight') is distinct from 'number' then return new;end if;
 aligned=(s->'primary'->>'total')::numeric>0 and s->'primary'->'done'=s->'primary'->'total';
 explored=(s->'free'->>'total')::numeric>0 and s->'free'->'done'=s->'free'->'total';
 stars=(s->>'starlight')::numeric>0;
 r=case when not aligned then 'voyaging' when explored and stars then 'S+' when explored then 'S' when stars then 'A+' else 'A' end;
 if s->>'rank' is distinct from r then return new;end if;
 if aligned then
  insert into public.taskring_orbit_honors(user_id,code,scope_key,earned_on) values(new.user_id,'A',new.business_date::text,new.business_date) on conflict do nothing;
  if r<>'A' then insert into public.taskring_orbit_honors(user_id,code,scope_key,earned_on) values(new.user_id,r,new.business_date::text,new.business_date) on conflict do nothing;end if;
  if exists(select 1 from public.taskring_orbit_day_snapshots d where d.user_id=new.user_id and d.business_date<new.business_date and d.snapshot->>'rank'='voyaging' and d.business_date>=new.business_date-30) then
   insert into public.taskring_orbit_honors(user_id,code,scope_key,earned_on) values(new.user_id,'return','lifetime',new.business_date) on conflict do nothing;
  end if;
 end if;
 for domain_name,honor_code in select * from (values ('生命维护','vitality'),('双轨学习','academy')) v(domain_name,honor_code) loop
  if jsonb_path_exists(s,'$.domains[*] ? (@.label == $domain && @.primary.total > 0 && @.primary.done == @.primary.total)',jsonb_build_object('domain',domain_name)) then
   select count(*) into n from public.taskring_orbit_day_snapshots d where d.user_id=new.user_id and d.business_date between new.business_date-29 and new.business_date and jsonb_path_exists(d.snapshot,'$.domains[*] ? (@.label == $domain && @.primary.total > 0 && @.primary.done == @.primary.total)',jsonb_build_object('domain',domain_name));
   if n>=3 then insert into public.taskring_orbit_honors(user_id,code,scope_key,earned_on) values(new.user_id,honor_code,'lifetime',new.business_date) on conflict do nothing;end if;
  end if;
 end loop;
 return new;
end $award$;
revoke execute on function orbit_internal.honor_claim_time(),orbit_internal.honors_from_snapshot() from public,anon,authenticated,service_role;
create trigger orbit_honors_from_snapshot after insert or update on public.taskring_orbit_day_snapshots for each row execute function orbit_internal.honors_from_snapshot();
;
