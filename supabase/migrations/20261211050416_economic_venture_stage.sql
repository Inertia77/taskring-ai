alter table public.projects add column venture_stage text constraint projects_venture_stage_check check (venture_stage in ('opportunity','research','validation','operation'));
