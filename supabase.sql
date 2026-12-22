
create table public.user_roles (
    user_id uuid primary key references auth.users(id),
    role text default 'viewer'
);

create table public.library_videos (
    id uuid primary key default gen_random_uuid(),
    title text not null,
    description text,
    category text default 'Geral',
    cover_url text,
    storage_path text not null unique,
    created_at timestamptz default now()
);

alter table public.user_roles enable row level security;
alter table public.library_videos enable row level security;

create policy "read own role"
on public.user_roles
for select to authenticated
using (user_id = auth.uid());

create policy "read authorized videos"
on public.library_videos
for select to authenticated
using (
    exists (
        select 1 from public.user_roles
        where user_id = auth.uid()
    )
);
