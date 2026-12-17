-- NIR: tanda tangan digital wali kelas (permintaan pemilik produk 2026-12-17).
--
-- Wali kelas mengunggah gambar tanda tangannya sekali di dashboard; setiap PDF yang ia buat
-- sesudahnya memuat gambar itu di kolom tanda tangan wali kelas. PDF dibuat di browser wali
-- kelas sendiri (pages/nir/pdf/), jadi hanya pemilik akun yang perlu membaca barisnya.
--
-- Gambar disimpan sebagai data URL PNG di tabel ber-RLS, bukan di bucket Storage: ukurannya
-- kecil (dipangkas dan diperkecil di browser sebelum disimpan, paling besar 200 ribu karakter),
-- dan RLS tabel cukup untuk aturan "hanya pemiliknya". Rapor web orang tua TIDAK membaca tabel
-- ini; fungsi publik nir_rapor_publik tidak disentuh, jadi tanda tangan tidak pernah bisa diambil
-- lewat tautan rapor.
--
-- Prasyarat: tiga migration nir 20261216*. Aman dijalankan ulang.
-- Pembatalan: `drop table if exists public.nir_ttd_walas;`

create table if not exists public.nir_ttd_walas (
  profile_id       uuid primary key references public.profiles(id) on delete cascade,
  gambar           text not null check (
                     length(gambar) between 100 and 200000
                     and left(gambar, 22) = 'data:image/png;base64,'
                     and substr(gambar, 23) ~ '^[A-Za-z0-9+/]+={0,2}$'
                   ),
  diperbarui_pada  timestamptz not null default now()
);

comment on table public.nir_ttd_walas is
  'NIR: gambar tanda tangan wali kelas (data URL PNG) untuk PDF rapor. Hanya pemilik akun dan Admin Fammi.';

alter table public.nir_ttd_walas enable row level security;
revoke all on public.nir_ttd_walas from anon, authenticated;
grant select, insert, update, delete on public.nir_ttd_walas to authenticated;

drop trigger if exists nir_sentuh on public.nir_ttd_walas;
create trigger nir_sentuh before update on public.nir_ttd_walas
for each row execute function public.nir_sentuh();

-- Admin Fammi: baca dan hapus (mis. bila wali kelas mengunggah gambar yang salah).
drop policy if exists nir_ttd_walas_admin on public.nir_ttd_walas;
create policy nir_ttd_walas_admin on public.nir_ttd_walas
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

-- Wali kelas: hanya barisnya sendiri, dan tulis hanya bila ia memang terikat ke kelas.
drop policy if exists nir_ttd_walas_pemilik on public.nir_ttd_walas;
create policy nir_ttd_walas_pemilik on public.nir_ttd_walas
for all to authenticated
using (profile_id = (select auth.uid()))
with check (profile_id = (select auth.uid())
            and exists (select 1 from public.nir_kelas_saya()));

-- Pemeriksaan: kueri ini harus mengembalikan rls_aktif = true dan dua policy.
-- select relrowsecurity as rls_aktif,
--        (select count(*) from pg_policy where polrelid = 'public.nir_ttd_walas'::regclass) as jumlah_policy
-- from pg_class where oid = 'public.nir_ttd_walas'::regclass;
