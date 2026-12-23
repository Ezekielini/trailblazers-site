-- ============================================================
-- The Trailblazers — complete idempotent database schema
-- Run in Supabase SQL Editor. Safe to re-run; never drops data.
-- ============================================================

-- ---------- helper functions ----------
create or replace function is_active() returns boolean language sql stable security definer set search_path=public
as $$select exists(select 1 from profiles where id=auth.uid() and status='active')$$;
create or replace function is_admin() returns boolean language sql stable security definer set search_path=public
as $$select exists(select 1 from profiles where id=auth.uid() and role='admin' and status='active')$$;

-- ---------- profiles ----------
create table if not exists profiles(
  id uuid primary key references auth.users on delete cascade,
  name text, email text,
  role text not null default 'member' check(role in('member','admin')),
  status text not null default 'pending' check(status in('pending','active','inactive')),
  age_range text, city text,
  created_at timestamptz default now(), updated_at timestamptz default now()
);
alter table profiles add column if not exists email text;
alter table profiles add column if not exists age_range text;
alter table profiles add column if not exists city text;
alter table profiles add column if not exists created_at timestamptz default now();
alter table profiles add column if not exists updated_at timestamptz default now();
update profiles p set email = u.email from auth.users u where p.id = u.id and (p.email is null or p.email <> u.email);

create or replace function new_user() returns trigger language plpgsql security definer set search_path=public
as $$begin
  insert into profiles(id, name, email)
  values(new.id, new.raw_user_meta_data->>'name', new.email)
  on conflict (id) do update set email = excluded.email;
  return new;
end$$;
drop trigger if exists on_signup on auth.users;
create trigger on_signup after insert on auth.users for each row execute function new_user();

-- ---------- invitation applications ----------
create table if not exists applications(
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null,
  age_range text not null check(age_range in('16–17','18–24','25–34','35+')),
  city text, why text not null, source text,
  status text not null default 'pending' check(status in('pending','approved','rejected')),
  reviewed_by uuid references profiles, reviewed_at timestamptz,
  created_at timestamptz default now()
);

-- ---------- content items (books, Spotify, YouTube) ----------
create table if not exists items(
  id uuid primary key default gen_random_uuid(),
  type text not null check(type in('book','spotify','youtube')),
  title text not null, description text,
  url text check(url is null or url like 'https://%'),
  published boolean not null default true,
  created_at timestamptz default now()
);
alter table items add column if not exists topic text;
alter table items add column if not exists duration text;
alter table items add column if not exists author text;
alter table items add column if not exists cover_style text default '';
alter table items add column if not exists allow_download boolean not null default false;
alter table items add column if not exists storage_path text;
alter table items add column if not exists embed_url text;
alter table items add column if not exists sort_order integer not null default 0;

-- ---------- book chapters ----------
create table if not exists chapters(
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references items on delete cascade,
  title text not null, body text not null,
  sort_order integer not null default 0,
  created_at timestamptz default now()
);
create table if not exists chapter_progress(
  user_id uuid default auth.uid() references profiles on delete cascade,
  chapter_id uuid not null references chapters on delete cascade,
  completed_at timestamptz default now(),
  primary key(user_id, chapter_id)
);

-- ---------- pathways ----------
create table if not exists pathways(
  id uuid primary key default gen_random_uuid(),
  title text not null, description text,
  published boolean not null default false,
  created_at timestamptz default now()
);
create table if not exists pathway_items(
  pathway_id uuid not null references pathways on delete cascade,
  item_id uuid not null references items on delete cascade,
  sort_order integer not null default 0,
  required boolean not null default true,
  primary key(pathway_id, item_id)
);
create table if not exists member_pathways(
  user_id uuid not null references profiles on delete cascade,
  pathway_id uuid not null references pathways on delete cascade,
  assigned_at timestamptz default now(),
  primary key(user_id, pathway_id)
);

-- ---------- progress, reflections ----------
create table if not exists progress(
  user_id uuid default auth.uid() references profiles on delete cascade,
  item_id uuid not null references items on delete cascade,
  completed_at timestamptz default now(),
  primary key(user_id, item_id)
);
alter table progress add column if not exists completed_at timestamptz default now();

create table if not exists reflections(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  item_id uuid not null references items on delete cascade,
  body text not null, shared boolean not null default false,
  created_at timestamptz default now()
);
alter table reflections add column if not exists status text not null default 'private';
alter table reflections add column if not exists feedback text;
alter table reflections add column if not exists reviewed_by uuid references profiles;
alter table reflections add column if not exists reviewed_at timestamptz;
alter table reflections add column if not exists updated_at timestamptz default now();
do $$ begin
  alter table reflections drop constraint if exists reflections_status_check;
  alter table reflections add constraint reflections_status_check check(status in('private','submitted','reviewed'));
end$$;

create or replace function protect_reflection_review() returns trigger language plpgsql security definer set search_path=public
as $$begin
  if not is_admin() and (
    new.feedback is distinct from old.feedback or
    new.reviewed_by is distinct from old.reviewed_by or
    new.status = 'reviewed'
  ) then raise exception 'Only an admin can review reflections'; end if;
  new.updated_at := now();
  return new;
end$$;
drop trigger if exists on_reflection_update on reflections;
create trigger on_reflection_update before update on reflections for each row execute function protect_reflection_review();

-- ---------- assignments ----------
create table if not exists assignments(
  id uuid primary key default gen_random_uuid(),
  title text not null, instructions text not null,
  submission_type text not null default 'text' check(submission_type in('text','file','either')),
  pathway_id uuid references pathways on delete set null,
  due_date timestamptz, published boolean not null default true,
  created_at timestamptz default now()
);
create table if not exists assignment_submissions(
  id uuid primary key default gen_random_uuid(),
  assignment_id uuid not null references assignments on delete cascade,
  user_id uuid not null default auth.uid() references profiles on delete cascade,
  body text, file_path text,
  status text not null default 'submitted' check(status in('submitted','reviewed')),
  feedback text, reviewed_by uuid references profiles, reviewed_at timestamptz,
  created_at timestamptz default now(),
  unique(assignment_id, user_id)
);

-- ---------- announcements, sessions, contact, audit ----------
create table if not exists announcements(
  id uuid primary key default gen_random_uuid(),
  title text not null, body text not null,
  published boolean not null default true,
  created_by uuid references profiles, created_at timestamptz default now()
);
create table if not exists sessions(
  id uuid primary key default gen_random_uuid(),
  title text not null, starts_at timestamptz,
  meeting_url text check(meeting_url is null or meeting_url like 'https://%'),
  notes text, published boolean not null default true,
  created_at timestamptz default now()
);
create table if not exists contact_messages(
  id uuid primary key default gen_random_uuid(),
  name text not null, email text not null, message text not null,
  resolved boolean not null default false, created_at timestamptz default now()
);
create table if not exists audit_log(
  id bigint generated always as identity primary key,
  actor uuid default auth.uid() references profiles,
  action text not null, target text, created_at timestamptz default now()
);

-- ---------- RLS ----------
alter table profiles enable row level security;
alter table applications enable row level security;
alter table items enable row level security;
alter table chapters enable row level security;
alter table chapter_progress enable row level security;
alter table pathways enable row level security;
alter table pathway_items enable row level security;
alter table member_pathways enable row level security;
alter table progress enable row level security;
alter table reflections enable row level security;
alter table assignments enable row level security;
alter table assignment_submissions enable row level security;
alter table announcements enable row level security;
alter table sessions enable row level security;
alter table contact_messages enable row level security;
alter table audit_log enable row level security;

-- profiles
drop policy if exists read_profile on profiles;
drop policy if exists admin_profile on profiles;
create policy read_profile on profiles for select using(id=auth.uid() or is_admin());
create policy own_profile_update on profiles for update using(id=auth.uid() and is_active()) with check(id=auth.uid() and role='member' and status in('pending','active','inactive'));
create policy admin_profile on profiles for all using(is_admin()) with check(is_admin());

-- applications (public submit; admin review)
drop policy if exists submit_application on applications;
drop policy if exists admin_applications on applications;
create policy submit_application on applications for insert to anon, authenticated with check(status='pending');
create policy admin_applications on applications for all using(is_admin()) with check(is_admin());

-- items
drop policy if exists read_items on items;
drop policy if exists admin_items on items;
create policy read_items on items for select using((published and is_active()) or is_admin());
create policy admin_items on items for all using(is_admin()) with check(is_admin());

-- chapters
drop policy if exists read_chapters on chapters;
drop policy if exists admin_chapters on chapters;
create policy read_chapters on chapters for select using(
  is_admin() or exists(select 1 from items i where i.id=item_id and i.published and is_active())
);
create policy admin_chapters on chapters for all using(is_admin()) with check(is_admin());

-- chapter_progress
drop policy if exists own_chapter_progress on chapter_progress;
drop policy if exists admin_chapter_progress on chapter_progress;
create policy own_chapter_progress on chapter_progress for all using(user_id=auth.uid() and is_active()) with check(user_id=auth.uid() and is_active());
create policy admin_chapter_progress on chapter_progress for select using(is_admin());

-- pathways + mapping
drop policy if exists read_pathways on pathways;
drop policy if exists admin_pathways on pathways;
create policy read_pathways on pathways for select using((published and is_active()) or is_admin());
create policy admin_pathways on pathways for all using(is_admin()) with check(is_admin());

drop policy if exists read_pathway_items on pathway_items;
drop policy if exists admin_pathway_items on pathway_items;
create policy read_pathway_items on pathway_items for select using(
  is_admin() or exists(select 1 from pathways p join items i on i.id=item_id where p.id=pathway_id and p.published and i.published and is_active())
);
create policy admin_pathway_items on pathway_items for all using(is_admin()) with check(is_admin());

drop policy if exists read_member_pathways on member_pathways;
drop policy if exists admin_member_pathways on member_pathways;
create policy read_member_pathways on member_pathways for select using((user_id=auth.uid() and is_active()) or is_admin());
create policy admin_member_pathways on member_pathways for all using(is_admin()) with check(is_admin());

-- progress
drop policy if exists own_progress on progress;
drop policy if exists admin_progress on progress;
create policy own_progress on progress for all using(user_id=auth.uid() and is_active()) with check(user_id=auth.uid() and is_active());
create policy admin_progress on progress for select using(is_admin());

-- reflections (private by default; admin sees only submitted/reviewed)
drop policy if exists own_reflections on reflections;
drop policy if exists shared_reflections on reflections;
drop policy if exists admin_reflections on reflections;
create policy own_reflections on reflections for all using(user_id=auth.uid() and is_active()) with check(user_id=auth.uid() and is_active());
create policy admin_reflections on reflections for all using(is_admin() and status<>'private') with check(is_admin());

-- assignments
drop policy if exists read_assignments on assignments;
drop policy if exists admin_assignments on assignments;
create policy read_assignments on assignments for select using((published and is_active()) or is_admin());
create policy admin_assignments on assignments for all using(is_admin()) with check(is_admin());

-- assignment_submissions
drop policy if exists own_submissions on assignment_submissions;
drop policy if exists admin_submissions on assignment_submissions;
create policy own_submissions on assignment_submissions for all using(user_id=auth.uid() and is_active()) with check(user_id=auth.uid() and is_active() and status='submitted' and feedback is null);
create policy admin_submissions on assignment_submissions for all using(is_admin()) with check(is_admin());

-- announcements
drop policy if exists read_announcements on announcements;
drop policy if exists admin_announcements on announcements;
create policy read_announcements on announcements for select using((published and is_active()) or is_admin());
create policy admin_announcements on announcements for all using(is_admin()) with check(is_admin());

-- sessions
drop policy if exists read_sessions on sessions;
drop policy if exists admin_sessions on sessions;
create policy read_sessions on sessions for select using((published and is_active()) or is_admin());
create policy admin_sessions on sessions for all using(is_admin()) with check(is_admin());

-- contact messages
drop policy if exists submit_contact on contact_messages;
drop policy if exists admin_contact on contact_messages;
create policy submit_contact on contact_messages for insert to anon, authenticated with check(resolved=false);
create policy admin_contact on contact_messages for all using(is_admin()) with check(is_admin());

-- audit
drop policy if exists admin_audit on audit_log;
create policy admin_audit on audit_log for all using(is_admin()) with check(is_admin());

-- ---------- private storage ----------
insert into storage.buckets(id, name, public) values('member-files','member-files',false)
on conflict (id) do nothing;

drop policy if exists admin_files on storage.objects;
drop policy if exists member_read_book_files on storage.objects;
drop policy if exists member_submission_files on storage.objects;
create policy admin_files on storage.objects for all
  using(bucket_id='member-files' and is_admin())
  with check(bucket_id='member-files' and is_admin());
create policy member_read_book_files on storage.objects for select
  using(bucket_id='member-files' and is_active() and exists(
    select 1 from items i where i.storage_path = name and i.allow_download and i.published
  ));
create policy member_submission_files on storage.objects for insert
  with check(bucket_id='member-files' and is_active()
    and (storage.foldername(name))[1]='submissions'
    and (storage.foldername(name))[2]=auth.uid()::text);
create policy member_read_own_submission_files on storage.objects for select
  using(bucket_id='member-files' and is_active()
    and (storage.foldername(name))[1]='submissions'
    and (storage.foldername(name))[2]=auth.uid()::text);

-- ---------- admin helper: approve an application ----------
create or replace function approve_application(app_id uuid) returns void
language plpgsql security definer set search_path=public
as $$
declare a applications%rowtype; u auth.users%rowtype;
begin
  if not is_admin() then raise exception 'Admin only'; end if;
  select * into a from applications where id=app_id for update;
  if not found then raise exception 'Application not found'; end if;
  select * into u from auth.users where lower(email)=lower(a.email);
  if found then
    update profiles set status='active', name=coalesce(name,a.name),
      age_range=coalesce(age_range,a.age_range), city=coalesce(city,a.city), updated_at=now()
    where id=u.id;
  end if;
  update applications set status='approved', reviewed_by=auth.uid(), reviewed_at=now() where id=app_id;
end$$;

-- ---------- seed library (sample placeholders; replace with approved founder text) ----------
insert into items(id,type,title,description,author,topic,cover_style,sort_order) values
('11111111-1111-4111-8111-111111111101','book','Things I Wish I Knew Before 20 — Volume 1',
 'Lessons and perspective for building a wiser foundation earlier — the kind of clarity that shapes the years ahead.',
 'Oluwaferanmi Famawode','Foundation','',1),
('11111111-1111-4111-8111-111111111102','book','The Letter That Completes',
 'A work that speaks to wholeness and meaning — inviting the reader to pause, reflect, and see more clearly.',
 'Oluwaferanmi Famawode','Identity','alt1',2),
('11111111-1111-4111-8111-111111111103','book','The Vow: Letters I Wrote to Many Lovers',
 'An intimate collection of letters — honest, reflective writing that invites personal examination and growth.',
 'Oluwaferanmi Famawode','Relationships','alt2',3)
on conflict (id) do nothing;

insert into chapters(id,item_id,title,body,sort_order) values
('22222222-2222-4222-8222-222222222101','11111111-1111-4111-8111-111111111101','Chapter 1 — Sample preview',
 'Sample chapter placeholder. Replace with the approved text from the founder before launch. After reading, write a reflection on what stood out and one thing you will apply this week.',1),
('22222222-2222-4222-8222-222222222102','11111111-1111-4111-8111-111111111101','Chapter 2 — Sample preview',
 'Sample chapter placeholder. Replace with the approved text from the founder before launch. After reading, write a reflection on how this chapter challenges or confirms something you already believe.',2),
('22222222-2222-4222-8222-222222222103','11111111-1111-4111-8111-111111111102','Opening letter — Sample preview',
 'Sample chapter placeholder. Replace with the approved text from the founder before launch.',1),
('22222222-2222-4222-8222-222222222104','11111111-1111-4111-8111-111111111103','Letter I — Sample preview',
 'Sample chapter placeholder. Replace with the approved text from the founder before launch.',1)
on conflict (id) do nothing;

insert into items(id,type,title,description,topic,duration,sort_order) values
('11111111-1111-4111-8111-111111111201','spotify','Start Before You Feel Ready',
 'A teaching on taking the first honest step. Add the approved Spotify link in the admin dashboard.',
 'Mindset','18 min',4),
('11111111-1111-4111-8111-111111111202','youtube','The Discipline of Growth',
 'Why consistency matters more than intensity. Add the approved YouTube link in the admin dashboard.',
 'Growth','24 min',5)
on conflict (id) do nothing;

insert into pathways(id,title,description,published) values
('33333333-3333-4333-8333-333333333301','Foundation — Becoming Intentional',
 'Begin with the founder’s core books and teachings, reflecting after each activity.',true)
on conflict (id) do nothing;

insert into pathway_items(pathway_id,item_id,sort_order,required) values
('33333333-3333-4333-8333-333333333301','11111111-1111-4111-8111-111111111101',1,true),
('33333333-3333-4333-8333-333333333301','11111111-1111-4111-8111-111111111201',2,true),
('33333333-3333-4333-8333-333333333301','11111111-1111-4111-8111-111111111202',3,true),
('33333333-3333-4333-8333-333333333301','11111111-1111-4111-8111-111111111102',4,false)
on conflict do nothing;

insert into assignments(id,title,instructions,pathway_id,published) values
('44444444-4444-4444-8444-444444444401','Personal "before now" note',
 'Write a short, honest note to your younger self and to the person you are becoming. There is no due date — take the time you need.',
 '33333333-3333-4333-8333-333333333301',true)
on conflict (id) do nothing;

insert into announcements(id,title,body,published) values
('55555555-5555-4555-8555-555555555501','Welcome to The Trailblazers',
 'This is your personal learning space. Move at your own pace, reflect honestly, and revisit anything whenever you need to.',true),
('55555555-5555-4555-8555-555555555502','New pathway assigned: Foundation',
 'Your first pathway is ready: books, audio, video and one practical assignment. No fixed timeline — your pace is right.',true)
on conflict (id) do nothing;

-- profile avatars (stored in private member-files bucket under avatars/{uid}/...)
drop policy if exists member_avatar_files on storage.objects;
create policy member_avatar_files on storage.objects for insert
  to authenticated with check(bucket_id='member-files'
    and (storage.foldername(name))[1]='avatars'
    and (storage.foldername(name))[2]=auth.uid()::text);
drop policy if exists member_avatar_read on storage.objects;
create policy member_avatar_read on storage.objects for select
  to authenticated using(bucket_id='member-files'
    and (storage.foldername(name))[1]='avatars');
drop policy if exists member_avatar_update on storage.objects;
create policy member_avatar_update on storage.objects for update
  to authenticated using(bucket_id='member-files'
    and (storage.foldername(name))[1]='avatars'
    and (storage.foldername(name))[2]=auth.uid()::text);
