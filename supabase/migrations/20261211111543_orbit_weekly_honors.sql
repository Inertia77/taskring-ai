-- Weekly honors share the existing owner-isolated collectible ledger.
alter table public.taskring_orbit_honors drop constraint taskring_orbit_honors_code_check, drop constraint taskring_orbit_honors_check;
alter table public.taskring_orbit_honors
 add constraint taskring_orbit_honors_code_check check(code in ('A','A+','S','S+','return','vitality','academy','weekly-exercise','weekly-venture')),
 add constraint taskring_orbit_honors_check check(
 (code in ('A','A+','S','S+') and scope_key=earned_on::text)
 or (code in ('return','vitality','academy') and scope_key='lifetime')
 or (code in ('weekly-exercise','weekly-venture') and scope_key=(earned_on-(extract(isodow from earned_on)::integer-1))::text)
 );
create function orbit_internal.weekly_honor_codes(s jsonb,day date) returns text[]
 language plpgsql immutable set search_path='' as $weekly$
declare
 w jsonb:=s->'development';
 p jsonb;
 week date:=day-(extract(isodow from day)::integer-1);
 result text[]:=array[]::text[];
 key text;
 v jsonb;
 ex integer;
 target integer;
 venture integer;
 creators integer;
 economy integer;
 creator_target integer;
 economy_target integer;
 exercise_count integer;
 venture_count integer;
 elapsed integer:=day-week+1;
begin
 if day<date '2026-12-14' or s->>'version' is distinct from '1' or jsonb_typeof(w) is distinct from 'object' or w->>'version' is distinct from '1' or w->>'week' is distinct from week::text then return result;end if;
 p:=w->'policy';
 if jsonb_typeof(p) is distinct from 'object' or coalesce(p->>'effectiveFrom','') !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' or p->>'effectiveFrom'<'2026-12-14' or p->>'effectiveFrom'>week::text then return result;end if;
 if jsonb_typeof(p->'exerciseEnabled') is distinct from 'boolean' or jsonb_typeof(p->'ventureEnabled') is distinct from 'boolean' or jsonb_typeof(w->'ventureCovered') is distinct from 'boolean' then return result;end if;
 foreach key in array array['exerciseDays','exerciseTarget','ventureDays','creatorDays','economyDays'] loop
  v:=w->key;
  if jsonb_typeof(v) is distinct from 'number' or v::text !~ '^[0-7]$' then return result;end if;
 end loop;
 foreach key in array array['creatorDays','economyDays'] loop
  v:=p->key;
  if jsonb_typeof(v) is distinct from 'number' or v::text !~ '^[0-7]$' then return result;end if;
 end loop;
 foreach key in array array['exerciseDays','ventureDays'] loop
  v:=p->key;
  if jsonb_typeof(v) is distinct from 'array' then return result;end if;
  if jsonb_array_length(v)>7 or exists(select 1 from jsonb_array_elements(v) x where jsonb_typeof(x) is distinct from 'number' or x::text !~ '^[0-6]$') or (select count(distinct x) from jsonb_array_elements(v) x)<>jsonb_array_length(v) then return result;end if;
 end loop;
 ex:=(w->>'exerciseDays')::integer;target:=(w->>'exerciseTarget')::integer;
 venture:=(w->>'ventureDays')::integer;creators:=(w->>'creatorDays')::integer;economy:=(w->>'economyDays')::integer;
 creator_target:=(p->>'creatorDays')::integer;economy_target:=(p->>'economyDays')::integer;
 exercise_count:=jsonb_array_length(p->'exerciseDays');venture_count:=jsonb_array_length(p->'ventureDays');
 if ex>elapsed or venture>elapsed or creators>venture or economy>venture or venture>creators+economy or target>exercise_count or (p->>'ventureEnabled'='true' and creator_target+economy_target>venture_count) then return result;end if;
 if p->>'exerciseEnabled'='true' and target>0 and ex>=target then result:=array_append(result,'weekly-exercise');end if;
 if p->>'ventureEnabled'='true' and venture_count>0 and venture>=venture_count and creators>=creator_target and economy>=economy_target and venture>=creator_target+economy_target and w->>'ventureCovered'='true' then result:=array_append(result,'weekly-venture');end if;
 return result;
end $weekly$;
revoke execute on function orbit_internal.weekly_honor_codes(jsonb,date) from public,anon,authenticated,service_role;
create function orbit_internal.weekly_honors_from_snapshot() returns trigger
 language plpgsql security definer set search_path='' as $award$
declare code text;
begin
 if auth.uid() is distinct from new.user_id or new.business_date is distinct from ((now() at time zone 'Asia/Tokyo')-interval '4 hours')::date then return new;end if;
 foreach code in array orbit_internal.weekly_honor_codes(new.snapshot,new.business_date) loop
  insert into public.taskring_orbit_honors(user_id,code,scope_key,earned_on)
  values(new.user_id,code,(new.business_date-(extract(isodow from new.business_date)::integer-1))::text,new.business_date)
  on conflict do nothing;
 end loop;
 return new;
end $award$;
revoke execute on function orbit_internal.weekly_honors_from_snapshot() from public,anon,authenticated,service_role;
create trigger orbit_weekly_honors_from_snapshot after insert or update on public.taskring_orbit_day_snapshots for each row execute function orbit_internal.weekly_honors_from_snapshot();
