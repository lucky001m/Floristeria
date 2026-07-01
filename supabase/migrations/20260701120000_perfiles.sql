create table if not exists public.perfiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  direccion_envio text,
  updated_at timestamptz not null default now()
);

alter table public.perfiles enable row level security;

create policy "select propio perfil"
  on public.perfiles for select
  using (auth.uid() = user_id);

create policy "insert propio perfil"
  on public.perfiles for insert
  with check (auth.uid() = user_id);

create policy "update propio perfil"
  on public.perfiles for update
  using (auth.uid() = user_id);
