-- Pembatalan seluruh migration modul New Intelligence Report (nir).
--
-- Membatalkan:
--   supabase/migrations/20261216100000_nir_tabel.sql
--   supabase/migrations/20261216110000_nir_rls.sql
--   supabase/migrations/20261216120000_nir_fungsi.sql
--   supabase/migrations/20261217100000_nir_tutup_baca_modul_lain.sql (langkah 2b)
--   supabase/migrations/20261217110000_nir_ttd_walas.sql
--   supabase/migrations/20261217120000_nir_kepsek_nama.sql
--
-- Membatalkan HANYA berkas 20261217120000 (akun kepala sekolah dan ganti nama), data lain utuh:
--   drop table if exists public.nir_kepsek;
--   lalu jalankan blok "Fungsi akun kepala sekolah" di langkah 4, dan jalankan ulang definisi
--   nir_saya() dan nir_jaga_terbit() dari 20261216120000_nir_fungsi.sql (versi tanpa kepsek dan
--   tanpa izin ganti nama). Akun kepala sekolah (cakupan {nir:kepsek}) tidak terhapus; sesudah
--   itu ia masuk sebagai wali kelas tanpa kelas. Hapus lewat Admin CMS > Pengguna bila perlu.
--
-- PERINGATAN: langkah 3 dan 4 MENGHAPUS seluruh data modul nir (template, periode, nilai siswa,
-- token tautan orang tua, master tindak lanjut, log, penghitung batas laju). Tidak bisa
-- dipulihkan. Jalankan di SQL Editor per langkah, bukan sekaligus, dan baca hasil langkah 1 lebih
-- dulu.
--
-- Pembatalan sebagian saat insiden (tanpa menghapus data), pilih salah satu:
--   a. Matikan semua tautan orang tua di seluruh sekolah sekaligus:
--        revoke execute on function public.nir_rapor_publik(text) from anon, authenticated;
--      Halaman /r/ lalu menampilkan galat jaringan. Pulihkan dengan:
--        grant execute on function public.nir_rapor_publik(text) to anon, authenticated;
--   b. Per sekolah (lebih halus): matikan modul nir sekolah itu. Tautan menjawab "tidak berlaku"
--      dan wali kelas kehilangan akses; menyalakan lagi memulihkan tautan yang sama (D6).
--        update public.school_modules set aktif = false where modul = 'nir' and school_id = '<ID>';

-- ── Langkah 1. Catat akun wali kelas yang diikat modul ini (hanya membaca) ────────────────
-- Akun TIDAK terhapus otomatis. Karena keputusan D4 memakai ulang akun lama yang username-nya sama,
-- daftar ini bisa memuat akun yang sudah ada sebelum modul nir. Periksa tanggal dibuat dan modul
-- lain sekolah itu sebelum menghapus akun lewat Admin CMS > Pengguna atau create-user
-- { delete_user_ids }.
select s.school_id,
       (v ->> 'profile_id')::uuid as profile_id,
       v ->> 'username'           as username,
       u.created_at               as akun_dibuat_pada
from public.nir_sekolah s
cross join lateral jsonb_each(s.wali_kelas) as e(k, v)
left join auth.users u on u.id = (v ->> 'profile_id')::uuid
order by s.school_id, username;

-- ── Langkah 2. Cabut entitlement modul ────────────────────────────────────────────────────
delete from public.school_modules where modul = 'nir';

-- ── Langkah 2b. Kembalikan policy modul lain (RA2) ───────────────────────────────────────
-- Policy karakter_summary dan mi_input memanggil nir_akun_rapor_saja(); kembalikan ke bentuk
-- semula di produksi sebelum fungsi itu dihapus di langkah 4. Lewati bila migration 20261217100000
-- belum pernah dijalankan.
alter policy karakter_summary_baca on public.karakter_summary
  using ((sekolah_id = public.my_school_id()) and (status = 'disetujui'::text));
alter policy mi_input_baca on public.mi_input
  using (sekolah_id = public.my_school_id());
drop function if exists public.nir_akun_rapor_saja();

-- ── Langkah 3. Hapus tabel ────────────────────────────────────────────────────────────────
-- Tabel dihapus SEBELUM fungsi: policy (memanggil helper nir_*_saya dan nir_boleh_kelola) dan
-- trigger (memanggil fungsi trigger) ikut terhapus bersama tabelnya. Bila fungsi dihapus lebih
-- dulu, Postgres menolak karena masih dipakai. Tanpa cascade supaya tidak ikut menjatuhkan objek
-- modul lain; urutan di bawah mengikuti arah foreign key.
drop table if exists public.nir_laju_klien;
drop table if exists public.nir_akses_log;
drop table if exists public.nir_kepsek;
drop table if exists public.nir_ttd_walas;
drop table if exists public.nir_template_wa;
drop table if exists public.nir_siswa_periode;
drop table if exists public.nir_murid_alias;
drop table if exists public.nir_kelas;
drop table if exists public.nir_periode_admin;
drop table if exists public.nir_periode;
drop table if exists public.nir_tindak_lanjut;
drop table if exists public.nir_murid;
drop table if exists public.nir_sekolah;
drop table if exists public.nir_template;
drop table if exists public.nir_rahasia;

-- ── Langkah 4. Hapus fungsi ───────────────────────────────────────────────────────────────
-- Fungsi publik dan wali kelas.
drop function if exists public.nir_rapor_publik(text);
drop function if exists public.nir_ganti_token(uuid);
drop function if exists public.nir_saya();

-- Fungsi Admin Fammi.
drop function if exists public.nir_mulai_draf(text, text, date, text, int, jsonb, jsonb);
drop function if exists public.nir_simpan_draf_batch(uuid, text, jsonb);
drop function if exists public.nir_tutup_draf(uuid, uuid, int, int);
drop function if exists public.nir_periksa_terbit(uuid);
drop function if exists public.nir_penghalang_terbit(uuid);
drop function if exists public.nir_ikat_walas(text, jsonb);
drop function if exists public.nir_terbitkan(uuid);
drop function if exists public.nir_tarik_terbit(uuid);
drop function if exists public.nir_atur_murid_aktif(uuid, boolean, text);
drop function if exists public.nir_setujui_tindak_lanjut(uuid[]);
drop function if exists public.nir_tolak_tindak_lanjut(uuid[], text);
drop function if exists public.nir_tindak_lanjut_tinjauan(uuid[]);

-- Fungsi akun kepala sekolah dan ganti nama (20261217120000).
drop function if exists public.nir_ikat_kepsek(text, uuid, text);
drop function if exists public.nir_ttd_kepsek(uuid);
drop function if exists public.nir_kepsek_saya();
drop function if exists public.nir_kepsek_ubah_nama(text);
drop function if exists public.nir_kepsek_simpan_ttd(text);
drop function if exists public.nir_walas_ubah_nama(text);
drop function if exists public.nir_kepsek_sekolah();
drop function if exists public.nir_kepsek_nama_kini(text);
drop function if exists public.nir_kunci_walas(text);
drop function if exists public.nir_nama_sah(text);

-- Helper RLS.
drop function if exists public.nir_template_saya();
drop function if exists public.nir_murid_saya();
drop function if exists public.nir_periode_saya();
drop function if exists public.nir_kelas_saya();
drop function if exists public.nir_boleh_kelola();

-- Internal.
drop function if exists public.nir_data_publik(jsonb);
drop function if exists public.nir_template_publik(jsonb);
drop function if exists public.nir_pilih_kunci(jsonb, text[]);
drop function if exists public.nir_larik_teks(jsonb);
drop function if exists public.nir_jenis(jsonb, text);
drop function if exists public.nir_klien();
drop function if exists public.nir_hmac(text);
drop function if exists public.nir_token_baru();
drop function if exists public.nir_tahap_sah(jsonb);

-- Fungsi trigger (triggernya sudah terhapus bersama tabel di langkah 3).
drop function if exists public.nir_sentuh();
drop function if exists public.nir_template_jaga();
drop function if exists public.nir_periode_jaga();
drop function if exists public.nir_murid_isi_token();
drop function if exists public.nir_jaga_terbit();
drop function if exists public.nir_tl_jaga();

-- ── Langkah 5. Pasang ulang school_modules_modul_check tanpa 'nir' ────────────────────────
-- Pola yang sama dengan migration 20261020100000: daftar dibaca ulang dari data, jadi modul lain
-- tidak hilang. Langkah 2 sudah membuang baris 'nir', jadi nilai itu tidak ikut terbaca.
-- Extension pgcrypto TIDAK dihapus: modul demo dan lainnya memakainya.
do $$
declare
  daftar text;
begin
  select string_agg(quote_literal(v), ', ' order by v)
    into daftar
  from (
    select unnest(array['karakter', 'mi', 'screening', 'cw', 'sc', 'pa', 'lw', 'kp', 'sw', 'wa']) as v
    union
    select distinct modul from public.school_modules where modul is not null and modul <> 'nir'
  ) s;

  execute 'alter table public.school_modules drop constraint if exists school_modules_modul_check';
  execute format(
    'alter table public.school_modules add constraint school_modules_modul_check check (modul in (%s))',
    daftar
  );
end $$;
