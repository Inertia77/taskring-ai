create table public.taskring_orbit_day_snapshots (
 user_id uuid not null references auth.users(id) on delete cascade,
 business_date date not null,
 config_revision bigint not null check(config_revision>=0),
 state_revision bigint not null check(state_revision>=0),
 observed_at timestamptz not null,
 snapshot jsonb not null check(jsonb_typeof(snapshot)='object' and octet_length(snapshot::text)<=262144),
 primary key(user_id,business_date)
);
alter table public.taskring_orbit_day_snapshots enable row level security;
revoke all on public.taskring_orbit_day_snapshots from public,anon,authenticated,service_role;
grant select,insert,update on public.taskring_orbit_day_snapshots to authenticated;
create policy orbit_snapshot_read on public.taskring_orbit_day_snapshots for select to authenticated using ((select auth.uid())=user_id);
create policy orbit_snapshot_insert on public.taskring_orbit_day_snapshots for insert to authenticated with check ((select auth.uid())=user_id and business_date=((now() at time zone 'Asia/Tokyo')-interval '4 hours')::date and observed_at<=now()+interval '5 minutes');
create policy orbit_snapshot_update on public.taskring_orbit_day_snapshots for update to authenticated using ((select auth.uid())=user_id and business_date=((now() at time zone 'Asia/Tokyo')-interval '4 hours')::date) with check ((select auth.uid())=user_id and business_date=((now() at time zone 'Asia/Tokyo')-interval '4 hours')::date and observed_at<=now()+interval '5 minutes');
create function public.taskring_orbit_snapshot_guard() returns trigger language plpgsql set search_path='' as $$
begin
 if new.user_id<>old.user_id or new.business_date<>old.business_date then raise exception 'Snapshot identity is immutable';end if;
 if new.config_revision<old.config_revision or new.state_revision<old.state_revision or new.observed_at<old.observed_at then return old;end if;
 if new.config_revision=old.config_revision and new.state_revision=old.state_revision and new.snapshot=old.snapshot then return old;end if;
 return new;
end $$;
create trigger taskring_orbit_snapshot_guard before update on public.taskring_orbit_day_snapshots for each row execute function public.taskring_orbit_snapshot_guard();
revoke execute on function public.taskring_orbit_snapshot_guard() from public,anon,authenticated,service_role;
