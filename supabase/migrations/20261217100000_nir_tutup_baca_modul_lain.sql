-- NIR: tutup baca karakter_summary dan mi_input dari akun wali kelas khusus Rapor Karakter (RA2).
--
-- Temuan V5.2 di produksi (2026-12-17, SMA Telkom Bandung): policy baca kedua tabel hanya menyaring
-- sekolah (`sekolah_id = my_school_id()`), sehingga akun WaliKelas baru yang dibuat alur terbit
-- `nir` bisa membaca seluruh baris sekolahnya lewat API. Di sekolah yang juga memakai modul
-- Karakter, baris `karakter_summary` tingkat kelas memuat nama siswa (top5_siswa_terendah dan
-- sejenisnya) serta kutipan pernyataan orang tua dan siswa. Dashboard Rapor Karakter tidak
-- membaca kedua tabel itu, jadi akun tersebut tidak kehilangan apa pun.
--
-- Akun "khusus Rapor Karakter" = peran WaliKelas yang SEMUA cakupannya berawalan `nir:` (yang
-- dibuat CMS saat Terbitkan, PeriodeTerbit.jsx). Akun WaliKelas modul lain yang dipakai ulang
-- (D4, cakupannya tanpa `nir:`) tidak berubah: aksesnya sudah ada sebelum `nir`. Peran lain,
-- Admin Fammi, dan policy Yayasan tidak tersentuh. Saringan sekolah dan status di policy lama
-- dipertahankan persis seperti yang terbaca di produksi; yang ditambahkan hanya pengecualian.
--
-- Prasyarat: tiga migration nir 20261216*. Aman dijalankan ulang. Pembatalan: jalankan ulang
-- kedua `alter policy` tanpa baris `and not (select public.nir_akun_rapor_saja())`, lalu
-- `drop function public.nir_akun_rapor_saja()`.

create or replace function public.nir_akun_rapor_saja()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((
    select p.peran = 'WaliKelas'
           and coalesce(cardinality(p.cakupan), 0) > 0
           and not exists (select 1 from unnest(p.cakupan) as c(v) where c.v is null or c.v not like 'nir:%')
    from public.profiles p
    where p.id = (select auth.uid())
  ), false)
$$;

comment on function public.nir_akun_rapor_saja() is
  'NIR: true bila pemanggil WaliKelas yang semua cakupannya berawalan nir: (akun khusus Rapor Karakter). Dipakai policy baca modul lain (RA2).';

-- Policy karakter_summary dan mi_input berperan public, jadi anon pun mengevaluasi fungsi ini;
-- untuk anon hasilnya false karena auth.uid() kosong.
revoke all on function public.nir_akun_rapor_saja() from public;
grant execute on function public.nir_akun_rapor_saja() to anon, authenticated;

do $$
begin
  if not exists (select 1 from pg_policy where polname = 'karakter_summary_baca' and polrelid = 'public.karakter_summary'::regclass) then
    raise exception 'Policy karakter_summary_baca tidak ada. Jalankan ulang V5.2 runbook dan sesuaikan migration ini.';
  end if;
  if not exists (select 1 from pg_policy where polname = 'mi_input_baca' and polrelid = 'public.mi_input'::regclass) then
    raise exception 'Policy mi_input_baca tidak ada. Jalankan ulang V5.2 runbook dan sesuaikan migration ini.';
  end if;
end $$;

alter policy karakter_summary_baca on public.karakter_summary
  using ((sekolah_id = public.my_school_id())
         and (status = 'disetujui'::text)
         and not (select public.nir_akun_rapor_saja()));

alter policy mi_input_baca on public.mi_input
  using ((sekolah_id = public.my_school_id())
         and not (select public.nir_akun_rapor_saja()));
