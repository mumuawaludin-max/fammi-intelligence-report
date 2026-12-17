-- Tempel TTD Rapor untuk sekolah (permintaan pemilik produk 2026-12-17): satu akun per sekolah,
-- dibuat Admin Fammi di Admin CMS > Tempel TTD Rapor lewat Edge Function create-user (PIN acak 6
-- angka yang tampil sekali). Akun ini hanya membuka alat Tempel TTD, yang berjalan sepenuhnya di
-- browser: PDF dan gambar tanda tangan tidak pernah dikirim ke server atau disimpan.
--
-- Perannya baru, 'OperatorTtd', dengan school_id dan cakupan kosong. SENGAJA bukan WaliKelas atau
-- KepalaSekolah: kedua peran itu membuka baca data sekolah di puluhan policy modul lain, sedangkan
-- policy yang ada menyebut peran satu per satu, jadi peran baru tidak membaca baris apa pun selain
-- profilnya sendiri. Nama sekolah disimpan di profiles.nama. Tidak ada tabel baru.
--
-- Aman dijalankan ulang. Pembatalan: hapus akun OperatorTtd lewat Admin CMS, lalu jalankan ulang
-- blok di bawah tanpa 'OperatorTtd' di daftar.

do $$
declare
  daftar text;
begin
  select string_agg(quote_literal(v), ', ' order by v)
    into daftar
  from (
    select unnest(array[
      'AdminFammi', 'Yayasan', 'KepalaSekolah', 'WakilKepalaSekolah',
      'Manajemen', 'Karyawan', 'WaliKelas', 'OrangTua', 'Siswa',
      'KepalaUnit', 'HumanCapital', 'Pegawai', 'OperatorTtd'
    ]) as v
    union
    select distinct peran from public.profiles where peran is not null
  ) s;

  execute 'alter table public.profiles drop constraint if exists profiles_peran_check';
  execute format(
    'alter table public.profiles add constraint profiles_peran_check check (peran in (%s))',
    daftar
  );
end $$;
