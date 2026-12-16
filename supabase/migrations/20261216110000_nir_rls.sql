-- Modul New Intelligence Report (nir), migration 2 dari 3: RLS dan hak akses (2026-12-16).
--
-- Jalankan sesudah 20261216100000_nir_tabel.sql. Rancangan: docs/nir/arsitektur.md bagian 3.
--
-- Aturan pokok:
--   - Admin Fammi membaca dan menulis lewat RLS dengan helper nir_boleh_kelola(). Kolom status,
--     token, aktif, pengikatan wali kelas, dan seluruh baris draf TIDAK di-grant; semuanya hanya
--     berubah lewat fungsi SECURITY DEFINER di migration 3 (A4, C1).
--   - Wali kelas terikat ke kelas lewat nir_kelas.walas_profile_id (diisi nir_terbitkan), bukan
--     lewat profiles.cakupan (A3, K13). Ia hanya membaca kelasnya pada periode terbit, token murid
--     yang periode terbit terbarunya ada di kelasnya (C14), dan master tindak lanjut disetujui.
--     Satu-satunya tulisan wali kelas: template WhatsApp miliknya (K18).
--   - Peran lain (KepalaSekolah, WakilKepalaSekolah, Yayasan, Siswa, OrangTua, peran sw/wa) tidak
--     punya policy di modul ini. anon tidak punya grant maupun policy apa pun; satu-satunya pintu
--     anon adalah fungsi nir_rapor_publik di migration 3 (K14).
--   - Helper dipanggil di policy dalam bentuk (select ...) atau `in (select ...)`, sehingga
--     dievaluasi sekali per query (InitPlan atau subplan ter-hash), bukan per baris (K15).
--
-- Aman dijalankan ulang.

-- ── 1. Helper ─────────────────────────────────────────────────────────────────────────────

-- Pembungkus is_admin_fammi(). Satu-satunya fungsi modul ini yang ber-search_path public (A7):
-- is_admin_fammi() produksi membaca `profiles` tanpa awalan skema dan ikut search_path pemanggil
-- (lihat 20261111120000), jadi fungsi ber-search_path kosong selalu memanggil pembungkus ini.
create or replace function public.nir_boleh_kelola()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(public.is_admin_fammi(), false)
$$;

-- Kelas yang terikat ke akun wali kelas yang sedang login: hanya periode terbit, hanya sekolah
-- akun itu, hanya bila modul nir sekolah itu aktif (D6).
create or replace function public.nir_kelas_saya()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select k.id
  from public.nir_kelas k
  join public.nir_periode p  on p.id = k.periode_id and p.status = 'terbit'
  join public.profiles   pr on pr.id = (select auth.uid())
                           and pr.peran = 'WaliKelas'
                           and pr.school_id = k.school_id
  where k.walas_profile_id = (select auth.uid())
    and exists (select 1 from public.school_modules sm
                where sm.school_id = k.school_id and sm.modul = 'nir' and sm.aktif)
$$;

create or replace function public.nir_periode_saya()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select distinct k.periode_id from public.nir_kelas k where k.id in (select public.nir_kelas_saya())
$$;

-- C14: murid yang PERIODE TERBIT TERBARU-nya menempatkan dia di kelas akun ini. Wali kelas lama
-- dari murid yang pindah kelas tetap membaca baris nilai periode lama, tetapi tidak lagi membaca
-- token murid itu. Aturan yang sama dipakai nir_ganti_token (K19).
create or replace function public.nir_murid_saya()
returns setof uuid language sql stable security definer set search_path = '' as $$
  select t.murid_id
  from (
    select distinct on (sp.murid_id) sp.murid_id, sp.kelas_id
    from public.nir_siswa_periode sp
    join public.nir_periode p on p.id = sp.periode_id and p.status = 'terbit'
    where sp.murid_id in (select s2.murid_id from public.nir_siswa_periode s2
                          where s2.kelas_id in (select public.nir_kelas_saya()))
    order by sp.murid_id, p.tanggal_acuan desc, p.terbit_pada desc
  ) t
  where t.kelas_id in (select public.nir_kelas_saya())
$$;

-- Pasangan (template_kode, school_id) dari periode yang boleh dibaca wali kelas.
create or replace function public.nir_template_saya()
returns table (template_kode text, school_id text) language sql stable security definer set search_path = '' as $$
  select distinct p.template_kode, p.school_id
  from public.nir_periode p
  where p.id in (select public.nir_periode_saya())
$$;

-- Dipakai policy, jadi authenticated wajib boleh menjalankannya. anon tidak.
revoke all on function public.nir_boleh_kelola() from public, anon;
revoke all on function public.nir_kelas_saya() from public, anon;
revoke all on function public.nir_periode_saya() from public, anon;
revoke all on function public.nir_murid_saya() from public, anon;
revoke all on function public.nir_template_saya() from public, anon;
grant execute on function public.nir_boleh_kelola() to authenticated;
grant execute on function public.nir_kelas_saya() to authenticated;
grant execute on function public.nir_periode_saya() to authenticated;
grant execute on function public.nir_murid_saya() to authenticated;
grant execute on function public.nir_template_saya() to authenticated;

-- ── 2. RLS menyala di semua tabel (ulangan migration 1, idempoten) ────────────────────────
alter table public.nir_template      enable row level security;
alter table public.nir_sekolah       enable row level security;
alter table public.nir_periode       enable row level security;
alter table public.nir_periode_admin enable row level security;
alter table public.nir_kelas         enable row level security;
alter table public.nir_murid         enable row level security;
alter table public.nir_murid_alias   enable row level security;
alter table public.nir_siswa_periode enable row level security;
alter table public.nir_tindak_lanjut enable row level security;
alter table public.nir_template_wa   enable row level security;
alter table public.nir_akses_log     enable row level security;
alter table public.nir_rahasia       enable row level security;
alter table public.nir_laju_klien    enable row level security;

-- ── 3. Grant ──────────────────────────────────────────────────────────────────────────────
-- Bersihkan hak bawaan Supabase untuk tabel baru di public, lalu beri ulang seperlunya.
revoke all on public.nir_template, public.nir_sekolah, public.nir_periode, public.nir_periode_admin,
  public.nir_kelas, public.nir_murid, public.nir_murid_alias, public.nir_siswa_periode,
  public.nir_tindak_lanjut, public.nir_template_wa, public.nir_akses_log, public.nir_rahasia,
  public.nir_laju_klien
  from anon, authenticated;

-- Tabel admin-only (K17, penyimpangan D yang diterima): grant tingkat tabel, karena RLS-nya hanya
-- mengembalikan baris kepada Admin Fammi.
grant select, insert, delete on public.nir_template to authenticated;
grant update (nama, status, isi, catatan) on public.nir_template to authenticated;

grant select, delete on public.nir_murid_alias to authenticated;           -- insert lewat nir_simpan_draf_batch

grant select on public.nir_periode_admin to authenticated;                 -- tulis lewat nir_simpan_draf_batch
grant update (validasi, identitas_keputusan) on public.nir_periode_admin to authenticated;

-- Insert dan update nir_sekolah tanpa kolom wali_kelas: peta akun hanya lewat nir_ikat_walas.
grant select on public.nir_sekolah to authenticated;
grant insert (school_id, template_kode, template_versi, kode_akun, identitas, kelengkapan_bawaan)
  on public.nir_sekolah to authenticated;
grant update (template_kode, template_versi, kode_akun, identitas, kelengkapan_bawaan)
  on public.nir_sekolah to authenticated;

-- Tabel yang juga dibaca wali kelas: grant baca per kolom.
grant select (id, school_id, kode, label, tanggal_acuan, status, template_kode, template_versi,
              template_tampil, identitas, tempat, tanggal, kepala_sekolah, muat_id, draf_lengkap,
              jumlah_siswa, jumlah_kelas, terbit_pada, dibuat_pada, diperbarui_pada)
  on public.nir_periode to authenticated;
grant delete on public.nir_periode to authenticated;                       -- hanya draf (trigger nir_periode_jaga)

grant select (id, periode_id, school_id, kelas_kunci, jenjang, label, urutan, wali_kelas_nama,
              walas_kunci, walas_profile_id, ringkasan, muat_id)
  on public.nir_kelas to authenticated;
grant update (label, urutan, wali_kelas_nama, walas_kunci) on public.nir_kelas to authenticated;

grant select (id, school_id, kunci_nama, nama, token, token_dibuat_pada, aktif, nonaktif_alasan,
              nonaktif_pada, dibuat_pada)
  on public.nir_murid to authenticated;
grant update (nama) on public.nir_murid to authenticated;                  -- ejaan baru = alias, bukan kunci_nama

grant select (periode_id, murid_id, kelas_id, school_id, kunci_sumber, no, data, pdf_ditahan,
              alasan_tahan, muat_id, diperbarui_pada)
  on public.nir_siswa_periode to authenticated;
grant update (pdf_ditahan, alasan_tahan) on public.nir_siswa_periode to authenticated;  -- juga setelah terbit

-- catatan_peninjau, dibuat_oleh, ditinjau_oleh TIDAK di-grant (K17): policy wali kelas memberi
-- baris disetujui, jadi grant kolom akan membuka UUID peninjau dan catatan internal kepada wali
-- kelas. Admin Fammi membacanya lewat nir_tindak_lanjut_tinjauan() di migration 3.
-- Revoke all di awal bagian ini sudah ikut mencabut grant kolom dari versi berkas yang lebih
-- lama; revoke kolom di bawah hanya penegas yang terbaca uji statis.
revoke select (catatan_peninjau, dibuat_oleh, ditinjau_oleh) on public.nir_tindak_lanjut from authenticated;
grant select (id, template_kode, school_id, indikator, kategori, versi, tahap, status, sumber,
              dibuat_pada, ditinjau_pada, diganti_pada)
  on public.nir_tindak_lanjut to authenticated;
grant insert (template_kode, school_id, indikator, kategori, versi, tahap, sumber)
  on public.nir_tindak_lanjut to authenticated;                            -- status selalu bawaan
grant update (tahap) on public.nir_tindak_lanjut to authenticated;         -- hanya baris menunggu (trigger)
grant delete on public.nir_tindak_lanjut to authenticated;                 -- hanya menunggu/ditolak (trigger)

grant select, insert, update, delete on public.nir_template_wa to authenticated;

grant select on public.nir_akses_log to authenticated;
-- nir_rahasia dan nir_laju_klien: tanpa grant apa pun (hanya fungsi SECURITY DEFINER).

-- ── 4. Policy ─────────────────────────────────────────────────────────────────────────────

-- Admin Fammi: semua tabel kecuali nir_akses_log (baca saja), nir_rahasia dan nir_laju_klien
-- (tanpa policy; hanya disentuh fungsi SECURITY DEFINER).
drop policy if exists nir_template_admin on public.nir_template;
create policy nir_template_admin on public.nir_template
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_sekolah_admin on public.nir_sekolah;
create policy nir_sekolah_admin on public.nir_sekolah
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_periode_admin on public.nir_periode;
create policy nir_periode_admin on public.nir_periode
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_periode_admin_admin on public.nir_periode_admin;
create policy nir_periode_admin_admin on public.nir_periode_admin
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_kelas_admin on public.nir_kelas;
create policy nir_kelas_admin on public.nir_kelas
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_murid_admin on public.nir_murid;
create policy nir_murid_admin on public.nir_murid
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_murid_alias_admin on public.nir_murid_alias;
create policy nir_murid_alias_admin on public.nir_murid_alias
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_siswa_periode_admin on public.nir_siswa_periode;
create policy nir_siswa_periode_admin on public.nir_siswa_periode
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_tindak_lanjut_admin on public.nir_tindak_lanjut;
create policy nir_tindak_lanjut_admin on public.nir_tindak_lanjut
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_template_wa_admin on public.nir_template_wa;
create policy nir_template_wa_admin on public.nir_template_wa
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_akses_log_admin_baca on public.nir_akses_log;
create policy nir_akses_log_admin_baca on public.nir_akses_log
for select to authenticated
using ((select public.nir_boleh_kelola()));

-- Wali kelas: baca, selalu lewat periode terbit (K16).
drop policy if exists nir_periode_walas on public.nir_periode;
create policy nir_periode_walas on public.nir_periode
for select to authenticated
using (id in (select public.nir_periode_saya()));

drop policy if exists nir_kelas_walas on public.nir_kelas;
create policy nir_kelas_walas on public.nir_kelas
for select to authenticated
using (id in (select public.nir_kelas_saya()));

drop policy if exists nir_siswa_periode_walas on public.nir_siswa_periode;
create policy nir_siswa_periode_walas on public.nir_siswa_periode
for select to authenticated
using (kelas_id in (select public.nir_kelas_saya()));

drop policy if exists nir_murid_walas on public.nir_murid;
create policy nir_murid_walas on public.nir_murid
for select to authenticated
using (id in (select public.nir_murid_saya()));

drop policy if exists nir_tindak_lanjut_walas on public.nir_tindak_lanjut;
create policy nir_tindak_lanjut_walas on public.nir_tindak_lanjut
for select to authenticated
using (
  status = 'disetujui'
  and exists (select 1 from public.nir_template_saya() t
              where t.template_kode = nir_tindak_lanjut.template_kode
                and (nir_tindak_lanjut.school_id is null or nir_tindak_lanjut.school_id = t.school_id))
);

-- Wali kelas: tulis template WhatsApp miliknya saja, dan hanya bila ia memang terikat ke kelas.
drop policy if exists nir_template_wa_pemilik on public.nir_template_wa;
create policy nir_template_wa_pemilik on public.nir_template_wa
for all to authenticated
using (profile_id = (select auth.uid()))
with check (profile_id = (select auth.uid())
            and exists (select 1 from public.nir_kelas_saya()));
