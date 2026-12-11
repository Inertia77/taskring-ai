CREATE OR REPLACE FUNCTION orbit_internal.honors_from_snapshot()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
 -- Only the authenticated owner of the current business-day snapshot may award.
 if auth.uid() is distinct from new.user_id or new.business_date is distinct from ((now() at time zone 'Asia/Tokyo')-interval '4 hours')::date then return new;end if;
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
end $function$
;
revoke execute on function orbit_internal.honors_from_snapshot() from public,anon,authenticated,service_role;
