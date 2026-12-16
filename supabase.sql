-- Jadual untuk RSVP (Kehadiran) dan Ucapan. Jalankan sekali dalam Supabase > SQL Editor.
create table if not exists public.rsvp (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nama text not null check (char_length(nama) between 1 and 80),
  telefon text check (char_length(telefon) <= 20),
  hadir boolean not null,
  bilangan int not null default 1 check (bilangan between 0 and 20)
);

create table if not exists public.ucapan (
  id bigint generated always as identity primary key,
  created_at timestamptz not null default now(),
  nama text not null check (char_length(nama) between 1 and 60),
  ucapan text not null check (char_length(ucapan) between 1 and 500)
);

alter table public.rsvp enable row level security;
alter table public.ucapan enable row level security;

-- Tetamu boleh hantar RSVP, tetapi tidak boleh membaca senarai RSVP (nombor telefon kekal peribadi).
create policy "tetamu hantar rsvp" on public.rsvp for insert to anon with check (true);

-- Tetamu boleh hantar dan membaca ucapan.
create policy "tetamu hantar ucapan" on public.ucapan for insert to anon with check (true);
create policy "tetamu baca ucapan" on public.ucapan for select to anon using (true);
