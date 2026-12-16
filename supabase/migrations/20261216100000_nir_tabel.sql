-- Modul New Intelligence Report (kode modul: nir), migration 1 dari 3: tabel (2026-12-16).
--
-- Rapor karakter per siswa dari Superhuman Docs: PDF per siswa, rapor web orang tua lewat tautan
-- bertoken (fammi.id/r/<token>, tanpa login), dan dashboard pembagian rapor untuk wali kelas.
-- Rancangan lengkap di docs/nir/arsitektur.md (bagian 2), keputusan mengikat di
-- docs/nir/keputusan-gerbang-1.md, kontrol keamanan di docs/nir/model-ancaman.md.
--
-- Isi berkas ini:
--   1. pgcrypto dan nilai 'nir' di school_modules.modul.
--   2. Kunci HMAC (nir_rahasia) dan helper internal: nir_token_baru, nir_hmac, nir_tahap_sah.
--   3. Tiga belas tabel nir_*. Setiap tabel LANGSUNG dipasangi enable row level security dan
--      revoke all dari anon dan authenticated tepat setelah dibuat, supaya tidak ada jendela waktu
--      ketika tabel terbuka lewat hak bawaan Supabase. Grant dan policy menyusul di migration 2.
--   4. Trigger penjaga: nir_sentuh, nir_template_jaga, nir_periode_jaga, nir_murid_isi_token,
--      nir_jaga_terbit, nir_tl_jaga.
--
-- Tidak ada data sekolah, akun, atau siswa yang ditanam di sini; semuanya diisi dari CMS.
-- Urutan jalan: berkas ini, lalu 20261216110000_nir_rls.sql, lalu 20261216120000_nir_fungsi.sql,
-- dalam satu sesi SQL Editor. Aman dijalankan ulang. Pembatalan: docs/nir/rollback.sql.

create extension if not exists pgcrypto with schema extensions;

-- ── 1. Entitlement modul ──────────────────────────────────────────────────────────────────
-- Pola 20261020100000: daftar lama dibaca ulang dari data, jadi modul lain tidak pernah hilang.
do $$
declare
  daftar text;
begin
  select string_agg(quote_literal(v), ', ' order by v)
    into daftar
  from (
    select unnest(array['karakter', 'mi', 'screening', 'cw', 'sc', 'pa', 'lw', 'kp', 'sw', 'wa', 'nir']) as v
    union
    select distinct modul from public.school_modules where modul is not null
  ) s;

  execute 'alter table public.school_modules drop constraint if exists school_modules_modul_check';
  execute format(
    'alter table public.school_modules add constraint school_modules_modul_check check (modul in (%s))',
    daftar
  );
end $$;

-- ── 2. Kunci HMAC dan helper internal ─────────────────────────────────────────────────────
-- Satu baris kunci acak. Dipakai untuk HMAC alamat IP di log (K05, K32). Tanpa grant dan tanpa
-- policy: tidak terbaca dari API oleh siapa pun.
create table if not exists public.nir_rahasia (
  id      boolean primary key default true check (id),
  pepper  bytea not null check (octet_length(pepper) >= 32)
);
alter table public.nir_rahasia enable row level security;
revoke all on public.nir_rahasia from anon, authenticated;

insert into public.nir_rahasia (id, pepper)
select true, extensions.gen_random_bytes(32)
where not exists (select 1 from public.nir_rahasia);

comment on table public.nir_rahasia is
  'NIR: kunci HMAC untuk log akses (IP disimpan sebagai HMAC). Tanpa grant dan tanpa policy.';

-- Token tautan orang tua (K01): 16 byte acak kriptografis, base64url tanpa padding, 22 karakter.
-- Bukan SECURITY DEFINER; hanya dipanggil dari trigger nir_murid_isi_token dan fungsi
-- nir_ganti_token/nir_terbitkan yang berjalan sebagai pemilik.
create or replace function public.nir_token_baru()
returns text language sql volatile set search_path = '' as $$
  select translate(rtrim(encode(extensions.gen_random_bytes(16), 'base64'), '='), '+/', '-_')
$$;

-- HMAC-SHA256 dengan kunci nir_rahasia, heksadesimal 64 karakter. Pembantu internal.
create or replace function public.nir_hmac(p text)
returns text language sql stable security definer set search_path = '' as $$
  select encode(extensions.hmac(convert_to(p, 'UTF8'), r.pepper, 'sha256'), 'hex')
  from public.nir_rahasia r
$$;

-- Isi larik tahap tindak lanjut: 1 sampai 5 butir teks, masing-masing 1 sampai 600 karakter.
-- TIDAK dipakai di CHECK (keputusan C16); dipanggil trigger nir_tl_jaga saja.
create or replace function public.nir_tahap_sah(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p) = 'array'
     and jsonb_array_length(p) between 1 and 5
     and not exists (
       select 1 from jsonb_array_elements(p) e
       where jsonb_typeof(e) <> 'string' or length(e #>> '{}') not between 1 and 600
     )
$$;

-- Supabase memberi EXECUTE ke anon dan authenticated untuk setiap fungsi baru lewat default
-- privileges, jadi pencabutan dari PUBLIC saja tidak cukup.
revoke all on function public.nir_token_baru() from public, anon, authenticated;
revoke all on function public.nir_hmac(text) from public, anon, authenticated;
revoke all on function public.nir_tahap_sah(jsonb) from public, anon, authenticated;

-- ── 3. Tabel ──────────────────────────────────────────────────────────────────────────────

-- 3.1 Template laporan berversi. Isi utuh di `isi` (skema nir-template/1, docs/nir/analisis.md
-- bagian 2), termasuk sumber kolom dan sidik formula. Versi yang sudah aktif tidak bisa diubah.
create table if not exists public.nir_template (
  id               uuid primary key default gen_random_uuid(),
  kode             text not null check (kode ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(kode) <= 60),
  versi            int  not null check (versi >= 1),
  nama             text not null check (length(trim(nama)) between 1 and 120),
  status           text not null default 'draf' check (status in ('draf', 'aktif', 'arsip')),
  isi              jsonb not null check (jsonb_typeof(isi) = 'object' and isi ->> 'skema' = 'nir-template/1'),
  catatan          text check (catatan is null or length(catatan) <= 2000),
  dibuat_oleh      uuid references public.profiles(id) on delete set null,
  dibuat_pada      timestamptz not null default now(),
  diperbarui_pada  timestamptz not null default now(),
  diaktifkan_pada  timestamptz,
  unique (kode, versi),
  check (isi ->> 'kode' = kode and isi ->> 'versi' = versi::text),
  -- C9: pesan WhatsApp bawaan wajib memuat kedua placeholder dan tidak memuat placeholder akun.
  check (strpos(coalesce(isi #>> '{tampilan,pesan_wa_bawaan}', ''), '[LINK_LAPORAN]') > 0
         and strpos(coalesce(isi #>> '{tampilan,pesan_wa_bawaan}', ''), '[NAMA_SISWA]') > 0
         and coalesce(isi #>> '{tampilan,pesan_wa_bawaan}', '') !~ '\[(USERNAME|PASSWORD)\]')
);
alter table public.nir_template enable row level security;
revoke all on public.nir_template from anon, authenticated;
comment on table public.nir_template is
  'NIR: template laporan berversi per jenis instrumen. Admin Fammi saja. Versi aktif/arsip terkunci (trigger nir_template_jaga).';

-- 3.2 Pengaturan sekolah. Modul aktif atau tidak tetap dibaca dari school_modules.
create table if not exists public.nir_sekolah (
  school_id          text primary key references public.schools(id) on delete restrict,
  template_kode      text not null,
  template_versi     int  not null,
  -- Awalan username wali kelas, mis. 'smatbdg' -> smatbdg.nama-wali-kelas (D5).
  kode_akun          text not null unique check (kode_akun ~ '^[a-z0-9]{2,12}$'),
  -- {nama_tampil, singkatan}; logo dibaca dari schools.logo_url saat draf dibuat.
  identitas          jsonb not null default '{}'::jsonb check (jsonb_typeof(identitas) = 'object'),
  -- Nilai BAWAAN untuk mengisi formulir periode (C5). Tidak pernah dibaca jalur tampil.
  kelengkapan_bawaan jsonb not null default '{}'::jsonb check (jsonb_typeof(kelengkapan_bawaan) = 'object'),
  -- Peta wali kelas ke akun: {<walas_kunci>: {nama, username, profile_id}}. Hanya lewat nir_ikat_walas.
  wali_kelas         jsonb not null default '{}'::jsonb check (jsonb_typeof(wali_kelas) = 'object'),
  dibuat_pada        timestamptz not null default now(),
  diperbarui_pada    timestamptz not null default now(),
  foreign key (template_kode, template_versi) references public.nir_template (kode, versi)
);
alter table public.nir_sekolah enable row level security;
revoke all on public.nir_sekolah from anon, authenticated;
comment on table public.nir_sekolah is
  'NIR: pengaturan per sekolah (template terpilih, kode akun, identitas, kelengkapan bawaan, peta akun wali kelas). Admin Fammi saja.';

-- 3.3 Periode. Status hanya berubah lewat nir_terbitkan dan nir_tarik_terbit.
create table if not exists public.nir_periode (
  id               uuid primary key default gen_random_uuid(),
  school_id        text not null references public.nir_sekolah(school_id) on delete restrict,
  kode             text not null check (kode ~ '^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$'),
  label            text not null check (length(trim(label)) between 1 and 60),
  tanggal_acuan    date not null,
  status           text not null default 'draf' check (status in ('draf', 'terbit')),
  template_kode    text not null,
  template_versi   int  not null,
  -- Salinan templateTampil(template): tanpa sumber, id kolom Superhuman, dan sidik.
  template_tampil  jsonb not null check (jsonb_typeof(template_tampil) = 'object'),
  -- {sekolah_nama, logo_url}; logo_url sudah lolos pola K26 di nir_mulai_draf (null bila tidak).
  identitas        jsonb not null check (jsonb_typeof(identitas) = 'object'),
  -- Kelengkapan periode (C5). `tanggal` = tanggal tanda tangan berupa teks tampil.
  tempat           text not null check (length(trim(tempat)) between 1 and 60),
  tanggal          text not null check (length(trim(tanggal)) between 1 and 40),
  kepala_sekolah   text not null check (length(trim(kepala_sekolah)) between 1 and 80),
  muat_id          uuid,
  draf_lengkap     boolean not null default false,
  jumlah_siswa     int check (jumlah_siswa >= 0),
  jumlah_kelas     int check (jumlah_kelas >= 0),
  terbit_pada      timestamptz,
  terbit_oleh      uuid references public.profiles(id) on delete set null,
  dibuat_pada      timestamptz not null default now(),
  diperbarui_pada  timestamptz not null default now(),
  unique (school_id, kode),
  unique (id, school_id),
  check (status = 'draf' or (draf_lengkap and terbit_pada is not null)),
  foreign key (template_kode, template_versi) references public.nir_template (kode, versi)
);
alter table public.nir_periode enable row level security;
revoke all on public.nir_periode from anon, authenticated;
create index if not exists nir_periode_sekolah_idx on public.nir_periode (school_id, status, tanggal_acuan desc);
create unique index if not exists nir_periode_muat_unik on public.nir_periode (muat_id) where muat_id is not null;
comment on table public.nir_periode is
  'NIR: periode rapor per sekolah, status draf/terbit, salinan template tampil, dan kelengkapan periode. Wali kelas membaca periode terbit yang memuat kelasnya.';

-- 3.4 Bagian periode yang hanya untuk Admin Fammi (A2): memuat kunci_sumber berisi nama.
create table if not exists public.nir_periode_admin (
  periode_id           uuid primary key references public.nir_periode(id) on delete cascade,
  template             jsonb not null,
  sumber               jsonb not null,
  sidik_formula_hasil  jsonb not null,
  validasi             jsonb not null,
  ringkasan            jsonb not null,
  identitas_keputusan  jsonb not null default '[]'::jsonb,
  kelengkapan          jsonb not null,
  diperbarui_pada      timestamptz not null default now()
);
alter table public.nir_periode_admin enable row level security;
revoke all on public.nir_periode_admin from anon, authenticated;
comment on table public.nir_periode_admin is
  'NIR: salinan template utuh, sumber, sidik, validasi, ringkasan, dan jejak keputusan identitas per periode. Admin Fammi saja.';

-- 3.5 Kelas per periode. walas_profile_id hanya diisi nir_terbitkan (A3, K13).
create table if not exists public.nir_kelas (
  id                uuid primary key default gen_random_uuid(),
  periode_id        uuid not null,
  school_id         text not null,
  kelas_kunci       text not null check (length(kelas_kunci) between 1 and 80),
  jenjang           text not null check (length(jenjang) between 1 and 20),
  label             text not null check (length(label) between 1 and 80),
  urutan            int  not null,
  -- Satu atau dua nama dipisah "; " (dua wali kelas per kelas, keputusan 2026-12-17).
  wali_kelas_nama   text not null check (length(wali_kelas_nama) between 1 and 170),
  walas_kunci       text not null,
  walas_profile_id  uuid references public.profiles(id) on delete set null,
  -- Ringkasan kelas (analisis 1.2). jumlah_pdf dan jumlah_pdf_ditahan hanya potret saat simpan;
  -- tampilan menghitung ulang dari nir_siswa_periode.pdf_ditahan (C15).
  ringkasan         jsonb not null check (jsonb_typeof(ringkasan) = 'object'),
  muat_id           uuid not null,
  unique (periode_id, kelas_kunci),
  unique (id, periode_id),
  foreign key (periode_id, school_id) references public.nir_periode (id, school_id) on delete cascade
);
alter table public.nir_kelas enable row level security;
revoke all on public.nir_kelas from anon, authenticated;
create index if not exists nir_kelas_walas_idx on public.nir_kelas (walas_profile_id) where walas_profile_id is not null;
create index if not exists nir_kelas_periode_idx on public.nir_kelas (periode_id, urutan);
create index if not exists nir_kelas_sekolah_idx on public.nir_kelas (school_id);
comment on table public.nir_kelas is
  'NIR: kelas per periode, nama wali kelas periode itu, akun wali kelas terikat, dan ringkasan kelas. Wali kelas membaca kelasnya pada periode terbit.';

-- 3.6 Identitas tetap murid per sekolah beserta token tautan orang tua.
create table if not exists public.nir_murid (
  id                 uuid primary key default gen_random_uuid(),
  school_id          text not null references public.nir_sekolah(school_id) on delete restrict,
  kunci_nama         text not null check (length(kunci_nama) between 1 and 120),
  nama               text not null check (length(nama) between 1 and 120),
  -- Diisi trigger nir_murid_isi_token, tidak pernah dari klien (K01, K03).
  token              text not null unique check (token ~ '^[A-Za-z0-9_-]{22}$'),
  token_dibuat_pada  timestamptz not null default now(),
  aktif              boolean not null default true,
  nonaktif_alasan    text check (nonaktif_alasan in ('lulus', 'pindah', 'lainnya')),
  nonaktif_pada      timestamptz,
  -- Upaya unggah yang membuat murid ini (C3), untuk membuang murid yatim.
  muat_id            uuid,
  dibuat_pada        timestamptz not null default now(),
  unique (id, school_id),
  check (aktif or nonaktif_pada is not null)
);
alter table public.nir_murid enable row level security;
revoke all on public.nir_murid from anon, authenticated;
create index if not exists nir_murid_kunci_idx on public.nir_murid (school_id, kunci_nama);
comment on table public.nir_murid is
  'NIR: identitas tetap murid per sekolah dan token tautan rapor orang tua. Tanpa NIS, telepon, atau data orang tua.';

-- 3.7 Ejaan lain nama murid (hasil konfirmasi antrian identitas).
create table if not exists public.nir_murid_alias (
  id           uuid primary key default gen_random_uuid(),
  murid_id     uuid not null,
  school_id    text not null,
  kunci_nama   text not null check (length(kunci_nama) between 1 and 120),
  cara         text not null check (cara in ('konfirmasi_admin', 'pindah_kelas_otomatis')),
  periode_id   uuid references public.nir_periode(id) on delete set null,
  dibuat_oleh  uuid references public.profiles(id) on delete set null,
  dibuat_pada  timestamptz not null default now(),
  unique (school_id, kunci_nama, murid_id),
  foreign key (murid_id, school_id) references public.nir_murid (id, school_id) on delete cascade
);
alter table public.nir_murid_alias enable row level security;
revoke all on public.nir_murid_alias from anon, authenticated;
create index if not exists nir_alias_murid_idx on public.nir_murid_alias (murid_id);
create index if not exists nir_alias_periode_idx on public.nir_murid_alias (periode_id) where periode_id is not null;
comment on table public.nir_murid_alias is
  'NIR: ejaan lain nama murid untuk pencocokan identitas antarperiode. Admin Fammi saja.';

-- 3.8 Dataset siap tampil per siswa per periode (analisis 1.1). Semua turunan sudah dihitung
-- importer di CMS; jalur baca hanya menampilkan (CLAUDE.md butir 3).
create table if not exists public.nir_siswa_periode (
  periode_id      uuid not null,
  murid_id        uuid not null,
  kelas_id        uuid not null,
  school_id       text not null,
  kunci_sumber    text not null,
  no              int  not null check (no >= 1),
  data            jsonb not null check (jsonb_typeof(data) = 'object'),
  pdf_ditahan     boolean not null default false,
  alasan_tahan    text check (alasan_tahan in ('proporsi_dinilai', 'tanpa_nilai_akhir', 'manual')),
  muat_id         uuid not null,
  diperbarui_pada timestamptz not null default now(),
  primary key (periode_id, murid_id),
  unique (periode_id, kunci_sumber),
  foreign key (kelas_id, periode_id)  references public.nir_kelas   (id, periode_id) on delete cascade,
  foreign key (periode_id, school_id) references public.nir_periode (id, school_id)  on delete cascade,
  foreign key (murid_id, school_id)   references public.nir_murid   (id, school_id)  on delete restrict,
  check (pdf_ditahan = (alasan_tahan is not null))
);
alter table public.nir_siswa_periode enable row level security;
revoke all on public.nir_siswa_periode from anon, authenticated;
create index if not exists nir_sp_kelas_idx on public.nir_siswa_periode (kelas_id, no);
create index if not exists nir_sp_murid_idx on public.nir_siswa_periode (murid_id);
comment on table public.nir_siswa_periode is
  'NIR: dataset tampil satu siswa per periode (nilai, karakter, indikator, tindak lanjut terpakai) dan status tahan PDF. Wali kelas membaca kelasnya pada periode terbit.';

-- 3.9 Master tindak lanjut berversi (A5). Hanya baris disetujui yang tayang (CLAUDE.md butir 6).
create table if not exists public.nir_tindak_lanjut (
  id                uuid primary key default gen_random_uuid(),
  template_kode     text not null,
  -- null = berlaku untuk semua sekolah pemakai template.
  school_id         text references public.nir_sekolah(school_id) on delete cascade,
  indikator         text not null check (length(indikator) between 1 and 40),
  kategori          text not null check (length(kategori) between 1 and 40),
  versi             int  not null check (versi >= 1),
  -- CHECK hanya bentuk luar larik; isi tiap butir diperiksa trigger nir_tl_jaga (C16).
  tahap             jsonb not null check (jsonb_typeof(tahap) = 'array' and jsonb_array_length(tahap) between 1 and 5),
  status            text not null default 'menunggu_persetujuan'
                    check (status in ('menunggu_persetujuan', 'disetujui', 'ditolak', 'diganti')),
  sumber            text not null check (sumber in ('xlsx', 'cms')),
  catatan_peninjau  text check (catatan_peninjau is null or length(catatan_peninjau) <= 1000),
  dibuat_oleh       uuid references public.profiles(id) on delete set null,
  dibuat_pada       timestamptz not null default now(),
  ditinjau_oleh     uuid references public.profiles(id) on delete set null,
  ditinjau_pada     timestamptz,
  diganti_pada      timestamptz
);
alter table public.nir_tindak_lanjut enable row level security;
revoke all on public.nir_tindak_lanjut from anon, authenticated;
create unique index if not exists nir_tl_versi_unik
  on public.nir_tindak_lanjut (template_kode, coalesce(school_id, '*'), indikator, kategori, versi);
create unique index if not exists nir_tl_satu_disetujui
  on public.nir_tindak_lanjut (template_kode, coalesce(school_id, '*'), indikator, kategori)
  where status = 'disetujui';
create index if not exists nir_tl_baca_idx
  on public.nir_tindak_lanjut (template_kode, indikator, kategori) where status = 'disetujui';
create index if not exists nir_tl_sekolah_idx
  on public.nir_tindak_lanjut (school_id) where school_id is not null;
comment on table public.nir_tindak_lanjut is
  'NIR: master tindak lanjut berversi per (template, sekolah, indikator, kategori). Status hanya lewat fungsi persetujuan; wali kelas dan publik membaca baris disetujui saja.';

-- 3.10 Template pesan WhatsApp milik akun wali kelas (K27, C9).
create table if not exists public.nir_template_wa (
  profile_id       uuid primary key references public.profiles(id) on delete cascade,
  isi              text not null check (
                     length(isi) between 1 and 2000
                     and strpos(isi, '[LINK_LAPORAN]') > 0
                     and strpos(isi, '[NAMA_SISWA]') > 0
                     and isi !~ '\[(USERNAME|PASSWORD)\]'
                   ),
  diperbarui_pada  timestamptz not null default now()
);
alter table public.nir_template_wa enable row level security;
revoke all on public.nir_template_wa from anon, authenticated;
comment on table public.nir_template_wa is
  'NIR: template pesan WhatsApp per akun wali kelas. Wajib memuat [NAMA_SISWA] dan [LINK_LAPORAN].';

-- 3.11 Pembatas laju dan jejak kejadian. Tanpa FK supaya log tetap ada saat baris induk dihapus.
-- Tanpa nama, tanpa token, tanpa IP mentah, tanpa user agent (K32). Disimpan 90 hari (D8),
-- kecuali buka_gagal dan gagal_tanpa_ip yang disimpan 14 hari (D8a); dibersihkan di dalam
-- nir_rapor_publik. Tiga jenis khusus ditulis nir_rapor_publik:
--   buka_gagal      satu baris ringkasan per (klien, menit): waktu = awal menit, jumlah = banyak
--                   kegagalan klien itu di menit itu.
--   gagal_tanpa_ip  satu baris ringkasan per menit untuk ember bersama 'tanpa-ip': waktu = awal
--                   menit, jumlah = banyak kegagalan di menit itu. Tetap ditulis selama batas laju
--                   aktif, supaya banjir tanpa header IP terlihat tanpa menumbuhkan log.
--   murid_ramai     tanda bahwa pembukaan sah satu murid lintas klien mencapai 60 per 15 menit.
--                   Paling banyak satu baris per murid per 15 menit; tidak menahan siapa pun.
create table if not exists public.nir_akses_log (
  id          bigint generated always as identity primary key,
  waktu       timestamptz not null default now(),
  jenis       text not null check (jenis in ('buka_ok', 'buka_gagal', 'gagal_tanpa_ip', 'murid_ramai',
                                             'ganti_token', 'murid_aktif', 'murid_nonaktif', 'terbit',
                                             'tarik_terbit')),
  klien       text check (klien is null or klien ~ '^[0-9a-f]{64}$'),
  school_id   text,
  murid_id    uuid,
  periode_id  uuid,
  pelaku      uuid,
  jumlah      int check (jumlah is null or jumlah > 0)
);
alter table public.nir_akses_log enable row level security;
revoke all on public.nir_akses_log from anon, authenticated;
-- Menyelaraskan tabel dari versi migration sebelumnya (tanpa kolom jumlah dan dua jenis baru).
-- Pada pemasangan baru keduanya tidak mengubah apa pun.
alter table public.nir_akses_log add column if not exists jumlah int check (jumlah is null or jumlah > 0);
do $$
begin
  alter table public.nir_akses_log drop constraint if exists nir_akses_log_jenis_check;
  alter table public.nir_akses_log add constraint nir_akses_log_jenis_check
    check (jenis in ('buka_ok', 'buka_gagal', 'gagal_tanpa_ip', 'murid_ramai', 'ganti_token',
                     'murid_aktif', 'murid_nonaktif', 'terbit', 'tarik_terbit'));
end $$;
-- Satu baris ringkasan per (klien, menit) untuk buka_gagal (sasaran on conflict di
-- nir_rapor_publik); menggantikan indeks (klien, waktu desc) dari versi sebelumnya.
drop index if exists public.nir_log_gagal_klien_idx;
create unique index if not exists nir_log_gagal_klien_menit_idx on public.nir_akses_log (klien, waktu)
  where jenis = 'buka_gagal';
create index if not exists nir_log_gagal_waktu_idx on public.nir_akses_log (waktu) where jenis = 'buka_gagal';
create index if not exists nir_log_waktu_idx on public.nir_akses_log (waktu);
create index if not exists nir_log_murid_idx on public.nir_akses_log (murid_id, waktu desc) where murid_id is not null;
-- Lapis 3 pembatas laju: pembukaan sah per (murid, klien).
create index if not exists nir_log_ok_murid_klien_idx on public.nir_akses_log (murid_id, klien, waktu desc)
  where jenis = 'buka_ok';
-- Satu baris ringkasan per menit untuk ember 'tanpa-ip' (sasaran on conflict di nir_rapor_publik).
create unique index if not exists nir_log_tanpa_ip_menit_idx on public.nir_akses_log (waktu)
  where jenis = 'gagal_tanpa_ip';
comment on table public.nir_akses_log is
  'NIR: log pembukaan tautan dan kejadian admin/wali kelas, klien sebagai HMAC IP. Ditulis fungsi SECURITY DEFINER saja, dibaca Admin Fammi, disimpan 90 hari (kegagalan buka tautan 14 hari).';

-- 3.12 Penghitung ringkas kegagalan per klien (lapis 1 dan ember bersama di nir_rapor_publik).
-- Satu baris per (klien, menit), di-upsert pada SETIAP pembukaan yang gagal, termasuk selama batas
-- global aktif ketika nir_akses_log berhenti mencatat kegagalan satu per satu. Dengan begitu klien
-- yang menyapu token tetap tertahan walau batas global sedang menahan pencatatan.
-- Tanpa policy dan tanpa grant: hanya nir_rapor_publik (SECURITY DEFINER) yang membaca dan
-- menulisnya, dan fungsi itu juga membuang baris yang sudah keluar dari jendela 15 menit.
create table if not exists public.nir_laju_klien (
  klien    text not null check (klien ~ '^[0-9a-f]{64}$'),
  jendela  timestamptz not null,
  jumlah   int not null default 1 check (jumlah > 0),
  primary key (klien, jendela)
);
alter table public.nir_laju_klien enable row level security;
revoke all on public.nir_laju_klien from anon, authenticated;
create index if not exists nir_laju_jendela_idx on public.nir_laju_klien (jendela);
comment on table public.nir_laju_klien is
  'NIR: penghitung kegagalan pembukaan tautan per HMAC klien per menit (batas 20 gagal per 15 menit). Tanpa IP mentah dan tanpa token; hanya diakses nir_rapor_publik.';

-- ── 4. Trigger penjaga ────────────────────────────────────────────────────────────────────

-- 4.1 diperbarui_pada (pola buku_sentuh_updated_at).
create or replace function public.nir_sentuh()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.diperbarui_pada := now();
  return new;
end $$;

drop trigger if exists nir_sentuh on public.nir_template;
create trigger nir_sentuh before update on public.nir_template
for each row execute function public.nir_sentuh();
drop trigger if exists nir_sentuh on public.nir_sekolah;
create trigger nir_sentuh before update on public.nir_sekolah
for each row execute function public.nir_sentuh();
drop trigger if exists nir_sentuh on public.nir_periode;
create trigger nir_sentuh before update on public.nir_periode
for each row execute function public.nir_sentuh();
drop trigger if exists nir_sentuh on public.nir_periode_admin;
create trigger nir_sentuh before update on public.nir_periode_admin
for each row execute function public.nir_sentuh();
drop trigger if exists nir_sentuh on public.nir_siswa_periode;
create trigger nir_sentuh before update on public.nir_siswa_periode
for each row execute function public.nir_sentuh();
drop trigger if exists nir_sentuh on public.nir_template_wa;
create trigger nir_sentuh before update on public.nir_template_wa
for each row execute function public.nir_sentuh();

-- 4.2 Template berstatus aktif atau arsip tidak boleh berubah isi, kode, maupun versi, dan tidak
-- boleh dihapus. Transisi status yang sah: draf -> aktif, aktif -> arsip, arsip -> aktif.
create or replace function public.nir_template_jaga()
returns trigger language plpgsql set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.status <> 'draf' then
      raise exception 'nir:template_terkunci';
    end if;
    return old;
  end if;

  if tg_op = 'UPDATE' then
    if old.status <> 'draf'
       and (new.isi is distinct from old.isi
            or new.kode is distinct from old.kode
            or new.versi is distinct from old.versi) then
      raise exception 'nir:template_terkunci';
    end if;
    if new.status is distinct from old.status
       and not ((old.status = 'draf' and new.status = 'aktif')
                or (old.status = 'aktif' and new.status = 'arsip')
                or (old.status = 'arsip' and new.status = 'aktif')) then
      raise exception 'nir:transisi_tidak_sah';
    end if;
    if new.status = 'aktif' and old.status <> 'aktif' then
      new.diaktifkan_pada := now();
    end if;
    return new;
  end if;

  -- INSERT
  if new.status = 'aktif' then
    new.diaktifkan_pada := now();
  end if;
  return new;
end $$;

drop trigger if exists nir_template_jaga on public.nir_template;
create trigger nir_template_jaga before insert or update or delete on public.nir_template
for each row execute function public.nir_template_jaga();

-- 4.3 Periode terbit tidak bisa dihapus. Koreksi lewat nir_tarik_terbit lebih dulu.
create or replace function public.nir_periode_jaga()
returns trigger language plpgsql set search_path = '' as $$
begin
  if old.status = 'terbit' then
    raise exception 'nir:periode_terbit_terkunci';
  end if;
  return old;
end $$;

drop trigger if exists nir_periode_jaga on public.nir_periode;
create trigger nir_periode_jaga before delete on public.nir_periode
for each row execute function public.nir_periode_jaga();

-- 4.4 Token selalu dibuat server saat murid dibuat; nilai kiriman klien diabaikan (A6, K03).
-- SECURITY DEFINER karena nir_token_baru dicabut dari semua peran API. Fungsi trigger tidak bisa
-- dipanggil langsung lewat RPC, dan satu-satunya jalur insert nir_murid adalah
-- nir_simpan_draf_batch yang memeriksa Admin Fammi.
create or replace function public.nir_murid_isi_token()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.token := public.nir_token_baru();
  new.token_dibuat_pada := now();
  return new;
end $$;

drop trigger if exists nir_murid_isi_token on public.nir_murid;
create trigger nir_murid_isi_token before insert on public.nir_murid
for each row execute function public.nir_murid_isi_token();

-- 4.5 Baris kelas dan siswa milik periode terbit tidak bisa ditulis. Pengecualian:
--   - nir_siswa_periode: update yang hanya mengubah pdf_ditahan, alasan_tahan, diperbarui_pada
--     (admin boleh menahan atau melepas PDF setelah terbit, C15);
--   - nir_kelas: update yang hanya mengubah walas_profile_id, bila menjadi null (akun wali kelas
--     dihapus, FK on delete set null) atau dari dalam nir_terbitkan (GUC nir.sedang_terbit).
-- Periode induk yang sudah tidak ada (hapus berantai dari periode draf) dianggap bukan terbit.
create or replace function public.nir_jaga_terbit()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_terbit boolean := false;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_terbit := exists (select 1 from public.nir_periode p where p.id = old.periode_id and p.status = 'terbit');
  end if;
  if tg_op in ('INSERT', 'UPDATE') and not v_terbit then
    v_terbit := exists (select 1 from public.nir_periode p where p.id = new.periode_id and p.status = 'terbit');
  end if;

  if not v_terbit then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if tg_table_name = 'nir_siswa_periode' then
      if (to_jsonb(new) - array['pdf_ditahan', 'alasan_tahan', 'diperbarui_pada'])
         = (to_jsonb(old) - array['pdf_ditahan', 'alasan_tahan', 'diperbarui_pada']) then
        return new;
      end if;
    elsif tg_table_name = 'nir_kelas' then
      if (to_jsonb(new) - 'walas_profile_id') = (to_jsonb(old) - 'walas_profile_id')
         and ((to_jsonb(new) ->> 'walas_profile_id') is null
              or current_setting('nir.sedang_terbit', true) = '1') then
        return new;
      end if;
    end if;
  end if;

  raise exception 'nir:periode_terbit_terkunci';
end $$;

drop trigger if exists nir_jaga_terbit on public.nir_kelas;
create trigger nir_jaga_terbit before insert or update or delete on public.nir_kelas
for each row execute function public.nir_jaga_terbit();
drop trigger if exists nir_jaga_terbit on public.nir_siswa_periode;
create trigger nir_jaga_terbit before insert or update or delete on public.nir_siswa_periode
for each row execute function public.nir_jaga_terbit();

-- 4.6 Master tindak lanjut (C16): isi tahap diperiksa di sini, bukan di CHECK. Baris baru selalu
-- menunggu persetujuan; tahap hanya boleh disunting selama menunggu; yang boleh dihapus hanya
-- baris menunggu atau ditolak. Status hanya berubah lewat fungsi persetujuan (kolom status tidak
-- di-grant). SECURITY DEFINER karena nir_tahap_sah dicabut dari authenticated; fungsi trigger
-- tidak bisa dipanggil langsung, dan penulisnya sudah disaring RLS (Admin Fammi).
create or replace function public.nir_tl_jaga()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'DELETE' then
    if old.status not in ('menunggu_persetujuan', 'ditolak') then
      raise exception 'nir:tindak_lanjut_terkunci';
    end if;
    return old;
  end if;

  if not coalesce(public.nir_tahap_sah(new.tahap), false) then
    raise exception 'nir:tahap_tidak_sah';
  end if;

  if tg_op = 'INSERT' then
    if new.status <> 'menunggu_persetujuan' then
      raise exception 'nir:status_tidak_sah';
    end if;
    return new;
  end if;

  if new.tahap is distinct from old.tahap and old.status <> 'menunggu_persetujuan' then
    raise exception 'nir:tindak_lanjut_terkunci';
  end if;
  return new;
end $$;

drop trigger if exists nir_tl_jaga on public.nir_tindak_lanjut;
create trigger nir_tl_jaga before insert or update or delete on public.nir_tindak_lanjut
for each row execute function public.nir_tl_jaga();

-- Fungsi trigger tidak pernah dipanggil lewat API; hak jalankan dicabut dari semua peran.
revoke all on function public.nir_sentuh() from public, anon, authenticated;
revoke all on function public.nir_template_jaga() from public, anon, authenticated;
revoke all on function public.nir_periode_jaga() from public, anon, authenticated;
revoke all on function public.nir_murid_isi_token() from public, anon, authenticated;
revoke all on function public.nir_jaga_terbit() from public, anon, authenticated;
revoke all on function public.nir_tl_jaga() from public, anon, authenticated;
