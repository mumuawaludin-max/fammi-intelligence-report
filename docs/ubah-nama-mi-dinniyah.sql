-- Koreksi nama dua murid di Screening Multiple Intelligence, Dinniyah Daaruta Tauhiid.
--   Difa Kusuma Jagat       -> Diva Kusuma Jagat
--   Hazio Al Mahdi Budiman  -> Haziq Al Mahdi Budiman
--
-- Jalankan di Supabase SQL Editor. Urutan: Bagian 1 (cek), lalu Bagian 2 (ubah).
-- Bagian 2 aman dijalankan ulang: setelah nama berubah, tidak ada baris lagi yang cocok.
--
-- Tempat nama murid MI tersimpan:
--   mi_hasil.detail->>'nama_siswa'          sumber nama di semua layar laporan
--   mi_hasil.detail (seluruh jsonb)         nama bisa ikut tertulis di teks naratif
--   mi_hasil.narasi_hero / narasi_kombinasi nama panggilan bisa ikut tertulis di narasi
--   profiles.nama                           nama akun OrangTua/Siswa yang tertaut ke murid itu
-- Yang tidak diubah: profiles.username dan email login, supaya akun tetap bisa masuk.
-- mi_input tidak disentuh, struktur kolomnya belum terverifikasi di repo.


-- ============================================================================
-- BAGIAN 1. CEK DULU (hanya membaca)
-- ============================================================================

-- 1a. Pastikan hanya ada satu sekolah yang cocok.
select id, nama from public.schools where id = 'PENDIDIKAN-DINIYAH-FORMAL-DAARUT-TAUHIID';

-- 1b. Baris laporan yang akan berubah. Harus muncul untuk kedua murid.
select h.id, h.sekolah_id, h.murid_id, h.kelas_id, h.periode_id, h.status,
       h.detail->>'nama_siswa' as nama_sekarang,
       pg_typeof(h.narasi_hero) as tipe_narasi_hero
from public.mi_hasil h
where h.sekolah_id in (select id from public.schools where id = 'PENDIDIKAN-DINIYAH-FORMAL-DAARUT-TAUHIID')
  and (h.detail->>'nama_siswa' ilike '%difa%' or h.detail->>'nama_siswa' ilike '%hazio%')
order by h.murid_id, h.periode_id, h.generated_at;

-- 1c. Akun yang tertaut ke murid itu (namanya ikut dikoreksi di Bagian 2).
select p.username, p.peran, p.nama, p.murid_id
from public.profiles p
where p.school_id in (select id from public.schools where id = 'PENDIDIKAN-DINIYAH-FORMAL-DAARUT-TAUHIID')
  and p.murid_id in (
    select h.murid_id from public.mi_hasil h
    where h.sekolah_id in (select id from public.schools where id = 'PENDIDIKAN-DINIYAH-FORMAL-DAARUT-TAUHIID')
      and (h.detail->>'nama_siswa' ilike '%difa%' or h.detail->>'nama_siswa' ilike '%hazio%')
  );


-- ============================================================================
-- BAGIAN 2. UBAH NAMA (satu pernyataan, semuanya berhasil atau tidak sama sekali)
-- ============================================================================
-- Hasilnya satu baris berisi jumlah baris yang berubah di tiap tabel.
-- Pencocokan nama tidak peduli huruf besar-kecil dan spasi ganda, jadi
-- "Difa Kusuma jagat" tetap terbaca. Semua status laporan (menunggu, disetujui,
-- ditolak) untuk murid itu ikut diubah supaya nama tidak berbeda antar periode.

with
sekolah as (
  select id from public.schools where id = 'PENDIDIKAN-DINIYAH-FORMAL-DAARUT-TAUHIID'
),
perbaikan (lama, baru) as (
  values ('difa kusuma jagat',      'Diva Kusuma Jagat'),
         ('hazio al mahdi budiman', 'Haziq Al Mahdi Budiman')
),
peta as (
  select distinct
         h.sekolah_id,
         h.murid_id,
         -- pola nama lama: spasi dilonggarkan, dipakai untuk mengganti di teks
         replace(p.lama, ' ', '\s+')                 as pola_penuh,
         p.baru                                      as baru_penuh,
         split_part(p.lama, ' ', 1) || '(?![[:alpha:]])' as pola_depan,
         split_part(p.baru, ' ', 1)                  as baru_depan
  from public.mi_hasil h
  join sekolah s on s.id = h.sekolah_id
  join perbaikan p
    on lower(regexp_replace(trim(h.detail->>'nama_siswa'), '\s+', ' ', 'g')) = p.lama
),
ubah_laporan as (
  update public.mi_hasil h
  set detail = regexp_replace(
                 regexp_replace(h.detail::text, m.pola_penuh, m.baru_penuh, 'gi'),
                 m.pola_depan, m.baru_depan, 'gi')::jsonb,
      narasi_hero = regexp_replace(
                 regexp_replace(h.narasi_hero, m.pola_penuh, m.baru_penuh, 'gi'),
                 m.pola_depan, m.baru_depan, 'gi'),
      narasi_kombinasi = regexp_replace(
                 regexp_replace(h.narasi_kombinasi, m.pola_penuh, m.baru_penuh, 'gi'),
                 m.pola_depan, m.baru_depan, 'gi')
  from peta m
  where h.sekolah_id = m.sekolah_id
    and h.murid_id   = m.murid_id
  returning h.id
),
ubah_akun as (
  update public.profiles pr
  set nama = regexp_replace(
               regexp_replace(pr.nama, m.pola_penuh, m.baru_penuh, 'gi'),
               m.pola_depan, m.baru_depan, 'gi')
  from peta m
  where pr.school_id = m.sekolah_id
    and pr.murid_id  = m.murid_id
  returning pr.id
)
select (select count(*) from peta)         as murid_cocok,
       (select count(*) from ubah_laporan) as laporan_diubah,
       (select count(*) from ubah_akun)    as akun_diubah;


-- ============================================================================
-- BAGIAN 3. VERIFIKASI (hanya membaca)
-- ============================================================================
-- Harus menampilkan Diva Kusuma Jagat dan Haziq Al Mahdi Budiman, tanpa nama lama.
select h.murid_id, h.periode_id, h.status, h.detail->>'nama_siswa' as nama
from public.mi_hasil h
where h.sekolah_id in (select id from public.schools where id = 'PENDIDIKAN-DINIYAH-FORMAL-DAARUT-TAUHIID')
  and (h.detail->>'nama_siswa' ilike '%diva%' or h.detail->>'nama_siswa' ilike '%haziq%'
       or h.detail->>'nama_siswa' ilike '%difa%' or h.detail->>'nama_siswa' ilike '%hazio%')
order by h.murid_id, h.periode_id;
