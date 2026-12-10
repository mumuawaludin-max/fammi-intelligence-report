-- Rapor Yayasan Islam Assa'adah: gerbang tampilan per yayasan + tabel dataset rapor ber-RLS.
--
-- Assa'adah adalah yayasan kedua dengan shell sendiri (setelah YPT), jadi sesuai CLAUDE.md
-- (pengecualian 3 dan 10) penandanya naik jadi kolom konfigurasi di tabel yayasan, bukan cabang
-- hardcode kedua di App.jsx. YPT tetap dikenali App.jsx lewat id-nya juga, supaya tidak ada yang
-- putus bila migration ini belum dijalankan di sebuah project.
--
-- Isi rapor TIDAK dihitung di FIR: angka, nada, dan kalimatnya dihitung skrip
-- web/scripts/assaadah/hitung-rapor.mjs dari berkas sekolah, lalu disimpan apa adanya sebagai satu
-- dokumen jsonb per periode. Dokumen itu agregat kelas, tanpa nama siswa (dijaga uji
-- scripts/assaadah/hitung-rapor.test.js). Data dan akun ditanam lewat SQL hasil
-- `npm run assaadah:sql`, yang ditempel di SQL Editor; berkas itu gitignored.

-- ── 1. Kolom gerbang tampilan ─────────────────────────────────────────────────────────────
alter table public.yayasan add column if not exists tampilan text;

do $$
begin
  if not exists (select 1 from pg_constraint where conname = 'yayasan_tampilan_check') then
    alter table public.yayasan
      add constraint yayasan_tampilan_check check (tampilan is null or tampilan in ('ypt', 'rapor-yayasan'));
  end if;
end $$;

comment on column public.yayasan.tampilan is
  'Shell khusus untuk akun peran Yayasan milik yayasan ini. null = shell FIR biasa; '
  '''ypt'' = dashboard Yayasan Pendidikan Telkom; ''rapor-yayasan'' = Rapor Yayasan (pages/assaadah), '
  'datanya dari tabel rapor_yayasan.';

update public.yayasan set tampilan = 'ypt' where id = 'YAY-PENDIDIKAN-TELKOM' and tampilan is null;

-- ── 2. Yayasan dan dua unit sekolahnya ────────────────────────────────────────────────────
insert into public.yayasan (id, nama, tampilan)
values ('YAY-ASSAADAH', 'Yayasan Islam Assa''adah', 'rapor-yayasan')
on conflict (id) do update set nama = excluded.nama, tampilan = excluded.tampilan;

insert into public.schools (id, nama, jenjang, yayasan_id, aktif)
values
  ('TK-ASSAADAH', 'TKIT Assa''adah', 'TK', 'YAY-ASSAADAH', true),
  ('SD-ASSAADAH', 'SDIT Assa''adah', 'SD', 'YAY-ASSAADAH', true)
on conflict (id) do update
  set nama = excluded.nama, jenjang = excluded.jenjang, yayasan_id = excluded.yayasan_id, aktif = excluded.aktif;

-- ── 3. Helper: tampilan yayasan milik user yang sedang login ──────────────────────────────
-- security definer supaya tidak bergantung pada policy tabel yayasan (yang dibuat sebelum folder
-- migrations dipakai). Hanya keluar untuk peran Yayasan; selain itu null. search_path dikunci.
create or replace function public.my_yayasan_tampilan()
returns text
language sql
stable
security definer
set search_path = public
as $$
  select y.tampilan
  from public.profiles p
  join public.yayasan y on y.id = p.cakupan[1]
  where p.id = auth.uid() and p.peran = 'Yayasan'
$$;

revoke all on function public.my_yayasan_tampilan() from public;
grant execute on function public.my_yayasan_tampilan() to authenticated;

-- ── 4. Tabel dataset rapor per periode ────────────────────────────────────────────────────
create table if not exists public.rapor_yayasan (
  yayasan_id   text        not null references public.yayasan (id) on delete cascade,
  periode_id   text        not null check (periode_id ~ '^\d{4}-\d{2}$'),
  label        text        not null,
  data         jsonb       not null,
  sumber       text,
  dihitung     date,
  diperbarui   timestamptz not null default now(),
  primary key (yayasan_id, periode_id)
);

comment on table public.rapor_yayasan is
  'Dataset Rapor Yayasan per periode, hasil skrip hitung di luar FIR (bentuk: raporContoh.js). '
  'FIR hanya membaca dan menampilkan. Ditulis lewat SQL Editor, tidak lewat React.';

alter table public.rapor_yayasan enable row level security;

drop policy if exists rapor_yayasan_baca_yayasan on public.rapor_yayasan;
create policy rapor_yayasan_baca_yayasan on public.rapor_yayasan
  for select to authenticated
  using (
    exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid())
        and p.peran = 'Yayasan'
        and rapor_yayasan.yayasan_id = any (p.cakupan)
    )
  );

drop policy if exists rapor_yayasan_baca_admin on public.rapor_yayasan;
create policy rapor_yayasan_baca_admin on public.rapor_yayasan
  for select to authenticated
  using ((select public.is_admin_fammi()));

-- Tidak ada policy insert/update/delete: penulisan hanya dari SQL Editor (melewati RLS).
grant select on public.rapor_yayasan to authenticated;
