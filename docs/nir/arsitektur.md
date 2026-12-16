# Arsitektur Modul New Intelligence Report (`nir`)

Disusun 16 Desember 2026 oleh `nir-arsitek`, fase 1 rencana induk `docs/nir-new-intelligence-report-plan.md`. Masukan: `docs/nir/analisis.md` (kontrak dataset dan template), `docs/nir/angka-kunci.md`, `docs/nir/model-ancaman.md` (kontrol K01 sampai K34).

Diperbarui 16 Desember 2026 setelah Gerbang 1: butir B, C1 sampai C7, C9, C14 sampai C17, dan D di `docs/nir/keputusan-gerbang-1.md` sudah diterapkan di sini. Bila dokumen ini dan keputusan itu berbeda, keputusan itu yang berlaku, dan dokumen ini wajib dikoreksi.

Dokumen ini kontrak bagi `nir-database`, `nir-mesin`, `nir-integrasi-superhuman`, `nir-ui-rapor`, `nir-pdf-qr`, `nir-cms`, dan orkestrator. Semua SQL di sini SQL konsep: bentuk, nama, dan aturannya mengikat, tetapi `nir-database` yang menulis migration sungguhan beserta ujinya. Tidak ada nama siswa asli di dokumen ini; contoh memakai S1 sampai S5 atau nama fiktif dari fixture.

Isi:

1. Prinsip dan keputusan desain
2. Tabel
3. RLS dan hak akses
4. Fungsi SQL (publik, admin, wali kelas, internal)
5. Token dan tautan
6. Edge Function `nir-superhuman`
7. Alur tarik, simpan draf, dan terbit
8. Rute, shell, dan pratinjau
9. Kontrak antarmodul
10. Urutan migration dan pembatalan
11. Dependensi baru
12. Peta kontrol keamanan ke rancangan
13. Risiko tersisa dan keputusan pemilik produk

---

## 1. Prinsip dan keputusan desain

| # | Keputusan | Alasan |
|---|---|---|
| A1 | Semua turunan (persen, Top N, badge, tindak lanjut per siswa) dihitung `bangunDataset` di browser Admin Fammi, lalu disimpan sebagai jsonb per siswa per periode. Jalur baca hanya menampilkan. | CLAUDE.md butir 3; sama dengan pola Rapor Assa'adah (`rapor_yayasan.data`). |
| A2 | Kolom yang hanya untuk Admin Fammi ditaruh di tabel yang seluruhnya admin-only (`nir_template`, `nir_periode_admin`, `nir_murid_alias`, `nir_sekolah`), bukan disembunyikan per kolom di tabel yang juga dibaca wali kelas. | Admin dan wali kelas sama-sama role `authenticated`; grant per kolom berlaku untuk keduanya. Memecah tabel membuat K17 terpenuhi tanpa fungsi baca khusus admin. |
| A3 | Wali kelas terikat ke kelas lewat kolom eksplisit `nir_kelas.walas_profile_id`, diisi hanya oleh fungsi `nir_terbitkan`. RLS tidak membaca `profiles.cakupan`. | K13. `cakupan` berupa teks bebas yang bisa diubah di layar Pengguna dan tidak membedakan periode; kelas `X-9` bulan ini dan tahun depan bisa dipegang orang berbeda. Akun baru dari alur terbit diberi `cakupan` berawalan `nir:` (`['nir:' + label kelas, ...]`), supaya layar Pengguna tetap menampilkan kelasnya tetapi nilainya tidak pernah sama dengan `kelas_id`/`kelas`/`scope_id` modul lain yang disaring `= any(my_cakupan())` (RA2). Tidak memakai `null`: policy produksi yang tidak ada di repo bisa saja membaca cakupan kosong sebagai "seluruh sekolah". |
| A4 | Status periode, pengikatan wali kelas, token, status master tindak lanjut, dan status aktif murid hanya berubah lewat fungsi SECURITY DEFINER. Grant `update` ke `authenticated` tidak memuat kolom-kolom itu, termasuk untuk Admin Fammi. | Pemeriksaan sebelum terbit tidak bisa dilewati dengan `update` langsung; K03, K18, K19. |
| A5 | Master tindak lanjut berversi: satu baris per (template, sekolah, indikator, kategori, versi), paling banyak satu baris `disetujui` per kunci. Menyunting berarti menambah versi baru berstatus `menunggu_persetujuan`; versi lama tetap tayang sampai versi baru disetujui, lalu ditandai `diganti`. | Jalur publik membaca hanya baris `status = 'disetujui'` (CLAUDE.md butir 6) tanpa membuat kartu yang sudah terbit hilang saat admin sedang menyunting. Kolom `ditinjau_pada` dan `diganti_pada` sekaligus memungkinkan mode "beku saat terbit" bila pemilik produk memilihnya (bagian 13). |
| A6 | Token dibuat oleh trigger `before insert` dan oleh `nir_ganti_token`, tidak pernah dari klien, tidak memakai default kolom. | Default kolom yang memanggil fungsi butuh EXECUTE untuk role penulis; trigger tidak. K01, K03. |
| A7 | Fungsi SECURITY DEFINER memakai `set search_path = ''` dan nama berkualifikasi. Satu-satunya pengecualian adalah pembungkus `nir_boleh_kelola()` (`search_path = public, pg_temp`), karena `is_admin_fammi()` produksi membaca `profiles` tanpa awalan skema (catatan migration `20261111120000`). Fungsi lain memanggil pembungkus itu, bukan `is_admin_fammi()` langsung. | K15, K20, jebakan search_path. |
| A8 | Edge Function `nir-superhuman` tidak memakai service_role sama sekali. Ia memakai anon key + JWT pemanggil untuk membaca `profiles.peran`, dan token Superhuman dari secret. | Tidak ada yang perlu ditulis ke database dari Edge Function; mengurangi dampak bila fungsi bocor. |
| A9 | Penyimpanan draf dari CMS memakai `muat_id` per upaya unggah. Semua baris draf ditulis lewat satu fungsi SECURITY DEFINER `nir_simpan_draf_batch(p_muat_id, p_jenis, p_baris)`, bukan upsert PostgREST, lalu `nir_tutup_draf` memeriksa jumlah dan membuang baris dari upaya lain (C1). | Upsert PostgREST menulis `INSERT ... ON CONFLICT DO UPDATE` atas semua kolom yang dikirim, termasuk kolom kunci yang sengaja tidak di-grant `update`, sehingga gagal "permission denied". Fungsi memeriksa Admin Fammi, mengisi kunci konteks dari periode, menolak kunci yang berubah, dan idempoten per `muat_id`. Grant `update` per kolom tetap ada untuk penyuntingan biasa. |
| A10 | Rapor web publik memanggil satu RPC (`nir_rapor_publik`) yang mengembalikan semua periode terbit. Saringan periode dilakukan di halaman. | Tidak ada parameter periode yang perlu divalidasi (K08 gugur dengan sendirinya); satu jalur galat. |
| A11 | Kelengkapan (tempat, tanggal tanda tangan, kepala sekolah) adalah isian periode, parameter `nir_mulai_draf`. Wali kelas per kelas juga per periode (`nir_kelas.wali_kelas_nama`). `nir_sekolah` hanya menyimpan nilai bawaan untuk mengisi formulir. Satu bentuk untuk jalur xlsx dan cms (C5, bagian 9.1 `Kelengkapan`). | Kepala sekolah dan tanggal tanda tangan berganti antarperiode; rapor periode lama tidak boleh ikut berubah saat bawaan sekolah disunting. |
| A12 | Tidak ada fungsi buatan sendiri di dalam CHECK. Pemeriksaan yang butuh subquery (isi larik `tahap`) dijalankan trigger `nir_tl_jaga` (C16). | Fungsi di CHECK dieksekusi dengan hak role penulis, jadi butuh `grant execute` ke `authenticated`; trigger tidak. Aturan "setiap fungsi `revoke ... from public`" tetap tanpa pengecualian. |

Penamaan: semua tabel memakai `school_id` (sama dengan `profiles.school_id` dan `schools.id`), bukan `sekolah_id`. Fungsi ganti tautan bernama `nir_ganti_token` (model ancaman menyebutnya `nir_ganti_tautan`; isinya sama dengan K19).

---

## 2. Tabel

Ringkasan penulis dan pembaca:

| Tabel | Isi | Penulis | Pembaca |
|---|---|---|---|
| `nir_template` | template berversi | Admin (RLS) | Admin |
| `nir_sekolah` | pengaturan sekolah, template terpilih, identitas, kelengkapan bawaan, peta akun wali kelas | Admin (RLS), kolom `wali_kelas` hanya lewat `nir_ikat_walas` | Admin |
| `nir_periode` | periode, status, salinan template tampil, kelengkapan periode | Admin lewat `nir_mulai_draf`; status lewat `nir_terbitkan`/`nir_tarik_terbit` | Admin; wali kelas (periode terbit yang memuat kelasnya) |
| `nir_periode_admin` | salinan template utuh, sumber, sidik, validasi, ringkasan sekolah, salinan kelengkapan | `nir_simpan_draf_batch` | Admin |
| `nir_kelas` | kelas per periode, wali kelas, ringkasan kelas | `nir_simpan_draf_batch`; `walas_profile_id` hanya lewat `nir_terbitkan` | Admin; wali kelas (kelasnya, periode terbit) |
| `nir_murid` | identitas tetap per sekolah, token, aktif | `nir_simpan_draf_batch` (insert, ubah nama); Admin (RLS) untuk ubah nama manual; token lewat trigger dan `nir_ganti_token`; aktif lewat `nir_atur_murid_aktif` | Admin; wali kelas (murid yang periode terbit terbarunya ada di kelasnya) |
| `nir_murid_alias` | ejaan lain nama murid | `nir_simpan_draf_batch`; Admin (RLS) hapus | Admin |
| `nir_siswa_periode` | dataset siap tampil per siswa per periode | `nir_simpan_draf_batch`; Admin (RLS) ubah tahan PDF | Admin; wali kelas (kelasnya, periode terbit) |
| `nir_tindak_lanjut` | master tindak lanjut berversi | Admin (RLS) tanpa kolom status; status lewat `nir_setujui_tindak_lanjut`/`nir_tolak_tindak_lanjut` | Admin; wali kelas (baris `disetujui` untuk template periodenya) |
| `nir_template_wa` | template pesan WhatsApp per akun wali kelas | wali kelas pemilik (RLS) | wali kelas pemilik; Admin |
| `nir_akses_log` | jejak kejadian, pembatas laju global dan per (murid, klien) | hanya fungsi SECURITY DEFINER | Admin |
| `nir_laju_klien` | penghitung kegagalan per klien per menit (lapis 1 pembatas laju) | hanya `nir_rapor_publik` | tidak ada (tanpa policy, tanpa grant) |
| `nir_rahasia` | kunci HMAC | migration | tidak ada (tanpa policy) |

Tiga tabel tambahan dari daftar tugas (`nir_periode_admin`, `nir_rahasia`, `nir_laju_klien`) ada karena keputusan A2 dan K05.

### 2.0 Bagian pembuka migration

```sql
create extension if not exists pgcrypto with schema extensions;

-- Entitlement: tambah 'nir' ke school_modules_modul_check (pola 20261020100000).
do $$
declare daftar text;
begin
  select string_agg(quote_literal(v), ', ' order by v) into daftar
  from (
    select unnest(array['karakter','mi','screening','cw','sc','pa','lw','kp','sw','wa','nir']) as v
    union
    select distinct modul from public.school_modules where modul is not null
  ) s;
  execute 'alter table public.school_modules drop constraint if exists school_modules_modul_check';
  execute format('alter table public.school_modules add constraint school_modules_modul_check check (modul in (%s))', daftar);
end $$;
```

### 2.1 `nir_template`

```sql
create table if not exists public.nir_template (
  id               uuid primary key default gen_random_uuid(),
  kode             text not null check (kode ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(kode) <= 60),
  versi            int  not null check (versi >= 1),
  nama             text not null check (length(trim(nama)) between 1 and 120),
  status           text not null default 'draf' check (status in ('draf', 'aktif', 'arsip')),
  -- Dokumen template utuh (analisis.md bagian 2), termasuk sumber.kolom dan sidik_formula.
  isi              jsonb not null check (jsonb_typeof(isi) = 'object' and isi ->> 'skema' = 'nir-template/1'),
  catatan          text check (catatan is null or length(catatan) <= 2000),
  dibuat_oleh      uuid references public.profiles(id) on delete set null,
  dibuat_pada      timestamptz not null default now(),
  diperbarui_pada  timestamptz not null default now(),
  diaktifkan_pada  timestamptz,
  unique (kode, versi),
  check (isi ->> 'kode' = kode and isi ->> 'versi' = versi::text),
  -- C9: pesan bawaan wajib memuat kedua placeholder dan tidak memuat placeholder akun.
  check (strpos(coalesce(isi #>> '{tampilan,pesan_wa_bawaan}', ''), '[LINK_LAPORAN]') > 0
         and strpos(coalesce(isi #>> '{tampilan,pesan_wa_bawaan}', ''), '[NAMA_SISWA]') > 0
         and coalesce(isi #>> '{tampilan,pesan_wa_bawaan}', '') !~ '\[(USERNAME|PASSWORD)\]')
);
```

- `isi -> 'sidik_formula'` adalah sidik formula versi itu. Tidak ada kolom terpisah supaya tidak ada dua sumber kebenaran.
- Trigger `nir_template_jaga` (before update or delete): bila `old.status <> 'draf'`, `isi`, `kode`, dan `versi` tidak boleh berubah (`raise exception 'nir:template_terkunci'`) dan baris tidak boleh dihapus. Transisi status yang sah: `draf -> aktif`, `aktif -> arsip`, `arsip -> aktif`. Mengubah template aktif berarti menyalin ke versi baru berstatus draf.
- `validasiTemplate(template)` (nir-mesin) dijalankan CMS sebelum menyimpan dan sebelum mengaktifkan; SQL hanya menjaga bentuk dasar.
- Aktivasi (`draf -> aktif`) wajib didahului perekaman sidik: CMS menolak mengaktifkan template yang punya butir `sidik_formula.tabel_acuan` dengan `sha256: null` (atau peran kolom bersidik `null`) dan mengarahkan admin ke wizard untuk menjalankan `sidik-formula`. Alasannya di 6.3: `null` berarti `berubah` di jalur API dan `tidak_diperiksa` di jalur CSV. Template Telkom dari fixture termasuk keadaan ini.

### 2.2 `nir_sekolah`

```sql
create table if not exists public.nir_sekolah (
  school_id        text primary key references public.schools(id) on delete restrict,
  template_kode    text not null,
  template_versi   int  not null,
  -- Awalan username wali kelas, mis. 'smatbdg' -> smatbdg.budi-rekaan
  kode_akun        text not null unique check (kode_akun ~ '^[a-z0-9]{2,12}$'),
  -- {nama_tampil, singkatan}; logo dibaca dari schools.logo_url saat draf dibuat.
  identitas        jsonb not null default '{}'::jsonb check (jsonb_typeof(identitas) = 'object'),
  -- Nilai BAWAAN untuk mengisi formulir periode (C5), bentuk Kelengkapan (9.1):
  -- {periode: {label?, tempat, tanggal?, kepala_sekolah}, kelas: [{kunci, label, wali_kelas}]}
  -- Tidak pernah dibaca jalur tampil; rapor membaca nilai yang tersalin ke nir_periode dan nir_kelas.
  kelengkapan_bawaan jsonb not null default '{}'::jsonb check (jsonb_typeof(kelengkapan_bawaan) = 'object'),
  -- Peta identitas wali kelas ke akun: {<walas_kunci>: {nama, username, profile_id}}.
  -- Ditulis hanya oleh nir_ikat_walas (grant update tidak memuat kolom ini).
  wali_kelas       jsonb not null default '{}'::jsonb check (jsonb_typeof(wali_kelas) = 'object'),
  dibuat_pada      timestamptz not null default now(),
  diperbarui_pada  timestamptz not null default now(),
  foreign key (template_kode, template_versi) references public.nir_template (kode, versi)
);
```

- Modul aktif atau tidak dibaca dari `school_modules` (modul `nir`, `aktif`), bukan dari tabel ini (CLAUDE.md butir 5).
- `walas_kunci` = `kunciNama(nama tanpa gelar)` dari nir-mesin (bagian 9.1), supaya wali kelas yang sama di periode berikutnya memakai akun yang sama.

### 2.3 `nir_periode`

```sql
create table if not exists public.nir_periode (
  id               uuid primary key default gen_random_uuid(),
  school_id        text not null references public.nir_sekolah(school_id) on delete restrict,
  kode             text not null check (kode ~ '^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$'),   -- '2026-11'
  label            text not null check (length(trim(label)) between 1 and 60),        -- 'November 2026'
  tanggal_acuan    date not null,                                                       -- pengurut
  status           text not null default 'draf' check (status in ('draf', 'terbit')),
  template_kode    text not null,
  template_versi   int  not null,
  -- Salinan template untuk tampilan: hasil templateTampil(template) dari nir-mesin.
  -- Tanpa sumber, id kolom Superhuman, sidik, dan pesan_wa_bawaan.
  template_tampil  jsonb not null check (jsonb_typeof(template_tampil) = 'object'),
  -- {sekolah_nama, logo_url}; logo_url sudah lolos pola K26 di nir_mulai_draf (null bila tidak).
  identitas        jsonb not null check (jsonb_typeof(identitas) = 'object'),
  -- Kelengkapan periode (C5), dari Kelengkapan.periode. `tanggal` adalah tanggal tanda tangan
  -- dalam bentuk teks tampil ('23 Desember 2026'), berbeda dari tanggal_acuan yang hanya pengurut.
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
  unique (id, school_id),                       -- sasaran FK komposit
  check (status = 'draf' or (draf_lengkap and terbit_pada is not null)),
  foreign key (template_kode, template_versi) references public.nir_template (kode, versi)
);
create index if not exists nir_periode_sekolah_idx on public.nir_periode (school_id, status, tanggal_acuan desc);
-- nir_simpan_draf_batch menemukan periode dari muat_id.
create unique index if not exists nir_periode_muat_unik on public.nir_periode (muat_id) where muat_id is not null;
```

- Salinan template: `template_tampil` di sini (untuk wali kelas dan publik) dan salinan utuh di `nir_periode_admin.template`. Baris `nir_template` versi aktif juga tidak bisa berubah (2.1), jadi ketiganya selalu sama.
- Trigger `nir_periode_jaga` (before delete): periode `terbit` tidak bisa dihapus (`nir:periode_terbit_terkunci`).

### 2.4 `nir_periode_admin`

```sql
create table if not exists public.nir_periode_admin (
  periode_id           uuid primary key references public.nir_periode(id) on delete cascade,
  template             jsonb not null,        -- salinan utuh template yang dipakai
  sumber               jsonb not null,        -- jalur, dokumen/berkas per jenjang, waktu tarik
  sidik_formula_hasil  jsonb not null,        -- {peran: 'cocok'|'berubah'|'tidak_diperiksa'}
  validasi             jsonb not null,        -- {galat: [], peringatan: []}, kode tetap analisis 1.6
  ringkasan            jsonb not null,        -- bagian 1.3 analisis: jumlah_*, per_jenjang, tindak_lanjut_per_kategori
  identitas_keputusan  jsonb not null default '[]'::jsonb,  -- jejak keputusan antrian identitas (tanpa nama, hanya kunci_sumber dan murid_id)
  kelengkapan          jsonb not null,        -- salinan utuh Kelengkapan yang dipakai periode ini (C5), untuk audit
  diperbarui_pada      timestamptz not null default now()
);
```

`validasi.peringatan` memuat `kunci_sumber` (berisi nama), jadi tabel ini admin-only. Keputusan identitas menyimpan `kunci_sumber`; karena tabelnya admin-only, ini tidak melanggar K32.

### 2.5 `nir_kelas`

```sql
create table if not exists public.nir_kelas (
  id                uuid primary key default gen_random_uuid(),
  periode_id        uuid not null,
  school_id         text not null,
  kelas_kunci       text not null check (length(kelas_kunci) between 1 and 80),   -- 'X|9'
  jenjang           text not null check (length(jenjang) between 1 and 20),
  label             text not null check (length(label) between 1 and 80),         -- 'Kelas X - 9'
  urutan            int  not null,
  -- Wali kelas per kelas per periode (C5), dari Kelengkapan.kelas[].wali_kelas.
  -- Kepala sekolah, tempat, dan tanggal TIDAK di sini; ketiganya kolom nir_periode.
  wali_kelas_nama   text not null check (length(wali_kelas_nama) between 1 and 80),
  walas_kunci       text not null,
  -- Diisi hanya oleh nir_terbitkan dari nir_sekolah.wali_kelas.
  walas_profile_id  uuid references public.profiles(id) on delete set null,
  -- Bagian 1.2 analisis: total_siswa, jumlah_bernilai, rata_rata_persen, persen_tertinggi,
  -- jumlah_terbaik, jumlah_perlu_perhatian, jumlah_belum_lengkap, jumlah_pdf_ditahan, jumlah_pdf,
  -- jumlah_tindak_lanjut, jumlah_siswa_tindak_lanjut.
  -- jumlah_pdf_ditahan dan jumlah_pdf adalah potret saat simpan draf. Tampilan TIDAK memakainya
  -- karena admin boleh mengubah tahan PDF setelah terbit (C15); lihat 9.4.
  ringkasan         jsonb not null check (jsonb_typeof(ringkasan) = 'object'),
  muat_id           uuid not null,
  unique (periode_id, kelas_kunci),
  unique (id, periode_id),
  foreign key (periode_id, school_id) references public.nir_periode (id, school_id) on delete cascade
);
create index if not exists nir_kelas_walas_idx on public.nir_kelas (walas_profile_id) where walas_profile_id is not null;
create index if not exists nir_kelas_periode_idx on public.nir_kelas (periode_id, urutan);
```

### 2.6 `nir_murid`

```sql
create table if not exists public.nir_murid (
  id                 uuid primary key default gen_random_uuid(),  -- boleh dikirim klien (crypto.randomUUID), bukan rahasia
  school_id          text not null references public.nir_sekolah(school_id) on delete restrict,
  kunci_nama         text not null check (length(kunci_nama) between 1 and 120),
  nama               text not null check (length(nama) between 1 and 120),   -- nama tampil terakhir
  token              text not null unique check (token ~ '^[A-Za-z0-9_-]{22}$'),
  token_dibuat_pada  timestamptz not null default now(),
  aktif              boolean not null default true,
  nonaktif_alasan    text check (nonaktif_alasan in ('lulus', 'pindah', 'lainnya')),
  nonaktif_pada      timestamptz,
  -- Upaya unggah yang membuat murid ini (C3). Dipakai nir_tutup_draf untuk membuang murid yatim
  -- dari upaya yang sudah diganti.
  muat_id            uuid,
  dibuat_pada        timestamptz not null default now(),
  unique (id, school_id),
  check (aktif or nonaktif_pada is not null)
);
create index if not exists nir_murid_kunci_idx on public.nir_murid (school_id, kunci_nama);
```

- **Murid yatim** = murid tanpa satu pun baris `nir_siswa_periode` (sisa upaya simpan yang putus). Murid yatim tidak pernah jadi kandidat `cocokkanIdentitas` (C3) dan dihapus `nir_tutup_draf` bila `muat_id`-nya bukan `muat_id` periode mana pun (4.4).

- Trigger `nir_murid_isi_token` (before insert, SECURITY DEFINER, `search_path = ''`): `new.token := public.nir_token_baru(); new.token_dibuat_pada := now();` tanpa melihat nilai yang dikirim. Trigger BEFORE berjalan sebelum pemeriksaan NOT NULL, jadi insert tanpa kolom token sah.
- Tidak ada unik pada `(school_id, kunci_nama)`: dua siswa bernama sama di kelas berbeda tetap dua murid.
- Tidak ada kolom NIS, nomor telepon, atau data orang tua. Tidak ada kolom PIN atau kata sandi.

### 2.7 `nir_murid_alias`

```sql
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
```

### 2.8 `nir_siswa_periode`

```sql
create table if not exists public.nir_siswa_periode (
  periode_id      uuid not null,
  murid_id        uuid not null,
  kelas_id        uuid not null,
  school_id       text not null,
  kunci_sumber    text not null,                  -- 'X|9|NAMA', untuk pencocokan dan uji
  no              int  not null check (no >= 1),  -- R15
  -- Dataset tampil satu siswa: bagian 1.1 analisis TANPA murid_id, kunci_sumber, pdf_ditahan, alasan_tahan,
  -- termasuk urutan_karakter (C2) dan bendera turunan C8. nir_simpan_draf_batch membuang keempat kunci
  -- itu dari data bila terkirim.
  data            jsonb not null check (jsonb_typeof(data) = 'object'),
  -- Nilai efektif (aturan tahan_pdf atau ubahan admin). Boleh diubah admin setelah terbit.
  pdf_ditahan     boolean not null default false,
  alasan_tahan    text check (alasan_tahan in ('proporsi_dinilai', 'tanpa_nilai_akhir', 'manual')),
  muat_id         uuid not null,
  diperbarui_pada timestamptz not null default now(),
  primary key (periode_id, murid_id),
  unique (periode_id, kunci_sumber),
  foreign key (kelas_id, periode_id)  references public.nir_kelas   (id, periode_id)  on delete cascade,
  foreign key (periode_id, school_id) references public.nir_periode (id, school_id)   on delete cascade,
  foreign key (murid_id, school_id)   references public.nir_murid   (id, school_id)   on delete restrict,
  check (pdf_ditahan = (alasan_tahan is not null))
);
create index if not exists nir_sp_kelas_idx on public.nir_siswa_periode (kelas_id, no);
create index if not exists nir_sp_murid_idx on public.nir_siswa_periode (murid_id);
```

FK komposit menjamin siswa, kelas, periode, dan murid selalu satu sekolah.

Trigger `nir_jaga_terbit` (before insert, update, delete pada `nir_kelas` dan `nir_siswa_periode`): bila periode induk `terbit`, tolak (`nir:periode_terbit_terkunci`), kecuali `update` `nir_siswa_periode` yang hanya mengubah `pdf_ditahan`, `alasan_tahan`, `diperbarui_pada`, dan `update` `nir_kelas.walas_profile_id` dari dalam `nir_terbitkan` (pengecualian lewat `current_setting('nir.sedang_terbit', true) = '1'` yang dipasang fungsi itu dengan `set_config(..., true)`).

### 2.9 `nir_tindak_lanjut`

```sql
-- Helper internal, TIDAK dipakai di CHECK (C16). Dipanggil hanya dari trigger nir_tl_jaga.
create or replace function public.nir_tahap_sah(p jsonb)
returns boolean language sql immutable set search_path = '' as $$
  select jsonb_typeof(p) = 'array'
     and jsonb_array_length(p) between 1 and 5
     and not exists (
       select 1 from jsonb_array_elements(p) e
       where jsonb_typeof(e) <> 'string' or length(e #>> '{}') not between 1 and 600
     )
$$;
revoke all on function public.nir_tahap_sah(jsonb) from public, anon, authenticated;

create table if not exists public.nir_tindak_lanjut (
  id                uuid primary key default gen_random_uuid(),
  template_kode     text not null,
  school_id         text references public.nir_sekolah(school_id) on delete cascade,  -- null = berlaku untuk semua sekolah pemakai template
  indikator         text not null check (length(indikator) between 1 and 40),      -- kode indikator
  kategori          text not null check (length(kategori) between 1 and 40),       -- kode tingkat skala
  versi             int  not null check (versi >= 1),
  -- ["teks tahap 1", ...]. CHECK hanya bentuk luar (tanpa subquery, tanpa fungsi buatan sendiri);
  -- isi tiap butir diperiksa trigger nir_tl_jaga (C16).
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
create unique index if not exists nir_tl_versi_unik
  on public.nir_tindak_lanjut (template_kode, coalesce(school_id, '*'), indikator, kategori, versi);
create unique index if not exists nir_tl_satu_disetujui
  on public.nir_tindak_lanjut (template_kode, coalesce(school_id, '*'), indikator, kategori)
  where status = 'disetujui';
create index if not exists nir_tl_baca_idx
  on public.nir_tindak_lanjut (template_kode, indikator, kategori) where status = 'disetujui';
```

- **Keputusan C16 (dipilih arsitek): trigger, bukan grant.** `nir_tahap_sah` tidak dipakai di CHECK. Trigger `nir_tl_jaga` (bagian 4.4) dijalankan `before insert or update or delete` dan memanggil `nir_tahap_sah(new.tahap)` pada insert dan update; gagal -> `raise exception 'nir:tahap_tidak_sah'`. Alasannya: (1) fungsi di CHECK dieksekusi dengan hak role penulis, jadi harus di-grant ke `authenticated`, sedangkan fungsi trigger cukup dimiliki pemilik tabel; (2) uji statis "setiap fungsi `nir_` di-`revoke ... from public`, satu-satunya grant ke anon `nir_rapor_publik`" tetap berlaku tanpa pengecualian; (3) penjaga lain tabel ini sudah di trigger yang sama, jadi satu tempat. Konsekuensi: baris lama tidak diperiksa ulang bila aturan berubah (CHECK juga tidak); tidak relevan karena tabel baru.
- Jumlah tahap wajib sama dengan `template.tindak_lanjut.jumlah_tahap`; diperiksa CMS saat impor dan `nir_periksa_terbit` saat terbit.
- Baris `school_id` sekolah tertentu didahulukan dari baris `school_id is null` untuk kunci yang sama.
- Teks tahap berasal dari sheet sekolah (jalur xlsx) atau ketikan admin; tidak ada jalur Gemini di modul ini. Bila kelak ada, drafnya tetap masuk sebagai `menunggu_persetujuan`.

### 2.10 `nir_template_wa`

```sql
create table if not exists public.nir_template_wa (
  profile_id       uuid primary key references public.profiles(id) on delete cascade,
  -- C9: semua placeholder wajib (PLACEHOLDER_WA di lib/kontrak.js) harus ada.
  isi              text not null check (
                     length(isi) between 1 and 2000
                     and strpos(isi, '[LINK_LAPORAN]') > 0
                     and strpos(isi, '[NAMA_SISWA]') > 0
                     and isi !~ '\[(USERNAME|PASSWORD)\]'
                   ),
  diperbarui_pada  timestamptz not null default now()
);
```

Check constraint tidak bisa membaca template periode, jadi database memeriksa seluruh `PLACEHOLDER_WA` (dua-duanya). `validasiTemplate` menolak `placeholder_wa_wajib` yang bukan himpunan bagian `PLACEHOLDER_WA` atau yang tidak memuat `[LINK_LAPORAN]`. Akibatnya database bisa lebih ketat dari template (template yang tidak mewajibkan `[NAMA_SISWA]` tetap tidak bisa menyimpan pesan tanpa nama); itu disengaja. Uji statis `migration.test.js` memastikan daftar di constraint sama dengan `PLACEHOLDER_WA`.

Tanpa baris milik wali kelas, dashboard memakai `template_tampil.pesan_wa_bawaan`. `templateTampil()` menaruh pesan bawaan itu di akar `template_tampil` (bukan di dalam `tampilan`), dan fungsi publik membuang kunci itu sebelum dikirim ke orang tua (bagian 4.1).

### 2.11 `nir_akses_log`

```sql
create table if not exists public.nir_akses_log (
  id          bigint generated always as identity primary key,
  waktu       timestamptz not null default now(),
  jenis       text not null check (jenis in ('buka_ok', 'buka_gagal', 'gagal_tanpa_ip', 'murid_ramai',
                                             'ganti_token', 'murid_aktif', 'murid_nonaktif', 'terbit',
                                             'tarik_terbit')),
  klien       text check (klien is null or klien ~ '^[0-9a-f]{64}$'),  -- HMAC IP, bukan IP
  school_id   text,
  murid_id    uuid,
  periode_id  uuid,
  pelaku      uuid,          -- profile pemanggil untuk kejadian admin/wali kelas
  jumlah      int check (jumlah is null or jumlah > 0)   -- hanya buka_gagal, gagal_tanpa_ip, dan murid_ramai
);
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
```

Tanpa FK supaya log tetap ada saat baris induk dihapus. Tanpa nama, tanpa token, tanpa IP mentah, tanpa user agent. Masa simpan 90 hari (D8), kecuali `buka_gagal` dan `gagal_tanpa_ip` yang disimpan 14 hari (D8a, karena hanya dipakai pembatas laju dan tanda banjir); keduanya dibersihkan di dalam `nir_rapor_publik` (bagian 4.1). Tiga jenis khusus ditulis `nir_rapor_publik`: `buka_gagal` (satu baris ringkasan per (klien, menit), `waktu` = awal menit, `jumlah` = banyak kegagalan klien itu di menit itu, lewat `on conflict` pada indeks unik `nir_log_gagal_klien_menit_idx`), `gagal_tanpa_ip` (satu baris per menit untuk ember bersama, `waktu` = awal menit, `jumlah` = banyak kegagalan di menit itu, tetap ditulis selama batas aktif) dan `murid_ramai` (tanda bahwa pembukaan sah satu murid lintas klien mencapai 60 per 15 menit, paling banyak satu baris per murid per 15 menit, tidak menahan siapa pun). Baris `buka_ok` dibatasi 60 per (murid, klien) oleh lapis 3 dan 300 per murid lintas klien oleh batas pencatatan, keduanya per 15 menit (4.1). Migration memuat blok `alter table ... add column if not exists jumlah`, pemasangan ulang `nir_akses_log_jenis_check`, dan `drop index if exists nir_log_gagal_klien_idx` (indeks lama yang digantikan `nir_log_gagal_klien_menit_idx`) supaya tabel dari versi migration sebelumnya ikut selaras.

### 2.11a `nir_laju_klien`

```sql
create table if not exists public.nir_laju_klien (
  klien    text not null check (klien ~ '^[0-9a-f]{64}$'),
  jendela  timestamptz not null,                 -- awal menit
  jumlah   int not null default 1 check (jumlah > 0),
  primary key (klien, jendela)
);
alter table public.nir_laju_klien enable row level security;
revoke all on public.nir_laju_klien from anon, authenticated;
create index if not exists nir_laju_jendela_idx on public.nir_laju_klien (jendela);
```

Satu baris per (klien, menit), di-upsert pada SETIAP pembukaan gagal, termasuk selama batas global menahan pencatatan `buka_gagal`. Dengan begitu token salah dari klien yang menyapu tetap dijawab `batas_laju` walau `nir_akses_log` berhenti mencatat kegagalan satu per satu. Penghitung ini hanya dibaca sesudah pencarian, di cabang token tidak ditemukan; token sah tidak pernah tertahan olehnya (K05, temuan CGNAT). Tanpa policy dan tanpa grant; hanya `nir_rapor_publik` yang membaca, menulis, dan membuang baris yang keluar dari jendela 15 menit.

### 2.12 `nir_rahasia`

```sql
create table if not exists public.nir_rahasia (
  id      boolean primary key default true check (id),
  pepper  bytea not null check (octet_length(pepper) >= 32)
);
insert into public.nir_rahasia (id, pepper)
select true, extensions.gen_random_bytes(32)
where not exists (select 1 from public.nir_rahasia);
```

### 2.13 `updated_at`

Satu trigger `nir_sentuh` (pola `buku_sentuh_updated_at`) mengisi `diperbarui_pada` di `nir_template`, `nir_sekolah`, `nir_periode`, `nir_periode_admin`, `nir_siswa_periode`, `nir_template_wa`.

---

## 3. RLS dan hak akses

### 3.1 Helper

```sql
-- Satu-satunya fungsi ber-search_path public (lihat A7).
create or replace function public.nir_boleh_kelola()
returns boolean language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(public.is_admin_fammi(), false)
$$;

-- Kelas yang terikat ke akun wali kelas yang sedang login, hanya periode terbit,
-- hanya sekolah akun itu, hanya bila modul nir aktif.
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
-- dari murid yang sudah pindah kelas tetap melihat baris nilainya di periode lama (nir_siswa_periode),
-- tetapi tidak lagi membaca token murid itu. Aturan yang sama dipakai nir_ganti_token.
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
  select distinct p.template_kode, p.school_id from public.nir_periode p where p.id in (select public.nir_periode_saya())
$$;
```

Semua helper di atas `revoke all ... from public, anon` lalu `grant execute ... to authenticated`. Dipakai di policy dalam bentuk `kolom in (select public.nir_x_saya())`, yang dievaluasi sekali per query (subplan ter-hash, bukan per baris), setara pola InitPlan.

`profiles.peran` dibaca dari tabel, bukan dari klaim JWT (K23 untuk SQL).

### 3.2 Grant

```sql
-- Bersihkan hak bawaan Supabase untuk tabel baru di public.
revoke all on public.nir_template, public.nir_sekolah, public.nir_periode, public.nir_periode_admin,
  public.nir_kelas, public.nir_murid, public.nir_murid_alias, public.nir_siswa_periode,
  public.nir_tindak_lanjut, public.nir_template_wa, public.nir_akses_log, public.nir_rahasia,
  public.nir_laju_klien
  from anon, authenticated;

-- Tabel admin-only (K17, penyimpangan D yang diterima): grant TINGKAT TABEL, karena RLS-nya hanya
-- mengembalikan baris kepada Admin Fammi. Grant per kolom di tabel ini tidak menambah perlindungan.
grant select, insert, delete on public.nir_template to authenticated;
grant update (nama, status, isi, catatan) on public.nir_template to authenticated;
grant select, delete on public.nir_murid_alias to authenticated;          -- insert lewat nir_simpan_draf_batch
grant select on public.nir_periode_admin to authenticated;                -- tulis lewat nir_simpan_draf_batch
grant update (validasi, identitas_keputusan) on public.nir_periode_admin to authenticated;  -- catatan tinjauan setelah simpan
grant select, insert on public.nir_sekolah to authenticated;
grant update (template_kode, template_versi, kode_akun, identitas, kelengkapan_bawaan) on public.nir_sekolah to authenticated;  -- tanpa wali_kelas

-- Tabel yang juga dibaca wali kelas: grant baca per kolom (semua kolom yang aman bagi wali kelas).
grant select (id, school_id, kode, label, tanggal_acuan, status, template_kode, template_versi,
              template_tampil, identitas, tempat, tanggal, kepala_sekolah, muat_id, draf_lengkap,
              jumlah_siswa, jumlah_kelas, terbit_pada, dibuat_pada, diperbarui_pada)
  on public.nir_periode to authenticated;
grant delete on public.nir_periode to authenticated;                       -- hanya draf (trigger)
-- insert/update nir_periode: tidak ada; lewat nir_mulai_draf.

grant select (id, periode_id, school_id, kelas_kunci, jenjang, label, urutan, wali_kelas_nama,
              walas_kunci, walas_profile_id, ringkasan, muat_id)
  on public.nir_kelas to authenticated;
-- insert/upsert nir_kelas: tidak ada; lewat nir_simpan_draf_batch (C1). Update per kolom untuk koreksi draf:
grant update (label, urutan, wali_kelas_nama, walas_kunci) on public.nir_kelas to authenticated;
-- delete nir_kelas: tidak ada; sisa upaya lain dibuang nir_tutup_draf, draf utuh dibuang lewat hapus periode (cascade).

grant select (id, school_id, kunci_nama, nama, token, token_dibuat_pada, aktif, nonaktif_alasan,
              nonaktif_pada, dibuat_pada)
  on public.nir_murid to authenticated;
-- insert nir_murid: lewat nir_simpan_draf_batch (token dari trigger, aktif bawaan).
grant update (nama) on public.nir_murid to authenticated;                  -- kunci_nama tidak diubah; ejaan baru = alias

grant select (periode_id, murid_id, kelas_id, school_id, kunci_sumber, no, data, pdf_ditahan,
              alasan_tahan, muat_id, diperbarui_pada)
  on public.nir_siswa_periode to authenticated;
-- insert/upsert nir_siswa_periode: lewat nir_simpan_draf_batch (C1).
grant update (pdf_ditahan, alasan_tahan) on public.nir_siswa_periode to authenticated;  -- tahan PDF, juga setelah terbit

grant select (id, template_kode, school_id, indikator, kategori, versi, tahap, status, sumber,
              dibuat_pada, ditinjau_pada, diganti_pada) on public.nir_tindak_lanjut to authenticated;
grant select (catatan_peninjau, dibuat_oleh, ditinjau_oleh) on public.nir_tindak_lanjut to authenticated;
grant insert (template_kode, school_id, indikator, kategori, versi, tahap, sumber) on public.nir_tindak_lanjut to authenticated;  -- status selalu default
grant update (tahap) on public.nir_tindak_lanjut to authenticated;          -- hanya baris menunggu (trigger)
grant delete on public.nir_tindak_lanjut to authenticated;                  -- hanya baris menunggu/ditolak (trigger)

grant select, insert, update, delete on public.nir_template_wa to authenticated;
grant select on public.nir_akses_log to authenticated;
-- nir_rahasia dan nir_laju_klien: tanpa grant apa pun (hanya fungsi SECURITY DEFINER).
```

Catatan untuk `nir-database` dan `nir-keamanan`:

- **K17 sesuai penyimpangan D yang diterima.** Tabel admin-only (`nir_template`, `nir_sekolah`, `nir_periode_admin`, `nir_murid_alias`, `nir_akses_log`) memakai grant tingkat tabel karena RLS-nya hanya mengembalikan baris kepada Admin Fammi. Di tabel yang juga dibaca wali kelas, grant ditulis per kolom; wali kelas BOLEH membaca `nir_siswa_periode.kunci_sumber`, `nir_murid.kunci_nama`, dan `nir_kelas.walas_kunci` pada baris kelasnya, karena isinya nama siswa kelasnya sendiri (yang memang ia lihat) dan nama dirinya. `walas_profile_id` di baris yang terbaca wali kelas selalu id dirinya. Query wali kelas di 9.4 tetap tidak meminta kolom-kolom itu.
- `catatan_peninjau`, `dibuat_oleh`, `ditinjau_oleh` di `nir_tindak_lanjut` terbaca wali kelas hanya untuk baris `disetujui`; catatan peninjau diisi saat menolak, jadi pada baris disetujui umumnya kosong. Bila kelak catatan juga diisi saat menyetujui, pindahkan ke tabel admin-only.
- Tulis draf tidak memakai grant `insert`: semua baris draf masuk lewat `nir_simpan_draf_batch` (C1). Grant `update` per kolom yang tersisa hanya untuk penyuntingan biasa (nama murid, tahan PDF, label dan wali kelas draf, catatan validasi).
- Tidak ada grant apa pun ke `anon`. Tidak ada view dan materialized view di modul ini.

### 3.3 Policy

Semua tabel: `alter table ... enable row level security;`. Policy berikut ditulis dengan `drop policy if exists` lebih dulu supaya migration bisa dijalankan ulang.

```sql
-- Pola admin untuk setiap tabel kecuali nir_akses_log, nir_rahasia, dan nir_laju_klien:
create policy <tabel>_admin on public.<tabel>
  for all to authenticated
  using ((select public.nir_boleh_kelola()))
  with check ((select public.nir_boleh_kelola()));

-- nir_akses_log: admin baca saja; tulis hanya lewat fungsi definer.
create policy nir_akses_log_admin_baca on public.nir_akses_log
  for select to authenticated using ((select public.nir_boleh_kelola()));

-- Wali kelas: baca.
create policy nir_periode_walas on public.nir_periode
  for select to authenticated using (id in (select public.nir_periode_saya()));

create policy nir_kelas_walas on public.nir_kelas
  for select to authenticated using (id in (select public.nir_kelas_saya()));

create policy nir_siswa_periode_walas on public.nir_siswa_periode
  for select to authenticated using (kelas_id in (select public.nir_kelas_saya()));

create policy nir_murid_walas on public.nir_murid
  for select to authenticated using (id in (select public.nir_murid_saya()));

create policy nir_tindak_lanjut_walas on public.nir_tindak_lanjut
  for select to authenticated using (
    status = 'disetujui'
    and exists (select 1 from public.nir_template_saya() t
                where t.template_kode = nir_tindak_lanjut.template_kode
                  and (nir_tindak_lanjut.school_id is null or nir_tindak_lanjut.school_id = t.school_id))
  );

-- Wali kelas: tulis template WA miliknya saja.
create policy nir_template_wa_pemilik on public.nir_template_wa
  for all to authenticated
  using (profile_id = (select auth.uid()))
  with check (profile_id = (select auth.uid())
              and exists (select 1 from public.nir_kelas_saya()));
```

Matriks hasil:

| Tabel | anon | Admin Fammi | Wali kelas terikat | Wali kelas lain / peran lain / sekolah lain |
|---|---|---|---|---|
| `nir_template` | - | CRUD (terkunci bila aktif) | - | - |
| `nir_sekolah` | - | CRU, `wali_kelas` lewat fungsi | - | - |
| `nir_periode` | - | baca, hapus draf; tulis lewat fungsi | baca periode terbit yang memuat kelasnya | - |
| `nir_periode_admin` | - | baca, ubah catatan; tulis lewat `nir_simpan_draf_batch` | - | - |
| `nir_kelas` | - | baca, ubah label/wali kelas draf; tulis lewat `nir_simpan_draf_batch` | baca kelasnya | - |
| `nir_murid` | - | baca, ubah nama; insert lewat `nir_simpan_draf_batch`; token/aktif lewat fungsi | baca murid yang periode terbit terbarunya di kelasnya (C14) | - |
| `nir_murid_alias` | - | baca, hapus; insert lewat `nir_simpan_draf_batch` | - | - |
| `nir_siswa_periode` | - | baca, ubah tahan PDF (juga setelah terbit); tulis lewat `nir_simpan_draf_batch` | baca kelasnya | - |
| `nir_tindak_lanjut` | - | CRUD menunggu; status lewat fungsi | baca `disetujui` untuk template periodenya | - |
| `nir_template_wa` | - | CRUD | CRUD baris miliknya | baris miliknya saja, tidak bisa insert tanpa kelas terikat |
| `nir_akses_log` | - | baca | - | - |
| `nir_laju_klien` | - | - | - | - |
| `nir_rahasia` | - | - | - | - |

Peran KepalaSekolah, WakilKepalaSekolah, Yayasan, Siswa, OrangTua, dan peran modul `sw`/`wa` tidak punya policy di modul ini (K13).

---

## 4. Fungsi SQL

Aturan umum (K20): `security definer`, `set search_path = ''`, nama berkualifikasi, pemeriksaan pemanggil di baris awal, `revoke all on function ... from public, anon, authenticated`, lalu grant hanya ke role yang perlu. Fungsi admin melempar galat `raise exception 'nir:<kode>'` (dibaca CMS dari `error.message`) supaya transaksi batal utuh. Fungsi publik mengembalikan jsonb dan tidak pernah melempar galat untuk masukan buruk.

| Fungsi | Pemanggil | Volatilitas |
|---|---|---|
| `nir_rapor_publik(p_token text) returns jsonb` | anon, authenticated | volatile |
| `nir_ganti_token(p_murid uuid) returns jsonb` | authenticated (admin, wali kelas terikat) | volatile |
| `nir_saya() returns jsonb` | authenticated | stable |
| `nir_mulai_draf(...) returns jsonb` | authenticated (admin) | volatile |
| `nir_simpan_draf_batch(p_muat_id uuid, p_jenis text, p_baris jsonb) returns jsonb` | admin | volatile |
| `nir_tutup_draf(p_periode uuid, p_muat uuid, p_jumlah_kelas int, p_jumlah_siswa int) returns jsonb` | admin | volatile |
| `nir_periksa_terbit(p_periode uuid) returns jsonb` | admin | stable |
| `nir_ikat_walas(p_school text, p_walas jsonb) returns jsonb` | admin | volatile |
| `nir_terbitkan(p_periode uuid) returns jsonb` | admin | volatile |
| `nir_tarik_terbit(p_periode uuid) returns jsonb` | admin | volatile |
| `nir_atur_murid_aktif(p_murid uuid, p_aktif boolean, p_alasan text) returns jsonb` | admin | volatile |
| `nir_setujui_tindak_lanjut(p_ids uuid[]) returns jsonb` | admin | volatile |
| `nir_tolak_tindak_lanjut(p_ids uuid[], p_catatan text) returns jsonb` | admin | volatile |
| `nir_token_baru()`, `nir_hmac(text)`, `nir_klien()`, `nir_jenis(jsonb, text)`, `nir_larik_teks(jsonb)`, `nir_pilih_kunci(jsonb, text[])`, `nir_template_publik(jsonb)`, `nir_data_publik(jsonb)`, `nir_penghalang_terbit(uuid)` | internal | - |

### 4.1 `nir_rapor_publik`

`nir_token_baru` dan `nir_hmac` ada di migration 1 (`20261216100000_nir_tabel.sql`); sisanya di migration 3.

```sql
create or replace function public.nir_token_baru()
returns text language sql volatile set search_path = '' as $$
  -- 16 byte acak -> base64 24 karakter dengan '==' -> base64url 22 karakter tanpa padding.
  select translate(rtrim(encode(extensions.gen_random_bytes(16), 'base64'), '='), '+/', '-_')
$$;

create or replace function public.nir_hmac(p text)
returns text language sql stable security definer set search_path = '' as $$
  select encode(extensions.hmac(convert_to(p, 'UTF8'), r.pepper, 'sha256'), 'hex') from public.nir_rahasia r
$$;

-- Kunci pembatas laju per pengunjung (K05). Pola demo_client_key (20261111100000) TANPA
-- x-forwarded-for (penyimpangan D di keputusan Gerbang 1) dan TANPA x-real-ip (temuan fase 2):
-- kedua header itu bisa diisi klien sendiri untuk berganti ember di tiap permintaan. Hanya
-- cf-connecting-ip yang dipakai; tanpa header itu, semua permintaan masuk satu ember bersama
-- 'tanpa-ip'.
--
-- Alamat IPv6 dinormalkan ke awalan /64 sebelum HMAC. Satu pelanggan IPv6 biasanya memegang satu
-- /64 utuh; tanpa normalisasi, tiap alamat di dalamnya jadi ember lapis 1 dan lapis 3 tersendiri,
-- sehingga batas per klien bisa dilewati dengan berganti alamat. Alamat IPv4 dan IPv4-mapped
-- (::ffff:a.b.c.d) tetap per alamat, karena seluruh IPv4-mapped ada di satu /64 yang sama (::/64).
--
-- Nilai yang bukan alamat IP (gagal di-cast ke inet), kosong, atau lebih dari 45 karakter (batas
-- tulisan IPv6 terpanjang, bentuk IPv4-mapped) masuk ember bersama 'tanpa-ip', tidak melempar
-- galat. Dulu nilai seperti itu dipakai apa adanya, sehingga header palsu acak membuat ember baru
-- di tiap permintaan dan melewati lapis 1 dan lapis 3 (K05, RA10). Nilai sah selalu masuk
-- HMAC dalam bentuk kanonik host(), jadi tulisan berbeda untuk alamat yang sama tetap satu ember.
create or replace function public.nir_klien()
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  v_h   jsonb;
  v_ip  text;
  v_net inet;
begin
  begin
    v_h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_h := null;
  end;
  v_ip := nullif(trim(v_h ->> 'cf-connecting-ip'), '');
  if v_ip is null or pg_catalog.length(v_ip) > 45 then
    v_ip := 'tanpa-ip';
  else
    begin
      v_net := v_ip::inet;
      if pg_catalog.family(v_net) = 6 and not (v_net <<= '::ffff:0:0/96'::inet) then
        v_ip := pg_catalog.host(pg_catalog.network(pg_catalog.set_masklen(v_net, 64))) || '/64';
      else
        v_ip := pg_catalog.host(v_net);
      end if;
    exception when others then
      v_ip := 'tanpa-ip';
    end;
  end if;
  return public.nir_hmac('ip:' || v_ip);
end $$;

-- Nilai jsonb hanya bila jenisnya cocok ('string', 'number', 'boolean', ...), selain itu null.
-- Dipakai keluaran publik supaya kunci yang diizinkan tidak bisa membawa objek bersarang (K07).
create or replace function public.nir_jenis(v jsonb, j text)
returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = j then v end
$$;

-- Larik berisi butir teks saja, urutan dijaga; selain larik menjadi '[]'.
create or replace function public.nir_larik_teks(v jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce((select jsonb_agg(e order by o)
                   from jsonb_array_elements(case when jsonb_typeof(v) = 'array' then v else '[]'::jsonb end)
                        with ordinality as x(e, o)
                   where jsonb_typeof(e) = 'string'), '[]'::jsonb)
$$;

-- Objek yang hanya memuat kunci di daftar; selain objek menjadi null.
create or replace function public.nir_pilih_kunci(d jsonb, kunci text[])
returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(d) = 'object'
              then coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(d) e
                             where e.key = any (kunci)), '{}'::jsonb) end
$$;

-- Template yang boleh sampai ke orang tua (K07): daftar putih kunci keluaran templateTampil()
-- di web/src/pages/nir/lib/template.js, tanpa pesan_wa_bawaan (bagian 4.1). aturan dan
-- tindak_lanjut juga disaring per sub-kunci, karena template utuh membawa aturan internal di
-- kedua objek itu. nir_mulai_draf memakai fungsi ini untuk menolak salinan tampil yang memuat
-- kunci lain, jadi isi template_tampil tersimpan selalu sudah sama dengan keluaran ini.
-- Uji statis membandingkan ketiga daftar dengan templateTampil().
create or replace function public.nir_template_publik(t jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(
    public.nir_pilih_kunci(t, array['skema', 'kode', 'versi', 'nama', 'instrumen', 'skala', 'placeholder_wa_wajib'])
    || case when jsonb_typeof(t -> 'tampilan') = 'object'
            then jsonb_build_object('tampilan', (t -> 'tampilan') - 'pesan_wa_bawaan')
            else '{}'::jsonb end
    || case when jsonb_typeof(t -> 'tindak_lanjut') = 'object'
            then jsonb_build_object('tindak_lanjut',
                   public.nir_pilih_kunci(t -> 'tindak_lanjut', array['aktif', 'jumlah_tahap']))
            else '{}'::jsonb end
    || case when jsonb_typeof(t -> 'aturan') = 'object'
            then jsonb_build_object('aturan',
                   public.nir_pilih_kunci(t -> 'aturan', array['ambang_warna_bar_dashboard', 'per_halaman_dashboard',
                                                               'pembulatan', 'top_n', 'maks_perlu_perhatian_pdf']))
            else '{}'::jsonb end,
    '{}'::jsonb)
$$;

-- Daftar kunci data siswa yang boleh sampai ke publik (K07). Daftar yang sama ada di
-- web/src/pages/nir/lib/kontrak.js (KUNCI_DATA_PUBLIK); uji statis memastikan keduanya sama.
-- Tidak ikut: no, badge, perlu_perhatian_pdf, indikator_belum_dinilai, nilai mentah, dan bendera
-- turunan dashboard. Menambah kunci berarti mengubah fungsi ini DAN kontrak.js bersama.
-- Setiap nilai disaring jenisnya (teks, angka, boolean, larik teks), jadi kunci tambahan
-- bersarang di data kiriman CMS tidak ikut terbawa lewat kunci yang diizinkan.
create or replace function public.nir_data_publik(d jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'nama',                    public.nir_jenis(d -> 'nama', 'string'),
    'nilai_akhir_persen',      public.nir_jenis(d -> 'nilai_akhir_persen', 'number'),
    'karakter',                coalesce((
                                 select jsonb_agg(jsonb_build_object(
                                          'kode', public.nir_jenis(k -> 'kode', 'string'),
                                          'persen', public.nir_jenis(k -> 'persen', 'number'),
                                          'jumlah_indikator', public.nir_jenis(k -> 'jumlah_indikator', 'number'),
                                          'jumlah_dinilai', public.nir_jenis(k -> 'jumlah_dinilai', 'number'),
                                          'tercapai', public.nir_jenis(k -> 'tercapai', 'boolean'))
                                        order by o)
                                 from jsonb_array_elements(case when jsonb_typeof(d -> 'karakter') = 'array'
                                                                then d -> 'karakter' else '[]'::jsonb end)
                                      with ordinality as x(k, o)
                                 where jsonb_typeof(k) = 'object'), '[]'::jsonb),
    'indikator',               coalesce((
                                 select jsonb_agg(jsonb_build_object(
                                          'kode', public.nir_jenis(i -> 'kode', 'string'),
                                          'karakter', public.nir_jenis(i -> 'karakter', 'string'),
                                          'persen', public.nir_jenis(i -> 'persen', 'number'),
                                          'kategori', public.nir_jenis(i -> 'kategori', 'string'),
                                          'tercapai', public.nir_jenis(i -> 'tercapai', 'boolean'),
                                          'perlu_perhatian', public.nir_jenis(i -> 'perlu_perhatian', 'boolean'),
                                          'belum_dinilai', public.nir_jenis(i -> 'belum_dinilai', 'boolean'))
                                        order by o)
                                 from jsonb_array_elements(case when jsonb_typeof(d -> 'indikator') = 'array'
                                                                then d -> 'indikator' else '[]'::jsonb end)
                                      with ordinality as x(i, o)
                                 where jsonb_typeof(i) = 'object'), '[]'::jsonb),
    'top_karakter',            public.nir_larik_teks(d -> 'top_karakter'),
    'urutan_karakter',         public.nir_larik_teks(d -> 'urutan_karakter'),
    'karakter_tercapai',       public.nir_jenis(d -> 'karakter_tercapai', 'number'),
    'total_karakter',          public.nir_jenis(d -> 'total_karakter', 'number'),
    'indikator_tercapai',      public.nir_jenis(d -> 'indikator_tercapai', 'number'),
    'total_indikator',         public.nir_jenis(d -> 'total_indikator', 'number'),
    'perlu_perhatian',         public.nir_larik_teks(d -> 'perlu_perhatian'),
    'berita_baik',             public.nir_jenis(d -> 'berita_baik', 'string'),
    'penilaian_belum_lengkap', public.nir_jenis(d -> 'penilaian_belum_lengkap', 'boolean'),
    'tindak_lanjut',           coalesce((
                                 select jsonb_agg(jsonb_build_object(
                                          'indikator', public.nir_jenis(t -> 'indikator', 'string'),
                                          'kategori', public.nir_jenis(t -> 'kategori', 'string'))
                                        order by o)
                                 from jsonb_array_elements(case when jsonb_typeof(d -> 'tindak_lanjut') = 'array'
                                                                then d -> 'tindak_lanjut' else '[]'::jsonb end)
                                      with ordinality as x(t, o)
                                 where jsonb_typeof(t) = 'object'), '[]'::jsonb)
  )
$$;

-- revoke internal: lihat migration (nir_klien, nir_jenis, nir_larik_teks, nir_pilih_kunci,
-- nir_template_publik, nir_data_publik dicabut dari public, anon, authenticated).

-- ── 2. Fungsi publik: rapor web orang tua ─────────────────────────────────────────────────
-- Jawaban gagal hanya dua, keduanya HTTP 200: {ok:false, kode:'tidak_berlaku'} dan
-- {ok:false, kode:'batas_laju'} (K06). Token salah bentuk, tidak ada, sudah diganti, murid
-- nonaktif, modul sekolah mati, dan belum ada periode terbit melewati SATU query yang sama.
-- Log hanya menyimpan HMAC klien dan, untuk pembukaan sah, id murid; token tidak pernah dicatat
-- dalam bentuk apa pun (K32). Dipanggil lewat supabase.rpc (POST), jadi token tidak masuk URL
-- log PostgREST (K08).
--
-- Pembatas laju (K05), tiga lapis:
--   1. Per klien, SESUDAH pencarian dan hanya untuk token yang tidak ditemukan: 20 gagal per
--      15 menit. Dihitung dari nir_laju_klien (satu baris per klien per menit), yang di-upsert pada
--      SETIAP kegagalan, termasuk selama lapis 1 atau 2 menahan; jadi batas tetap berjalan walau
--      log berhenti mencatat kegagalan satu per satu. Token sah selalu dilayani, karena satu IP
--      publik bisa dipakai ratusan orang (CGNAT operator seluler, Wi-Fi sekolah): bila batas ini
--      diperiksa sebelum pencarian, 20 token acak dari satu orang di jaringan itu menahan tautan
--      sah semua orang tua di IP yang sama. Menahan klien sebelum pencarian juga tidak menambah
--      kerahasiaan, karena token 16 byte acak tidak bisa ditebak. Akibat yang diterima: tautan
--      lama (sesudah Ganti Tautan) dari klien yang sedang tertahan dijawab batas_laju, bukan
--      tidak_berlaku.
--   2. Global dan ember bersama 'tanpa-ip', juga SESUDAH pencarian dan hanya untuk token yang
--      tidak ditemukan: 500 gagal global per 10 menit, atau 20 gagal di ember bersama per 15 menit.
--      Token sah tetap dilayani, jadi banjir token acak dari banyak IP (atau dari satu orang bila
--      produksi tidak meneruskan header IP, RA10) tidak mematikan tautan orang tua mana pun.
--      Ember bersama memakai penghitung nir_laju_klien yang sama dengan lapis 1, jadi syarat
--      keduanya satu ekspresi. Selama batas mana pun tercapai, kegagalan berkepala IP tidak
--      dicatat di ringkasan buka_gagal per (klien, menit), supaya banjir tidak menumbuhkan log. Kegagalan ember 'tanpa-ip' tidak pernah dicatat satu
--      per satu; yang ada satu baris ringkasan gagal_tanpa_ip per menit, ditulis juga selama batas
--      aktif, supaya banjir tanpa header IP tetap terlihat. Dengan token 16 byte acak, lapis ini
--      hampir tidak menambah perlindungan terhadap penyapuan; gunanya menahan pertumbuhan log dan
--      memberi tanda di jawaban.
--   3. Per (murid, klien), SESUDAH pencarian: 60 pembukaan sah per 15 menit. Pemegang satu tautan
--      terusan tidak bisa memaksa agregasi dan penulisan log tanpa henti, tetapi pengunjung lain
--      dari IP berbeda tetap dilayani. Hitungan per murid lintas klien hanya menjadi tanda
--      murid_ramai di log (paling banyak satu per murid per 15 menit), tidak menahan siapa pun.
--      Pencatatan buka_ok berhenti di 300 baris per murid per 15 menit lintas klien; rapor tetap
--      dikirim. Akibatnya, selama batas pencatatan ini tercapai, hitungan lapis 3 untuk murid itu
--      tidak bertambah, jadi klien yang belum mencapai 60 tidak tertahan sampai baris lama keluar
--      dari jendela. Yang dijaga di sini ukuran log, bukan biaya agregasi satu siswa.
-- Semua lapis menjawab {ok:false, kode:'batas_laju'} yang sama.
create or replace function public.nir_rapor_publik(p_token text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_klien     text := public.nir_klien();
  v_menit     timestamptz := date_trunc('minute', now());
  v_bersama   boolean;
  v_token     text := case when length(coalesce(p_token, '')) = 22 and p_token ~ '^[A-Za-z0-9_-]{22}$'
                           then p_token end;
  v_murid     uuid;
  v_school    text;
  v_tahan     boolean;
  v_ok_klien  int;
  v_ok_murid  int;
  v_hasil     jsonb;
begin
  -- Masa simpan log 90 hari (D8) dan jendela penghitung 15 menit. Keduanya memakai indeks waktu;
  -- tanpa baris kedaluwarsa, biayanya kecil.
  delete from public.nir_akses_log where waktu < now() - interval '90 days';
  -- Kegagalan buka tautan hanya berguna untuk pembatas laju dan tanda banjir: 14 hari (D8a).
  delete from public.nir_akses_log
  where jenis in ('buka_gagal', 'gagal_tanpa_ip') and waktu < now() - interval '14 days';
  delete from public.nir_laju_klien where jendela <= v_menit - interval '15 minutes';

  -- Ember bersama: semua pengunjung tanpa cf-connecting-ip.
  v_bersama := v_klien = public.nir_hmac('ip:tanpa-ip');

  -- Tidak ada pembatas di depan pencarian: token sah selalu dilayani (lihat lapis 1 di atas).
  select m.id, m.school_id into v_murid, v_school
  from public.nir_murid m
  where m.token = v_token
    and m.aktif
    and exists (select 1 from public.school_modules sm
                where sm.school_id = m.school_id and sm.modul = 'nir' and sm.aktif)
    and exists (select 1 from public.nir_siswa_periode sp
                join public.nir_periode p on p.id = sp.periode_id
                where sp.murid_id = m.id and p.status = 'terbit');

  if v_murid is null then
    -- Lapis 1 dan 2, diputuskan sebelum kegagalan ini dihitung: yang tertahan kegagalan ke-21
    -- dalam 15 menit. Syarat 20 berlaku untuk klien berkepala IP (lapis 1) dan ember bersama.
    v_tahan := ((select coalesce(sum(jumlah), 0) from public.nir_akses_log
                 where jenis = 'buka_gagal' and waktu > v_menit - interval '10 minutes')
                + (select coalesce(sum(jumlah), 0) from public.nir_akses_log
                   where jenis = 'gagal_tanpa_ip' and waktu > v_menit - interval '10 minutes')) >= 500
               or (select coalesce(sum(l.jumlah), 0) from public.nir_laju_klien l
                   where l.klien = v_klien and l.jendela > v_menit - interval '15 minutes') >= 20;

    -- Penghitung lapis 1 selalu bertambah, juga ketika lapis 1 atau 2 sedang menahan.
    insert into public.nir_laju_klien as l (klien, jendela, jumlah) values (v_klien, v_menit, 1)
    on conflict (klien, jendela) do update set jumlah = l.jumlah + 1;

    if v_bersama then
      -- Satu baris ringkasan per menit, ditulis juga selama batas aktif (banjir tetap terlihat).
      insert into public.nir_akses_log as g (jenis, klien, waktu, jumlah)
      values ('gagal_tanpa_ip', v_klien, v_menit, 1)
      on conflict (waktu) where jenis = 'gagal_tanpa_ip'
      do update set jumlah = g.jumlah + 1;
    end if;

    if v_tahan then
      return jsonb_build_object('ok', false, 'kode', 'batas_laju');
    end if;
    if not v_bersama then
      -- Satu baris ringkasan per (klien, menit), jadi satu klien yang menyapu tidak menambah baris.
      insert into public.nir_akses_log as g (jenis, klien, waktu, jumlah)
      values ('buka_gagal', v_klien, v_menit, 1)
      on conflict (klien, waktu) where jenis = 'buka_gagal'
      do update set jumlah = g.jumlah + 1;
    end if;
    return jsonb_build_object('ok', false, 'kode', 'tidak_berlaku');
  end if;

  -- Lapis 3. Ditolak tanpa dicatat, jadi log per (murid, klien) paling banyak 60 baris per 15 menit.
  select count(*) filter (where klien = v_klien), count(*)
    into v_ok_klien, v_ok_murid
  from public.nir_akses_log
  where jenis = 'buka_ok' and murid_id = v_murid and waktu > now() - interval '15 minutes';

  if v_ok_klien >= 60 then
    return jsonb_build_object('ok', false, 'kode', 'batas_laju');
  end if;

  -- Tanda saja: tautan satu murid dibuka ramai dari banyak klien (mis. tersebar di grup besar).
  if v_ok_murid >= 60
     and not exists (select 1 from public.nir_akses_log
                     where jenis = 'murid_ramai' and murid_id = v_murid and waktu > now() - interval '15 minutes') then
    insert into public.nir_akses_log (jenis, klien, school_id, murid_id, jumlah)
    values ('murid_ramai', v_klien, v_school, v_murid, v_ok_murid);
  end if;

  select jsonb_build_object(
    'ok', true,
    'versi', 1,
    'murid', jsonb_build_object('nama', (array_agg(public.nir_jenis(sp.data -> 'nama', 'string')
                                                   order by p.tanggal_acuan desc, p.terbit_pada desc))[1]),
    'periode', jsonb_agg(jsonb_build_object(
      'id', p.id,
      'kode', p.kode,
      'label', p.label,
      'tanggal_acuan', p.tanggal_acuan,
      'tempat', p.tempat,
      'tanggal', p.tanggal,
      'kepala_sekolah', p.kepala_sekolah,
      'sekolah', jsonb_build_object('nama', p.identitas ->> 'sekolah_nama', 'logo_url', p.identitas ->> 'logo_url'),
      'kelas', jsonb_build_object('label', k.label, 'wali_kelas', k.wali_kelas_nama),
      'template', public.nir_template_publik(p.template_tampil),
      'siswa', public.nir_data_publik(sp.data),
      -- Butir bukan objek dilewati (jsonb_to_recordset akan melempar galat pada butir seperti itu,
      -- padahal fungsi publik tidak boleh melempar galat).
      'tindak_lanjut', (
        select coalesce(jsonb_object_agg(x.kunci, x.tahap), '{}'::jsonb)
        from (
          select distinct on (t.indikator, t.kategori)
                 t.indikator || '|' || t.kategori as kunci, t.tahap
          from jsonb_array_elements(case when jsonb_typeof(sp.data -> 'tindak_lanjut') = 'array'
                                         then sp.data -> 'tindak_lanjut' else '[]'::jsonb end) as e(tl)
          join public.nir_tindak_lanjut t
            on t.template_kode = p.template_kode
           and t.indikator = e.tl ->> 'indikator' and t.kategori = e.tl ->> 'kategori'
           and t.status = 'disetujui'
           and (t.school_id = p.school_id or t.school_id is null)
          where jsonb_typeof(e.tl) = 'object'
          order by t.indikator, t.kategori, (t.school_id is null)
        ) x)
    ) order by p.tanggal_acuan desc, p.terbit_pada desc)
  ) into v_hasil
  from public.nir_siswa_periode sp
  join public.nir_periode p on p.id = sp.periode_id and p.status = 'terbit'
  join public.nir_kelas   k on k.id = sp.kelas_id
  where sp.murid_id = v_murid;

  -- Batas pencatatan per murid lintas klien: paling banyak 300 baris buka_ok per murid per
  -- 15 menit. Hanya pencatatan yang ditahan; rapor tetap dikirim. Tanpa batas ini satu tautan sah
  -- yang dibuka berulang dengan header IP berganti (60 baris per ember) menumbuhkan log tanpa ujung.
  if v_ok_murid < 300 then
    insert into public.nir_akses_log (jenis, klien, school_id, murid_id) values ('buka_ok', v_klien, v_school, v_murid);
  end if;
  return v_hasil;
end $$;

revoke all on function public.nir_rapor_publik(text) from public;
grant execute on function public.nir_rapor_publik(text) to anon, authenticated;
```

Isi blok di atas disalin apa adanya dari `supabase/migrations/20261216120000_nir_fungsi.sql` (bagian 1 dan 2, disalin ulang 17 Desember 2026 setelah temuan fase 3: nilai `cf-connecting-ip` yang bukan IP sah masuk ember `tanpa-ip`, batas pencatatan `buka_ok`, dan lapis 1 yang pindah ke sesudah pencarian karena temuan CGNAT; disalin ulang lagi setelah D8a: ringkasan `buka_gagal` per (klien, menit) dan masa simpan kegagalan 14 hari). Satu-satunya beda: baris `revoke` fungsi internal di sini diringkas jadi komentar. Bila keduanya berbeda, migration yang berlaku; perubahan berikutnya wajib disalin ulang ke sini.

Sifat yang wajib dijaga:

- Jawaban gagal hanya dua: `{ok:false, kode:'tidak_berlaku'}` dan `{ok:false, kode:'batas_laju'}`, keduanya HTTP 200. Halaman menampilkan satu teks yang sama untuk `tidak_berlaku` (K06). Ketiga lapis pembatas laju menjawab `batas_laju` yang sama.
- Token salah bentuk, tidak ada, sudah diganti, murid nonaktif, modul sekolah mati, dan belum ada periode terbit melewati SATU query pencarian. Token lama tidak disimpan di mana pun setelah diganti; ia jatuh ke cabang "tidak ada" yang sama.
- Kunci klien: HMAC dari `cf-connecting-ip`, lalu ember bersama `tanpa-ip`. `x-forwarded-for` dan `x-real-ip` tidak dibaca (K05), karena keduanya bisa diisi klien sendiri untuk berganti ember tiap permintaan. Hanya alamat IP sah yang membentuk ember sendiri, dalam bentuk kanonik `host()` (IPv6 dipotong ke awalan /64, IPv4 dan IPv4-mapped per alamat). Nilai kosong, lebih dari 45 karakter, atau gagal di-cast ke `inet` masuk ember `tanpa-ip`, jadi header palsu berisi teks acak tidak bisa membuat ember baru di tiap permintaan untuk melewati lapis 1 dan 3.
- Pembatas laju tiga lapis (K05), angkanya konstanta di fungsi, bukan parameter:
  1. **Per klien, sesudah pencarian dan hanya untuk token yang tidak ditemukan**: 20 gagal per 15 menit, dihitung dari `nir_laju_klien` (2.11a). Tidak ada pembatas apa pun di depan pencarian, jadi token sah selalu dilayani, juga dari klien yang sedang tertahan. Alasannya CGNAT: satu IP publik bisa dipakai ratusan orang (operator seluler, Wi-Fi sekolah), dan bila lapis ini diperiksa sebelum pencarian, 20 token acak dari satu orang di jaringan itu menahan tautan sah semua orang tua di IP yang sama selama 15 menit. Menahan klien sebelum pencarian juga tidak menambah kerahasiaan, karena token 16 byte acak tidak bisa ditebak. Keputusan tahan diambil di `v_tahan` sebelum kegagalan ini dihitung (yang tertahan kegagalan ke-21), lalu penghitung di-upsert pada SETIAP kegagalan, termasuk selama lapis 1 atau 2 menahan. Syarat 20 per klien satu ekspresi untuk klien berkepala IP dan ember bersama `tanpa-ip`. Akibat yang diterima: token lama (sesudah Ganti Tautan) dari klien yang sedang tertahan dijawab `batas_laju`, bukan `tidak_berlaku`. Jangan mengembalikan pemeriksaan ini ke depan pencarian; uji mutasi di `migration.test.js` menolaknya.
  2. **Global dan ember bersama, sesudah pencarian dan hanya untuk token yang tidak ditemukan**: 500 gagal global per 10 menit (`buka_gagal` ditambah `jumlah` dari baris `gagal_tanpa_ip`), atau 20 gagal di ember bersama per 15 menit (dari `nir_laju_klien`). Token sah tetap dilayani selama batas ini aktif, jadi banjir token acak tidak mematikan tautan orang tua mana pun. Kegagalan berkepala IP dicatat sebagai satu baris ringkasan `buka_gagal` per (klien, menit) dengan kolom `jumlah`, jadi satu klien yang menyapu tidak menambah baris; selama batas mana pun (lapis 1 atau 2) tercapai, ringkasan itu tidak ditambah supaya log tidak tumbuh. Kegagalan ember `tanpa-ip` tidak pernah dicatat satu per satu; yang ada satu baris `gagal_tanpa_ip` per menit, ditulis juga selama batas aktif.
  3. **Per (murid, klien), sesudah pencarian**: 60 pembukaan sah per 15 menit; ditolak tanpa dicatat. Pemegang satu tautan terusan tidak bisa memaksa agregasi dan penulisan log tanpa henti, tetapi pengunjung lain dari IP berbeda tetap dilayani. Hitungan per murid lintas klien yang mencapai 60 hanya menjadi tanda `murid_ramai` di log (paling banyak satu per murid per 15 menit), tidak menahan siapa pun.
- **Batas pencatatan `buka_ok`**: paling banyak 300 baris `buka_ok` per murid per 15 menit lintas klien. Di atas itu rapor tetap dikirim tanpa baris baru, jadi satu tautan sah yang dibuka berulang dengan alamat IP berganti (60 baris per ember) tidak menumbuhkan log tanpa ujung. Konsekuensi yang diterima: selama batas ini tercapai, hitungan lapis 3 murid itu tidak bertambah, sehingga klien yang belum mencapai 60 tidak tertahan sampai baris lama keluar dari jendela. Yang dijaga ukuran log, bukan biaya agregasi satu siswa; tanda `murid_ramai` sudah tertulis sebelum batas ini tercapai.
- Pembukaan sah tidak dihitung di lapis 1 dan 2, jadi pembagian rapor serentak oleh ratusan orang tua tidak memicu batas.
- Tabel penghitung: `nir_laju_klien` (lapis 1 dan ember bersama) dan `nir_akses_log` (`buka_gagal`, `gagal_tanpa_ip`, `buka_ok`, `murid_ramai`). Baris `nir_laju_klien` yang keluar dari jendela 15 menit, baris `buka_gagal` dan `gagal_tanpa_ip` yang lebih tua dari 14 hari (D8a), dan baris log lain yang lebih tua dari 90 hari (D8) dibuang di awal setiap panggilan.
- Keluaran dibangun dari daftar putih, tidak pernah dari jsonb utuh (K07): `nir_data_publik` untuk data siswa (kunci sama dengan `KUNCI_DATA_PUBLIK` di `lib/kontrak.js`, setiap nilai disaring jenisnya lewat `nir_jenis`/`nir_larik_teks`), dan `nir_template_publik` untuk template: kunci akar `skema`, `kode`, `versi`, `nama`, `instrumen`, `skala`, `placeholder_wa_wajib`; `tampilan` tanpa `pesan_wa_bawaan`; `tindak_lanjut` hanya `aktif` dan `jumlah_tahap`; `aturan` hanya `ambang_warna_bar_dashboard`, `per_halaman_dashboard`, `pembulatan`, `top_n`, `maks_perlu_perhatian_pdf`. `nir_mulai_draf` menolak salinan tampil yang memuat kunci lain, jadi `template_tampil` tersimpan selalu sama dengan keluaran ini. Uji statis membandingkan ketiga daftar dengan `templateTampil()`. Menambah kunci berarti mengubah fungsi, `kontrak.js`/`template.js`, dan uji dalam satu perubahan.
- `tindak_lanjut` dibaca lewat `jsonb_array_elements(...) as e(tl)` dengan saringan `jsonb_typeof(e.tl) = 'object'`, bukan `jsonb_to_recordset`, karena yang terakhir melempar galat pada butir bukan objek dan fungsi publik tidak boleh melempar galat. Hanya master `disetujui`; baris khusus sekolah didahulukan dari baris umum.
- Log tidak menyimpan token dalam bentuk apa pun; pembukaan sah menyimpan HMAC klien dan id murid (K32).
- Dipanggil lewat `supabase.rpc('nir_rapor_publik', { p_token })` (POST), jadi token tidak masuk URL log PostgREST (K08).
- Pemeriksaan header IP di produksi (RA10, langkah V4 di `docs/nir/runbook-pemasangan.md`): `nir_klien` dicabut dari semua peran API, jadi tidak bisa dipanggil lewat `select public.nir_klien()` dari luar. Caranya: buka `/r/AAAAAAAAAAAAAAAAAAAAAA` (22 huruf A, token yang bentuknya sah menurut `POLA_TOKEN` tetapi tidak ada) dari dua jaringan berbeda (mis. Wi-Fi kantor dan data seluler), lalu di SQL Editor jalankan `select klien, waktu, jumlah from public.nir_akses_log where jenis = 'buka_gagal' order by waktu desc limit 5;`. Dua nilai `klien` berbeda berarti `cf-connecting-ip` sampai ke PostgREST. Bila tidak ada baris `buka_gagal` baru tetapi ada baris `gagal_tanpa_ip` di menit itu, header tidak sampai dan semua pengunjung berbagi ember `tanpa-ip`. Token yang bentuknya salah (bukan 22 karakter base64url) TIDAK bisa dipakai untuk pemeriksaan ini: `tokenDariPath` dan `useRaporPublik` menolaknya di browser tanpa memanggil RPC, jadi `nir_akses_log` tidak mendapat baris apa pun dan hasilnya terbaca seolah header tidak sampai.

### 4.2 `nir_ganti_token`

```sql
create or replace function public.nir_ganti_token(p_murid uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_school text;
  v_boleh  boolean;
  v_token  text;
begin
  if v_uid is null then raise exception 'nir:tidak_berizin'; end if;

  select m.school_id into v_school from public.nir_murid m where m.id = p_murid for update;

  -- Wali kelas dari kelas murid itu pada periode terbit TERBARU yang memuat murid itu (C14).
  -- Satu aturan dengan RLS baca token: helper yang sama (3.1).
  v_boleh := v_school is not null and (
    public.nir_boleh_kelola()
    or p_murid in (select public.nir_murid_saya()));

  if not v_boleh then raise exception 'nir:tidak_berizin'; end if;   -- sama untuk murid tak ada

  update public.nir_murid set token = public.nir_token_baru(), token_dibuat_pada = now()
  where id = p_murid returning token into v_token;

  insert into public.nir_akses_log (jenis, school_id, murid_id, pelaku) values ('ganti_token', v_school, p_murid, v_uid);
  return jsonb_build_object('ok', true, 'token', v_token);
end $$;
revoke all on function public.nir_ganti_token(uuid) from public, anon;
grant execute on function public.nir_ganti_token(uuid) to authenticated;
```

Parameter hanya id murid; klien tidak pernah mengirim nilai token (K03, K19). Murid nonaktif tetap boleh diganti tokennya (tidak berdampak karena nonaktif).

### 4.3 `nir_saya` (dipakai `auth.js`)

```sql
create or replace function public.nir_saya()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('walas', exists (select 1 from public.nir_kelas_saya()),
                            'jumlah_kelas', (select count(*) from public.nir_kelas_saya()))
$$;
grant execute on function public.nir_saya() to authenticated;
```

### 4.4 Fungsi admin

Setiap fungsi diawali `if not public.nir_boleh_kelola() then raise exception 'nir:bukan_admin'; end if;`.

**`nir_mulai_draf(p_school text, p_kode text, p_tanggal_acuan date, p_template_kode text, p_template_versi int, p_template_tampil jsonb, p_periode jsonb) returns jsonb`**
- `p_periode` = `Kelengkapan.periode` (C5): `{label, tempat, tanggal, kepala_sekolah}`. Keempatnya wajib teks tak kosong setelah trim (label 1..60, tempat 1..60, tanggal 1..40, kepala_sekolah 1..80); selain itu `nir:kelengkapan_tidak_sah` dengan nama kunci di `detail`. Kunci lain diabaikan.
- Syarat: `nir_sekolah` ada; template `(kode, versi)` berstatus `aktif`.
- Bila periode `(school_id, kode)` belum ada: insert berstatus draf. Bila ada dan `draf`: perbarui label, tanggal acuan, kelengkapan, template, `template_tampil`. Bila `terbit`: `nir:periode_sudah_terbit`.
- `identitas` diisi di dalam fungsi: `sekolah_nama` dari `nir_sekolah.identitas ->> 'nama_tampil'` (cadangan `schools.nama`), `logo_url` dari `schools.logo_url` HANYA bila cocok pola K26 (bagian 9.5), selain itu `null`:
  `^https://[a-z0-9]{20}\.supabase\.co/storage/v1/object/public/school-logos/[A-Za-z0-9._/-]{1,200}$`. `nir-database` boleh mengunci ref proyek persis sebagai konstanta di fungsi.
- Mengisi `muat_id = gen_random_uuid()` (upaya lama otomatis kedaluwarsa), `draf_lengkap = false`. Mengembalikan `{periode_id, muat_id}`.
- Nilai bawaan sekolah tidak diubah fungsi ini. Tombol "Simpan sebagai bawaan sekolah" di CMS menulis `nir_sekolah.kelengkapan_bawaan` lewat RLS secara terpisah.

**`nir_simpan_draf_batch(p_muat_id uuid, p_jenis text, p_baris jsonb) returns jsonb`** (C1)

Satu-satunya jalur tulis baris draf. Dipanggil berulang per jenis, paling banyak 500 baris per panggilan. Kunci konteks (`periode_id`, `school_id`, `muat_id`) selalu diambil dari periode milik `p_muat_id`, tidak pernah dari baris.

```sql
create or replace function public.nir_simpan_draf_batch(p_muat_id uuid, p_jenis text, p_baris jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_per    public.nir_periode%rowtype;
  v_jumlah int := 0;
begin
  if not public.nir_boleh_kelola() then raise exception 'nir:bukan_admin'; end if;
  if p_jenis not in ('periode_admin', 'kelas', 'murid_baru', 'murid_ubah_nama', 'alias', 'siswa_periode') then
    raise exception 'nir:jenis_tidak_sah';
  end if;
  if jsonb_typeof(p_baris) is distinct from 'array' or jsonb_array_length(p_baris) not between 1 and 500 then
    raise exception 'nir:batch_tidak_sah';
  end if;

  -- Periode dikunci selama batch berjalan; nir_mulai_draf baru mengganti muat_id, jadi upaya lama
  -- jatuh ke cabang ini dan berhenti.
  select * into v_per from public.nir_periode where muat_id = p_muat_id for update;
  if not found then raise exception 'nir:muat_kedaluwarsa'; end if;
  if v_per.status <> 'draf' then raise exception 'nir:periode_sudah_terbit'; end if;

  -- Baris yang membawa kunci konteks berbeda ditolak (bukan ditimpa diam-diam).
  if exists (select 1 from jsonb_array_elements(p_baris) b
             where (b ? 'periode_id' and b ->> 'periode_id' <> v_per.id::text)
                or (b ? 'school_id'  and b ->> 'school_id'  <> v_per.school_id)
                or (b ? 'muat_id'    and b ->> 'muat_id'    <> p_muat_id::text)) then
    raise exception 'nir:kunci_berubah' using detail = 'konteks';
  end if;

  if p_jenis = 'kelas' then
    -- Kunci kelas: id DAN (periode_id, kelas_kunci) wajib menunjuk baris yang sama.
    -- siapkanTulis memakai ulang id lama lewat opsi kelas_lama (9.1).
    if exists (
      select 1
      from jsonb_to_recordset(p_baris) as r(id uuid, kelas_kunci text)
      join public.nir_kelas k on k.id = r.id or (k.periode_id = v_per.id and k.kelas_kunci = r.kelas_kunci)
      where k.id <> r.id or k.periode_id <> v_per.id or k.kelas_kunci <> r.kelas_kunci) then
      raise exception 'nir:kunci_berubah' using detail = 'kelas';
    end if;
    insert into public.nir_kelas (id, periode_id, school_id, kelas_kunci, jenjang, label, urutan,
                                  wali_kelas_nama, walas_kunci, ringkasan, muat_id)
    select r.id, v_per.id, v_per.school_id, r.kelas_kunci, r.jenjang, r.label, r.urutan,
           r.wali_kelas_nama, r.walas_kunci, r.ringkasan, p_muat_id
    from jsonb_to_recordset(p_baris) as r(id uuid, kelas_kunci text, jenjang text, label text, urutan int,
                                         wali_kelas_nama text, walas_kunci text, ringkasan jsonb)
    on conflict (periode_id, kelas_kunci) do update
      set jenjang = excluded.jenjang, label = excluded.label, urutan = excluded.urutan,
          wali_kelas_nama = excluded.wali_kelas_nama, walas_kunci = excluded.walas_kunci,
          ringkasan = excluded.ringkasan, muat_id = excluded.muat_id;
    get diagnostics v_jumlah = row_count;

  elsif p_jenis = 'siswa_periode' then
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(murid_id uuid)
               where not exists (select 1 from public.nir_murid m
                                 where m.id = r.murid_id and m.school_id = v_per.school_id)) then
      raise exception 'nir:murid_tidak_ada';
    end if;
    -- Kelas wajib sudah ditulis di upaya yang SAMA (urutan langkah 3 sebelum 6).
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(kelas_id uuid)
               where not exists (select 1 from public.nir_kelas k
                                 where k.id = r.kelas_id and k.periode_id = v_per.id and k.muat_id = p_muat_id)) then
      raise exception 'nir:kelas_belum_ditulis';
    end if;
    -- kunci_sumber ganda di upaya yang sama = galat; sisa upaya lama dengan kunci_sumber sama dibuang dulu
    -- (ejaan yang dipetakan ulang ke murid lain), karena nir_tutup_draf akan membuangnya juga.
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(murid_id uuid, kunci_sumber text)
               join public.nir_siswa_periode s on s.periode_id = v_per.id and s.kunci_sumber = r.kunci_sumber
               where s.murid_id <> r.murid_id and s.muat_id = p_muat_id) then
      raise exception 'nir:kunci_ganda';
    end if;
    delete from public.nir_siswa_periode s
    using jsonb_to_recordset(p_baris) as r(murid_id uuid, kunci_sumber text)
    where s.periode_id = v_per.id and s.kunci_sumber = r.kunci_sumber
      and s.murid_id <> r.murid_id and s.muat_id <> p_muat_id;

    insert into public.nir_siswa_periode (periode_id, murid_id, kelas_id, school_id, kunci_sumber, no, data,
                                          pdf_ditahan, alasan_tahan, muat_id)
    select v_per.id, r.murid_id, r.kelas_id, v_per.school_id, r.kunci_sumber, r.no,
           r.data - 'murid_id' - 'kunci_sumber' - 'pdf_ditahan' - 'alasan_tahan',
           coalesce(r.pdf_ditahan, false), r.alasan_tahan, p_muat_id
    from jsonb_to_recordset(p_baris) as r(murid_id uuid, kelas_id uuid, kunci_sumber text, no int, data jsonb,
                                         pdf_ditahan boolean, alasan_tahan text)
    on conflict (periode_id, murid_id) do update
      set kelas_id = excluded.kelas_id, kunci_sumber = excluded.kunci_sumber, no = excluded.no,
          data = excluded.data, pdf_ditahan = excluded.pdf_ditahan, alasan_tahan = excluded.alasan_tahan,
          muat_id = excluded.muat_id;
    get diagnostics v_jumlah = row_count;

  elsif p_jenis = 'murid_baru' then
    -- Baris {id, kunci_nama, nama}. id yang sudah ada dengan sekolah atau kunci_nama berbeda = kunci berubah.
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(id uuid, kunci_nama text)
               join public.nir_murid m on m.id = r.id
               where m.school_id <> v_per.school_id or m.kunci_nama <> r.kunci_nama) then
      raise exception 'nir:kunci_berubah' using detail = 'murid';
    end if;
    insert into public.nir_murid (id, school_id, kunci_nama, nama, muat_id)   -- token dari trigger
    select r.id, v_per.school_id, r.kunci_nama, r.nama, p_muat_id
    from jsonb_to_recordset(p_baris) as r(id uuid, kunci_nama text, nama text)
    on conflict (id) do nothing;
    get diagnostics v_jumlah = row_count;

  elsif p_jenis = 'murid_ubah_nama' then
    -- Baris {id, nama}. Hanya nama tampil; kunci_nama tidak pernah diubah (ejaan baru = alias).
    update public.nir_murid m set nama = r.nama
    from jsonb_to_recordset(p_baris) as r(id uuid, nama text)
    where m.id = r.id and m.school_id = v_per.school_id;
    get diagnostics v_jumlah = row_count;
    if v_jumlah <> jsonb_array_length(p_baris) then raise exception 'nir:murid_tidak_ada'; end if;

  elsif p_jenis = 'alias' then
    -- Baris {murid_id, kunci_nama, cara}.
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(murid_id uuid)
               where not exists (select 1 from public.nir_murid m
                                 where m.id = r.murid_id and m.school_id = v_per.school_id)) then
      raise exception 'nir:murid_tidak_ada';
    end if;
    insert into public.nir_murid_alias (murid_id, school_id, kunci_nama, cara, periode_id, dibuat_oleh)
    select r.murid_id, v_per.school_id, r.kunci_nama, r.cara, v_per.id, auth.uid()
    from jsonb_to_recordset(p_baris) as r(murid_id uuid, kunci_nama text, cara text)
    on conflict (school_id, kunci_nama, murid_id) do nothing;
    get diagnostics v_jumlah = row_count;

  else -- 'periode_admin': tepat satu baris
    if jsonb_array_length(p_baris) <> 1 then raise exception 'nir:batch_tidak_sah'; end if;
    insert into public.nir_periode_admin (periode_id, template, sumber, sidik_formula_hasil, validasi,
                                          ringkasan, identitas_keputusan, kelengkapan)
    select v_per.id, r.template, r.sumber, r.sidik_formula_hasil, r.validasi, r.ringkasan,
           coalesce(r.identitas_keputusan, '[]'::jsonb), r.kelengkapan
    from jsonb_to_recordset(p_baris) as r(template jsonb, sumber jsonb, sidik_formula_hasil jsonb, validasi jsonb,
                                         ringkasan jsonb, identitas_keputusan jsonb, kelengkapan jsonb)
    on conflict (periode_id) do update
      set template = excluded.template, sumber = excluded.sumber,
          sidik_formula_hasil = excluded.sidik_formula_hasil, validasi = excluded.validasi,
          ringkasan = excluded.ringkasan, identitas_keputusan = excluded.identitas_keputusan,
          kelengkapan = excluded.kelengkapan;
    v_jumlah := 1;
  end if;

  return jsonb_build_object('ok', true, 'jenis', p_jenis, 'jumlah', v_jumlah);
end $$;
revoke all on function public.nir_simpan_draf_batch(uuid, text, jsonb) from public, anon;
grant execute on function public.nir_simpan_draf_batch(uuid, text, jsonb) to authenticated;
```

Sifat:

- **Idempoten per `muat_id`**: mengirim batch yang sama dua kali dengan `muat_id` yang sama menghasilkan keadaan yang sama (upsert atas kunci alami, `do nothing` untuk murid dan alias). Jaringan putus setelah server selesai tetapi sebelum respons sampai cukup diulang.
- **Kunci tidak pernah berubah lewat batch**: `id` kelas, `id`/`school_id`/`kunci_nama` murid, dan kunci konteks tidak pernah di-`update`; kiriman yang bertentangan ditolak `nir:kunci_berubah`. `kunci_sumber` siswa bukan kunci baris (kunci barisnya `(periode_id, murid_id)`), jadi boleh berganti antarupaya.
- Murid nonaktif yang muncul lagi di sumber tetap ditulis (tidak menghidupkan tautan; status aktif hanya lewat `nir_atur_murid_aktif`). `cocokkanIdentitas` memberi peringatan `murid_nonaktif_muncul:<murid_id>`.
- Trigger `nir_jaga_terbit` tetap berlaku sebagai lapis kedua.
- Galat `nir:*` membatalkan seluruh batch (satu transaksi per panggilan); batch sebelumnya yang sukses tetap tersimpan dan aman karena `nir_tutup_draf` yang menentukan isi akhir.

**`nir_tutup_draf(p_periode, p_muat, p_jumlah_kelas, p_jumlah_siswa) returns jsonb`**
- `select ... for update` periode; harus `draf` dan `muat_id = p_muat` (selain itu `nir:muat_kedaluwarsa`, artinya ada unggahan yang lebih baru).
- Hitung `nir_kelas` dan `nir_siswa_periode` dengan `muat_id = p_muat`; harus sama dengan parameter (selain itu `nir:jumlah_tidak_cocok` beserta angkanya).
- Baris `nir_periode_admin` untuk periode itu wajib ada.
- Hapus `nir_siswa_periode` lalu `nir_kelas` milik periode itu dengan `muat_id <> p_muat`.
- Hapus murid yatim sekolah itu dari upaya yang sudah diganti (C3):
  `delete from public.nir_murid m where m.school_id = v_school and not exists (select 1 from public.nir_siswa_periode sp where sp.murid_id = m.id) and (m.muat_id is null or m.muat_id not in (select p.muat_id from public.nir_periode p where p.muat_id is not null));`
  Murid dari upaya yang masih berjalan di periode lain sekolah yang sama tidak tersentuh karena `muat_id`-nya masih `muat_id` periode itu. Alias ikut terhapus (cascade).
- Set `draf_lengkap = true`, `jumlah_kelas`, `jumlah_siswa`. Kembalikan `{ok, jumlah_kelas, jumlah_siswa, murid_yatim_dihapus}`.

**`nir_penghalang_terbit(p_periode uuid) returns jsonb`** (internal, dipakai dua fungsi di bawah). Daftar `{kode, rincian}`:

| Kode | Syarat |
|---|---|
| `draf_belum_lengkap` | `draf_lengkap = false` |
| `modul_nonaktif` | sekolah tidak punya `school_modules` `nir` aktif |
| `template_tidak_aktif` | template periode bukan `aktif` |
| `sidik_berubah` | ada nilai `berubah` di `nir_periode_admin.sidik_formula_hasil` |
| `tindak_lanjut_belum_disetujui` | template `tindak_lanjut.aktif` dan `wajib_disetujui`, dan ada pasangan `(indikator, kategori)` di `data.tindak_lanjut` siswa periode itu tanpa baris `disetujui` (rincian: daftar kunci) |
| `tindak_lanjut_tahap_salah` | baris `disetujui` yang dipakai punya jumlah tahap berbeda dari `template.tindak_lanjut.jumlah_tahap` |
| `kelas_tanpa_akun` | `walas_kunci` kelas tidak ada di `nir_sekolah.wali_kelas`, atau `profile_id`-nya tidak lagi `WaliKelas` di sekolah itu (rincian: label kelas) |

Antrian identitas tidak perlu diperiksa di sini: `nir_siswa_periode.murid_id` wajib terisi (FK), jadi draf tidak bisa lengkap sebelum antrian selesai.

**`nir_periksa_terbit(p_periode) returns jsonb`**: `{boleh, penghalang: [...], walas: [{kelas_id, label, wali_kelas_nama, walas_kunci, profile_id, username, perlu_akun}]}`. `username` diisi dari peta bila sudah ada, kosong bila belum (usulan username dibuat CMS, bagian 7.3).

**`nir_ikat_walas(p_school text, p_walas jsonb) returns jsonb`**
- `p_walas`: `[{walas_kunci, nama, username, profile_id}]`, paling banyak 200 butir.
- Setiap `profile_id` wajib ada di `profiles` dengan `peran = 'WaliKelas'`, `school_id = p_school`, dan `username` sama. Selain itu `nir:akun_tidak_sah` dengan username di rincian.
- Menggabungkan ke `nir_sekolah.wali_kelas` (kunci `walas_kunci`). Kembalikan jumlah yang tersimpan.

**`nir_terbitkan(p_periode uuid) returns jsonb`**
1. Kunci periode (`for update`). Bila sudah `terbit`: kembalikan `{ok:true, sudah_terbit:true}` tanpa mengubah apa pun (idempoten).
2. `nir_penghalang_terbit`; bila tidak kosong, `raise exception 'nir:terhalang'` dengan rincian jsonb di `detail`.
3. `perform set_config('nir.sedang_terbit', '1', true);`
4. `update nir_kelas set walas_profile_id = (wali_kelas -> walas_kunci ->> 'profile_id')::uuid` untuk semua kelas periode itu.
5. Pastikan token: `update nir_murid set token = nir_token_baru() where id in (murid periode itu) and (token is null or token !~ '^[A-Za-z0-9_-]{22}$')` (seharusnya nol baris; dihitung dan dikembalikan sebagai `token_diperbaiki`).
6. `update nir_periode set status = 'terbit', terbit_pada = now(), terbit_oleh = auth.uid()`.
7. Log `terbit` (periode_id, school_id, pelaku). Kembalikan `{ok, jumlah_kelas, jumlah_siswa, token_diperbaiki}`.

**`nir_tarik_terbit(p_periode uuid)`**: `terbit -> draf` (draf_lengkap tetap true), `terbit_pada` dikosongkan, log `tarik_terbit`. Dipakai untuk koreksi data: tarik, unggah ulang, terbitkan lagi. Selama ditarik, periode itu hilang dari rapor web dan dashboard; token tidak berubah.

**`nir_atur_murid_aktif(p_murid, p_aktif, p_alasan)`**: mengisi `aktif`, `nonaktif_alasan`, `nonaktif_pada`; log `murid_aktif`/`murid_nonaktif`.

**`nir_setujui_tindak_lanjut(p_ids uuid[])`**: hanya baris `menunggu_persetujuan`, paling banyak 500. Untuk tiap baris: baris `disetujui` lain dengan kunci sama diubah ke `diganti` (`diganti_pada = now()`), lalu baris ini `disetujui` (`ditinjau_oleh`, `ditinjau_pada`). Urutan dalam satu transaksi menjaga indeks unik parsial.

Pemanggil fungsi ini dua: tombol Setujui di layar Tindak Lanjut CMS, dan unggah Excel database tindak lanjut sekolah. Unggahan Excel (template dengan `sumber.tindak_lanjut.jalur = 'xlsx'`) menulis kunci yang baru atau teksnya berubah lewat insert biasa, lalu langsung memanggil fungsi ini untuk id yang baru tertulis (`tulisMaster` di `LayarTindakLanjut.jsx`, keputusan pemilik produk A4a 2026-12-17). Peninjau dan waktunya tetap tercatat. Baris yang diketik atau disunting di CMS tetap `menunggu_persetujuan`. Bila insert berhasil tetapi persetujuan gagal (mis. jaringan putus), baris itu tertinggal menunggu dan bisa disetujui manual.

**`nir_tolak_tindak_lanjut(p_ids uuid[], p_catatan text)`**: `menunggu_persetujuan -> ditolak` dengan catatan.

Trigger `nir_tl_jaga` (before insert or update or delete pada `nir_tindak_lanjut`, fungsi trigger SECURITY DEFINER `search_path = ''`): pada insert dan update, `public.nir_tahap_sah(new.tahap)` wajib benar (`nir:tahap_tidak_sah`, keputusan C16 di 2.9); `tahap` hanya boleh berubah saat `menunggu_persetujuan`; hapus hanya `menunggu_persetujuan` atau `ditolak`. Perubahan status di luar fungsi di atas tertahan oleh grant (kolom `status` tidak di-grant).

---

## 5. Token dan tautan

| Aspek | Ketentuan |
|---|---|
| Sumber acak | `extensions.gen_random_bytes(16)` di Postgres (K01) |
| Bentuk | base64url tanpa padding, 22 karakter, `^[A-Za-z0-9_-]{22}$`, unik (indeks unik kolom) |
| Pembuat | trigger `nir_murid_isi_token` saat insert; `nir_ganti_token` saat diganti. Klien tidak pernah mengirim token. |
| Masa berlaku | tetap per murid lintas periode sampai diganti, murid dinonaktifkan, atau modul `nir` sekolah dimatikan (K04) |
| URL | `https://fammi.id/r/<token>`, tanpa parameter lain (K02). QR berisi URL yang sama persis. |
| Pembentuk URL | satu fungsi `tautanRapor(token)` di `web/src/pages/nir/bersama/tautan.js`, dengan konstanta asal `https://fammi.id` (bukan `window.location.origin`, supaya PDF yang dibuat di dev atau di domain Vercel tetap menunjuk fammi.id). Fungsi menolak token yang tidak cocok pola. |
| Id bundle | kolom `id` di `laporan_karakter.json` (`sha1(...)[:10]`) tidak diimpor ke tabel mana pun (K03). `nir-mesin` tidak membaca berkas itu kecuali di uji angka kunci, dan uji itu tidak membandingkan `id`. |
| Baca token oleh wali kelas | Hanya untuk murid yang periode terbit terbarunya menempatkannya di kelas akun itu (C14, `nir_murid_saya`). Baris nilai periode lama tetap terbaca wali kelas lama, tanpa token. |
| Ganti tautan | Admin Fammi atau wali kelas dari kelas murid itu pada periode terbit terbaru (aturan yang sama dengan baca token). Token lama langsung tidak berlaku. PDF dan QR lama ikut tidak berlaku; wali kelas perlu membagikan ulang. |

---

## 6. Edge Function `nir-superhuman`

### 6.1 Berkas dan pemasangan

- Satu berkas `supabase/functions/nir-superhuman/index.ts`, tanpa impor `../_shared/` (dideploy lewat Dashboard "Via Editor"). Fungsi CORS (`PROD_ORIGINS` dan `buildCorsHeaders`) disalin inline dari `create-user` apa adanya: membaca secret `ALLOWED_ORIGIN` yang sama (boleh beberapa origin dipisah koma, cadangan domain Vercel) dan mengizinkan `http://localhost:<port>`. K23 sudah disesuaikan (penyimpangan D): daftar origin wajib sama dengan `create-user`, bukan impor `_shared/cors.ts`. `nir-integrasi-superhuman` menambah uji statis yang membandingkan kedua blok itu, supaya perubahan di satu tempat ketahuan.
- Secret: `SUPERHUMAN_API_TOKEN` (wajib, lingkup baca saja). Env bawaan: `SUPABASE_URL`, `SUPABASE_ANON_KEY`. **Tidak memakai `SUPABASE_SERVICE_ROLE_KEY`.**
- `verify_jwt` aktif (bawaan Dashboard). Tidak perlu entri di `supabase/config.toml`; bila ditambah, nilainya `verify_jwt = true`.
- Host API ditulis sebagai konstanta di berkas (`const API_DASAR = "https://..."`). Klien tidak pernah mengirim URL, host, atau path (K24).

### 6.2 Urutan di handler

1. `OPTIONS` -> 200 dengan header CORS.
2. Selain `POST` -> 405 `{ok:false, kode:'masukan_salah'}`.
3. Badan dibaca sebagai teks dengan batas 64 KB (cek `content-length` lalu panjang teks); lebih -> 413 `terlalu_besar`.
4. `Authorization` wajib; `createClient(SUPABASE_URL, ANON_KEY, {global:{headers:{Authorization}}})`, `auth.getUser()`, lalu `from('profiles').select('peran').eq('id', user.id).single()`. Bukan `AdminFammi` -> 403 `{ok:false, kode:'bukan_admin'}`. Peran tidak dibaca dari `user_metadata` (K23).
5. Secret token kosong -> 503 `belum_dikonfigurasi`.
6. `aksi` dari daftar tetap; parameter divalidasi pola (6.3). Selain itu 400 `masukan_salah`.
7. Panggil API lewat satu fungsi `minta(path, query)` dengan batas waktu, ulang, dan batas ukuran (6.4).
8. Petakan hasil ke bentuk keluaran (6.3); buang semua kunci lain dari respons API.
9. Galat apa pun dipetakan ke kode tetap; badan respons API, header, URL, dan token tidak pernah masuk respons atau `console` (K22, K32). Log hanya `{aksi, kode, ms, jumlah}`.

### 6.3 Aksi dan bentuk respons

Permintaan: `POST` JSON `{ "aksi": "<nama>", ...parameter }`. Semua respons sukses berbentuk `{ ok: true, ... }`.

Pola id (konstanta di berkas, dicek sebelum memanggil API): `ID_DOKUMEN = /^[A-Za-z0-9_-]{6,40}$/`, `ID_FOLDER = /^[A-Za-z0-9_-]{4,60}$/`, `ID_TABEL = /^(grid|table)-[A-Za-z0-9_-]{4,40}$/`, `ID_KOLOM = /^c-[A-Za-z0-9_-]{4,40}$/`, `TOKEN_HALAMAN = /^[A-Za-z0-9_=+\/.-]{1,512}$/`. Bila API sungguhan memakai bentuk id lain, `nir-integrasi-superhuman` menyesuaikan pola di sini dan mencatatnya; pola tetap wajib ada.

| Aksi | Parameter | Respons sukses |
|---|---|---|
| `daftar-folder` | (tanpa) | `{ folder: [{ id, nama }] }`. Juga dipakai CMS sebagai "Uji koneksi". |
| `daftar-dokumen` | `folder_id` | `{ dokumen: [{ id, judul, diperbarui_pada }] }` |
| `struktur-dokumen` | `dokumen_id` | `{ dokumen: { id, judul }, tabel: [{ id, nama, jenis: 'tabel'\|'view', induk_id: string\|null, jumlah_baris, kolom: [{ id, nama, format: string, formula: string\|null, teks_kaya: boolean }] }] }` |
| `tarik-baris` | `dokumen_id`, `tabel_id`, `kolom_ids?: string[]` (maks 80), `token_halaman?: string`, `batas?: int` (1..500, bawaan 500) | `{ baris: [{ id, nilai: { [kolom_id]: string \| number \| boolean \| null \| (string\|number)[] } }], token_halaman_berikut: string \| null }` |
| `sidik-formula` | `dokumen_id`, `tabel_id`, `kolom_ids: string[]` (maks 80), `tabel_acuan?: [{ tabel_id, nama, kolom_ids }]` (maks 5) | `{ algoritma: 'sha256', normalisasi: 'hapus_semua_spasi', kolom: { [kolom_id]: { sha256: string \| null, ada_formula: boolean } }, tabel_acuan: SidikTabelAcuan[] }` dengan `SidikTabelAcuan = { tabel_id, nama, sha256, jumlah_baris, kolom_ids }` (C4), urut sama dengan permintaan |

Galat: `{ ok: false, kode, pesan }`, `pesan` teks tetap per kode (bahasa Indonesia, tanpa isi dari API).

| Kode | HTTP | Arti |
|---|---|---|
| `masukan_salah` | 400 | aksi atau parameter tidak sah |
| `tidak_masuk` | 401 | tanpa JWT atau sesi tidak sah |
| `bukan_admin` | 403 | bukan AdminFammi |
| `terlalu_besar` | 413 | badan permintaan atau respons API melewati batas |
| `tidak_berizin` | 502 | API menolak token (401/403 dari API) |
| `tidak_ditemukan` | 404 | dokumen, folder, atau tabel tidak ada |
| `batas_laju` | 429 | 429 dari API setelah ulang habis |
| `gagal_jaringan` | 502 | batas waktu, 5xx, atau galat jaringan |
| `format_berubah` | 502 | bentuk respons API tidak sesuai harapan adaptor |
| `belum_dikonfigurasi` | 503 | secret token kosong |

Ketentuan isi:

- **Nilai baris** diminta dalam format nilai sederhana dari API. Edge Function tidak menafsirkan nilai; ia hanya menyalin primitif, larik primitif, atau `null`. Objek bersarang (mis. teks kaya terstruktur) diubah ke teks biasa dengan satu fungsi `keTeks()` di Edge Function (gabung semua daun teks), sehingga browser selalu menerima primitif. Normalisasi berikutnya (koma desimal, `%`, trim) adalah tugas adaptor browser `web/src/pages/nir/lib/superhuman/`.
- **Sidik**: `sha256` heksadesimal huruf kecil dari teks formula setelah `replace(/\s+/gu, "")`, dikodekan UTF-8, lewat `crypto.subtle.digest`. Sidik tabel acuan: sha256 dari `JSON.stringify` larik baris (urutan API), tiap baris larik nilai kolom sesuai urutan `kolom_ids`, setelah `keTeks()`.
- **Satu bentuk sidik tabel acuan (C4)**: `{ tabel_id, nama, sha256, jumlah_baris, kolom_ids }`, dipakai sama persis di respons `sidik-formula`, di `SumberDokumen.sidik.tabel_acuan`, dan di template `sidik_formula.tabel_acuan` (larik, bukan peta per nama). Pembandingan selalu lewat `tabel_id`, lalu `sha256`; `nama` hanya label layar. Di template boleh ada kunci tambahan `harapan` (nilai mentah yang diharapkan, mis. `[0.25, 0.5, 0.75, 1]`) sebagai catatan manusia; mesin tidak pernah membandingkannya. Template yang `sha256` tabel acuannya masih `null` (belum ditangkap lewat API) menghasilkan `berubah` di jalur API (terbit terblokir oleh `sidik_berubah`, `validasi.js` gagal-tertutup) dan `tidak_diperiksa` di jalur CSV (hanya peringatan `sidik_tidak_diperiksa`). Keadaan ini bertahan sampai wizard CMS merekam sidik lewat aksi `sidik-formula`; `null` tidak pernah berarti "cocok". Fungsi yang sama ditulis ulang di `lib/superhuman/sidik.js` untuk uji dan pengecekan silang; vektor uji bersama di `lib/superhuman/sidik.vektor.json` (dibaca uji Node, disalin sebagai komentar di Edge Function).
- **Penting**: sidik di `template-telkom.json` diambil dari arsip yang ditarik lewat jalur lain (MCP). Teks formula dari API REST bisa berformat berbeda (rujukan id vs nama). Saat koneksi API pertama tersedia, wizard CMS wajib menangkap ulang sidik lewat aksi `sidik-formula` dan menyimpannya sebagai versi template baru (`sidik_formula.diambil_dari = "api <tanggal>"`). Sampai itu terjadi, jalur API untuk template Telkom akan selalu melaporkan `sidik_berubah`. Kedua tabel acuan Telkom (`grid-0C5mHQ-CQb` Nilai Karakter, `grid-S7SyAKL0Wb` Kode Penilaian Approval Guru) di fixture masih `sha256: null`, jadi **mengaktifkan template Telkom (`draf -> aktif`) wajib didahului perekaman sidik tabel acuan** lewat `sidik-formula` dengan `tabel_acuan`; CMS menolak aktivasi template yang punya `tabel_acuan` bersidik `null` (2.1). Tanpa langkah ini, jalur API tidak pernah bisa terbit, dan jalur CSV terbit tanpa pernah memeriksa tabel acuan.
- **Tidak ikut keluar**: anggota workspace, email penyunting, izin dokumen, URL dokumen, ikon, dan metadata lain.

### 6.4 Pemanggilan API

| Hal | Nilai |
|---|---|
| Batas waktu per permintaan | 20 detik (`AbortController`) |
| Ulang saat 429 | ikuti `Retry-After` (detik, maks 10), bila tidak ada pakai 1, 2, 4 detik ditambah jitter 0 sampai 250 ms; paling banyak 3 ulang |
| Ulang saat 502/503/504 atau galat jaringan | 1 kali, jeda 1 detik |
| Anggaran waktu total per aksi | 40 detik; lewat -> `gagal_jaringan` |
| Ukuran respons API | dibaca bertahap, berhenti di 10 MB -> `terlalu_besar` |
| Baris | satu panggilan `tarik-baris` = satu halaman API (maks 500). Paginasi diulang oleh browser. Adaptor browser menghentikan penarikan satu tabel di 5.000 baris (`terlalu_besar` di sisi CMS). |
| Paginasi struktur | `struktur-dokumen` menelusuri semua halaman daftar tabel dan kolom di dalam satu panggilan, maks 200 tabel dan 400 kolom per tabel |

### 6.5 Adaptor browser (`web/src/pages/nir/lib/superhuman/`, milik `nir-integrasi-superhuman`)

```js
// klien.js
panggilSuperhuman(supabase, aksi, parameter) -> Promise<{ok:true,...} | {ok:false,kode,pesan}>
// memakai supabase.functions.invoke('nir-superhuman', { body: { aksi, ...parameter } })

tarikSemuaBaris(supabase, { dokumen_id, tabel_id, kolom_ids }, { batasBaris = 5000, onKemajuan })
  -> Promise<{ ok:true, baris: Array<{id, nilai}> } | {ok:false, kode}>

// bentukSumber.js: hasil tarik -> bentuk `sumber` untuk bangunDataset (bagian 9.1)
keSumberDokumen({ dokumen, struktur, baris, sidik }) -> SumberDokumen

// sidik.js
sidikFormula(teks) -> Promise<string>          // sha256 heksa setelah hapus semua spasi
```

---

## 7. Alur tarik, simpan draf, dan terbit

### 7.1 Tarik dan bangun (di browser Admin Fammi, tanpa menulis apa pun)

1. Pilih sekolah (template dan versinya dari `nir_sekolah`).
2. Jalur API: `daftar-folder` -> `daftar-dokumen` -> CMS mencocokkan dokumen ke jenjang memakai `template.sumber.jenjang` (admin bisa mengoreksi) -> `struktur-dokumen` per dokumen -> `sidik-formula` untuk kolom yang dipetakan dan tabel acuan -> `validasiPenarikan` -> `tarik-baris` (hanya `kolom_ids` yang dipetakan) per dokumen.
   Jalur CSV: unggah satu berkas per jenjang -> `bacaCsv` -> `validasiPenarikan` (sidik `tidak_diperiksa`).
3. Kelengkapan periode (C5), selalu berakhir di satu bentuk `Kelengkapan` (9.1): `{periode: {label, tempat, tanggal, kepala_sekolah}, kelas: [{kunci, label, wali_kelas}]}`.
   - Jalur xlsx: unggah berkas (SheetJS yang sudah ada) -> `bacaKelengkapan(barisSheet, template)` -> `Kelengkapan`. Bila baris sheet berbeda-beda untuk tempat, tanggal, atau kepala sekolah, galat `kelengkapan_tidak_seragam` dengan label kelas.
   - Jalur cms: formulir diisi dari `nir_sekolah.kelengkapan_bawaan`.
   - Keduanya tampil di formulir yang sama dan boleh disunting admin sebelum lanjut (label periode, tempat, tanggal tanda tangan, kepala sekolah, wali kelas per kelas). Tombol "Simpan sebagai bawaan sekolah" opsional.
   Master tindak lanjut jalur xlsx dibaca menurut judul kolom (`bacaMasterTindakLanjut`) dan ditulis sebagai versi baru `menunggu_persetujuan` hanya untuk kunci yang teksnya berbeda dari versi terakhir.
4. `bangunDataset(sumber, template, opsi)` -> `dataset`. Galat memblokir langkah berikutnya.
5. Baca registri identitas sekolah -> `cocokkanIdentitas(dataset.siswa, registri)`. Registri (9.1) berisi `ada_periode_terbit` (sekolah punya minimal satu periode `terbit`), murid yang punya minimal satu baris `nir_siswa_periode` (murid yatim tidak dibaca, C3) dengan kolom `id, kunci_nama, nama, aktif`, alias, dan kelas terakhir tiap murid dari periode terbit terbaru.
6. Antrian konfirmasi di layar. Admin memilih murid lama atau "murid baru" per baris. Aksi massal **"Jadikan siswa baru"** berlaku untuk semua baris antrian yang tidak punya usulan (C3); baris berusulan tetap diputuskan satu per satu. `terapkanKeputusan` menghasilkan peta akhir.
7. Pratinjau rapor, PDF, dan dashboard dari dataset di memori, sebelum apa pun ditulis. Pratinjau PDF memakai `buatPdfSiswa` dan menampilkan jumlah siswa yang `luber`-nya tidak kosong (9.5).

### 7.2 Simpan draf (urutan tulis)

Semua langkah berikut aman diulang. Tidak ada upsert PostgREST (C1): langkah 2 sampai 6 memanggil `nir_simpan_draf_batch`. Bila satu panggilan gagal karena jaringan, CMS mengulang panggilan itu dengan `muat_id` yang sama (idempoten). Bila gagal dengan galat `nir:*`, CMS menampilkan langkah yang gagal dan tombol "Ulangi simpan", yang memulai lagi dari langkah 1 dengan `muat_id` baru.

| Langkah | Panggilan | Idempotensi |
|---|---|---|
| 1 | `rpc('nir_mulai_draf', { p_school, p_kode, p_tanggal_acuan, p_template_kode, p_template_versi, p_template_tampil, p_periode: kelengkapan.periode })` -> `{periode_id, muat_id}` | membuat atau memperbarui periode draf; menolak periode terbit; `muat_id` baru membuat upaya lama kedaluwarsa |
| 2 | `rpc('nir_simpan_draf_batch', { p_muat_id, p_jenis: 'periode_admin', p_baris: [periode_admin] })` | ditimpa utuh |
| 3 | `... p_jenis: 'kelas'` | ditimpa per kelas; id kelas lama dipertahankan lewat `kelas_lama` |
| 4 | `... p_jenis: 'murid_baru'` lalu `'murid_ubah_nama'` (bila ada) | `do nothing` untuk id yang sudah ada; murid yatim dari upaya gagal tidak dipakai lagi sebagai kandidat (C3) dan dibuang `nir_tutup_draf` |
| 5 | `... p_jenis: 'alias'` | `do nothing` untuk alias yang sudah ada |
| 6 | `... p_jenis: 'siswa_periode'`, per kelompok paling banyak 500 baris (bawaan CMS 200) | ditimpa per siswa |
| 7 | `rpc('nir_tutup_draf', {p_periode, p_muat, p_jumlah_kelas, p_jumlah_siswa})` | memeriksa jumlah, membuang sisa upaya lain dan murid yatim, menandai `draf_lengkap` |

`siapkanTulis(dataset, hasilKeputusan, konteks)` dari nir-mesin menghasilkan `p_baris` untuk langkah 2 sampai 6 sehingga CMS tidak menyusun baris sendiri. Baris tidak perlu membawa `periode_id`, `school_id`, atau `muat_id`; bila membawa, nilainya wajib sama dengan konteks (selain itu `nir:kunci_berubah`).

### 7.3 Terbit

| Langkah | Panggilan | Bila gagal |
|---|---|---|
| 1 | `rpc('nir_periksa_terbit', {p_periode})` | penghalang ditampilkan; berhenti |
| 2 | Untuk kelas `perlu_akun`: CMS membuat usulan username `kode_akun + '.' + slug(nama tanpa gelar, maks 24)` (D5), lalu mencari `profiles` dengan username itu (D4). Ada dan `WaliKelas` di sekolah yang sama: akun itu dipakai dan diikat, tanpa PIN baru (ditandai "PIN lama, pakai Reset PIN bila hilang"). Bila akun itu sudah dipakai modul lain di sekolah itu, layar memberi peringatan bahwa akun akan masuk tampilan Rapor Karakter (8.2). Ada tetapi milik sekolah atau peran lain: tidak bisa diikat, tambah akhiran `2`, `3`, dan seterusnya. Belum ada: dibuat baru di langkah 3. | - |
| 3 | `functions.invoke('create-user', { body: { users: [{ nama, username, peran: 'WaliKelas', school_id, cakupan: ['nir:' + label kelas, ...] }] } })` untuk yang belum punya akun. Awalan `nir:` wajib (A3, RA2): tanpa awalan, akun baru ikut membaca baris kelas yang sama di `karakter_skor`, `mi_hasil`, `pa_siswa`, dst. Akun lama yang dipakai ulang (langkah 2, D4) tidak diubah cakupannya. | hasil per baris; baris gagal dicatat, baris sukses lanjut |
| 4 | CMS langsung membuat Excel username + PIN (exceljs) dari baris sukses dan menawarkan unduhan sebelum langkah berikutnya. PIN hanya ada di memori halaman. Layar menampilkan peringatan tetap di atas tombol unduh: berkas ini rahasia, jangan dibagikan di grup, simpan di tempat yang hanya bisa dibuka admin, hapus setelah PIN diserahkan. Baris pertama lembar Excel memuat teks "RAHASIA" yang sama (K33). | bila pengguna menutup halaman sebelum mengunduh, PIN hilang; pemulihannya Reset PIN (K33) |
| 5 | `rpc('nir_ikat_walas', {p_school, p_walas})` untuk semua akun (baru dan lama) | galat `nir:akun_tidak_sah` menunjuk username; ulangi dari langkah 1 |
| 6 | `rpc('nir_terbitkan', {p_periode})` | `nir:terhalang` dengan daftar; ulangi dari langkah 1 |

Sifat ulang:

- Bila create-user sebagian gagal, `nir_terbitkan` tertahan oleh `kelas_tanpa_akun`. Mengulang alur hanya membuat akun yang belum ada (langkah 2 menemukan akun yang sudah dibuat).
- Bila respons create-user hilang (jaringan putus) padahal akun sudah dibuat, langkah 2 pada pengulangan menemukan akun itu, mengikatnya, dan menandai PIN-nya tidak diketahui. Admin menekan Reset PIN untuk akun itu (`create-user` mode `reset_users`).
- `nir_terbitkan` atomik: status, pengikatan wali kelas, dan pemeriksaan token terjadi dalam satu transaksi. Memanggilnya lagi pada periode yang sudah terbit tidak mengubah apa pun.
- Urutan "akun dulu, terbit kemudian" dipilih supaya pada saat periode terbit, setiap kelas sudah punya wali kelas yang bisa masuk (D3: terbit diblokir bila ada kelas tanpa akun). Akun yang dibuat tetapi periodenya batal terbit tidak melihat apa pun (RLS butuh periode terbit).
- Login wali kelas memakai halaman masuk FIR yang sudah ada; pesannya seragam "Username atau kode salah." untuk username tidak ada maupun PIN salah (`web/src/lib/auth.js`), dan tidak boleh dipecah (K33).

### 7.4 Setelah terbit

- Tahan atau lepas PDF per siswa: `update nir_siswa_periode set pdf_ditahan, alasan_tahan='manual'` (diizinkan trigger).
- Koreksi isi: `nir_tarik_terbit`, simpan draf ulang, terbitkan lagi.
- Ganti tautan: `nir_ganti_token` (CMS dan dashboard wali kelas).
- Nonaktifkan murid lulus atau pindah: `nir_atur_murid_aktif`.
- Reset PIN wali kelas: `create-user` `{ reset_users: [...] }`, Excel baru.
- Matikan modul `nir` sekolah (`school_modules.aktif = false`): semua tautan orang tua sekolah itu langsung menjawab `tidak_berlaku` dan wali kelas kehilangan akses (D6). Menyalakan lagi memulihkan tautan yang sama.

---

## 8. Rute, shell, dan pratinjau

### 8.1 Rute publik `/r/<token>` (orkestrator)

`web/src/main.jsx`:

```js
const RuteRapor = lazy(() => import("./pages/nir/rapor/RuteRapor.jsx"));
const diRapor = /^\/r\/[^/]+$/.test(pathBersih);
// RootComponent: PATH_PUBLIK -> diBuku -> diRapor (dibungkus Suspense) -> PREVIEWS -> App
```

`RuteRapor` (milik `nir-ui-rapor`) mengambil token dari `location.pathname`, memasang `<meta name="robots" content="noindex, nofollow">` dan `<meta name="referrer" content="no-referrer">`, mengganti `document.title` dengan judul generik dari konstanta (bukan nama siswa), memanggil `supabase.rpc('nir_rapor_publik', { p_token })`, lalu merender. Tidak ada formulir apa pun di halaman ini. Tidak ada tulisan ke localStorage, sessionStorage, IndexedDB, atau Cache Storage.

K10: setiap tautan keluar dari halaman `/r/` (dan tombol WhatsApp di dashboard wali kelas) memakai `target="_blank" rel="noopener noreferrer"`. Uji statis `nir-ui-rapor` mencari `target="_blank"` di `web/src/pages/nir/` dan memastikan tiap kemunculan punya `rel` itu.

K26: `logo_url` hanya dipakai bila diawali `${import.meta.env.VITE_SUPABASE_URL}/storage/v1/object/public/school-logos/` dan berskema `https`; selain itu logo tidak ditampilkan. Satu fungsi `logoAman(url)` di `web/src/pages/nir/bersama/tautan.js` dipakai rapor web, dashboard, dan PDF. Database sudah menyaring pola yang sama saat draf dibuat (4.4); pemeriksaan di browser adalah lapis kedua.

`web/vercel.json`:

```json
{
  "rewrites": [
    { "source": "/r/:token", "destination": "/index.html" }
  ],
  "headers": [
    { "source": "/r/(.*)", "headers": [
      { "key": "X-Robots-Tag", "value": "noindex, nofollow, noarchive" },
      { "key": "Referrer-Policy", "value": "no-referrer" },
      { "key": "X-Frame-Options", "value": "DENY" },
      { "key": "Content-Security-Policy", "value": "frame-ancestors 'none'" },
      { "key": "Cache-Control", "value": "no-store" }
    ] }
  ]
}
```

(rewrite `/r/:token` ditambahkan ke daftar yang sudah ada.)

`web/public/.htaccess` (bentuk yang terpasang, diperbarui fase 5):

```apache
<IfModule mod_headers.c>
  <FilesMatch "\.html$">
    Header set Cache-Control "no-cache, must-revalidate, max-age=0"
    # no-store ditulis DI DALAM FilesMatch yang sudah ada, setelah baris no-cache, karena bagian
    # FilesMatch diterapkan belakangan dan akan menimpa aturan di luarnya.
    Header set Cache-Control "no-store" env=NIR_RAPOR
    Header set Cache-Control "no-store" env=REDIRECT_NIR_RAPOR
  </FilesMatch>
  # ... aturan cache lain yang sudah ada ...
  # Sesudah rewrite ke index.html Apache memberi awalan REDIRECT_ pada variabel lingkungan,
  # jadi tiap header ditulis untuk kedua nama.
  Header always set X-Robots-Tag "noindex, nofollow, noarchive" env=NIR_RAPOR
  Header always set X-Robots-Tag "noindex, nofollow, noarchive" env=REDIRECT_NIR_RAPOR
  Header always set Referrer-Policy "no-referrer" env=NIR_RAPOR
  Header always set Referrer-Policy "no-referrer" env=REDIRECT_NIR_RAPOR
  Header always set X-Frame-Options "DENY" env=NIR_RAPOR
  Header always set X-Frame-Options "DENY" env=REDIRECT_NIR_RAPOR
  Header always set Content-Security-Policy "frame-ancestors 'none'" env=NIR_RAPOR
  Header always set Content-Security-Policy "frame-ancestors 'none'" env=REDIRECT_NIR_RAPOR
</IfModule>
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  # Penanda rapor lewat mod_rewrite, bukan SetEnvIf, supaya jalan di LiteSpeed; "-" = path tetap.
  RewriteRule ^r/ - [E=NIR_RAPOR:1]
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^(buku|profil)(/.*)?$ /index.html [L]
  # Rapor orang tua: persis satu segmen token, sama dengan "/r/:token" di vercel.json.
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteRule ^r/[^/]+/?$ /index.html [L]
</IfModule>
```

Rewrite `/r/` sengaja aturan sendiri yang hanya menerima satu segmen, sama dengan `/r/:token` di `vercel.json`: `/r`, `/r/`, dan `/r/a/b` tidak di-rewrite dan menjadi 404 di kedua hosting. Versi fase 4 memakai `^(buku|profil|r)(/.*)?$`, yang juga meneruskan `/r` dan path bersegmen banyak ke React; itu diganti pada fase 5 supaya perilaku kedua hosting sama. Penanda `NIR_RAPOR` tetap dipasang untuk semua path berawalan `r/`, jadi 404 di bawah `/r/` juga membawa kelima header.

Status pemasangan (fase 4, orkestrator): rewrite `/r/:token` dan blok lima header `/r/(.*)` di `vercel.json`, rewrite dan header di `.htaccess`, dan rute lazy `RuteRapor` di `main.jsx` terpasang sesuai teks di atas. Satu perbedaan dari rancangan awal: penanda env dipasang lewat `RewriteRule ^r/ - [E=NIR_RAPOR:1]` di blok rewrite, bukan `SetEnvIf Request_URI` di `mod_setenvif`. Alasannya: dukungan `SetEnvIf` di LiteSpeed Hostinger tidak pasti (RA4), sedangkan flag `[E=...]` mod_rewrite didukung dan blok rewrite memang sudah dipakai fammi.id. Kelima header (termasuk `no-store` di dalam `FilesMatch`) ditulis untuk `NIR_RAPOR` dan `REDIRECT_NIR_RAPOR`. Uji `bukuAlat.test.js` membandingkan akar rute `.htaccess` dengan `vercel.json`; `web/scripts/nir/rute.test.js` (orkestrator) menjaga rewrite `/r/`, penanda `NIR_RAPOR`, kelima header dengan nilai yang sama di kedua berkas untuk kedua nama env, dan pola path rapor di `main.jsx`. Header di LiteSpeed tetap wajib diperiksa dengan `curl -I https://fammi.id/r/AAAAAAAAAAAAAAAAAAAAAA` setelah rilis (RA4, langkah V3 di `docs/nir/runbook-pemasangan.md`).

### 8.2 Shell wali kelas (orkestrator)

`web/src/lib/auth.js` (`fetchProfileSession`): bila `peran === 'WaliKelas'` dan `modules` memuat `nir`, panggil `supabase.rpc('nir_saya')`; galat diabaikan (migration belum jalan). Hasil ke `session.nir = { walas: boolean, jumlah_kelas: number }`.

`web/src/App.jsx`, sebelum percabangan shell single-module:

```jsx
const NirWalasApp = lazy(() => import("./pages/nir/walas/NirWalasApp.jsx"));
// ...
if (session.peran === "WaliKelas" && session.nir?.walas) {
  return tampil(<Suspense fallback={null}><NirWalasApp session={session} onLogout={handleLogout} /></Suspense>);
}
```

Status (fase 4): terpasang sesuai teks ini. `auth.js` mengisi `session.nir` hanya untuk WaliKelas bermodul `nir`; untuk peran lain dan bila RPC gagal nilainya `null`, jadi pemeriksaan wajib memakai `session.nir?.walas`. `main.jsx` memasang `RuteRapor` lazy hanya bila path cocok (`diRapor`), sesuai 8.1.

Akun wali kelas yang terikat ke kelas `nir` masuk shell ini secara eksklusif. Akun WaliKelas modul lain di sekolah yang sama tidak terikat, jadi tetap di shell lamanya. Sesuai D4, akun lama dengan username yang sama dipakai dan diikat; bila akun itu sebelumnya dipakai modul lain, ia pindah ke shell ini dan CMS sudah memberi peringatan di langkah terbit 2 (7.3). Pemisahan shell per modul untuk satu akun bukan bagian versi pertama.

### 8.3 CMS (orkestrator mendaftarkan, `nir-cms` mengisi)

Menu Sidebar "Rapor Karakter (NIR)" dengan layar di `web/src/pages/admin/screens/nir/`: Integrasi Superhuman, Template Laporan, Sekolah, Penarikan Periode, Tindak Lanjut, Akun & Tautan.

**Uji ekstrem di CMS produksi (C6).** Layar Template Laporan punya tombol "Uji teks terpanjang" yang tersedia di build produksi, bukan hanya di pratinjau dev. Alurnya: `datasetEkstrem(template)` -> pratinjau rapor web dan dashboard dari dataset itu -> `buatPdfSiswa` untuk siswa ekstrem (modul PDF dimuat lazy) -> daftar `luber`. Versi template tidak bisa diaktifkan selama `luber` tidak kosong atau `validasiTemplate` punya galat; tombol "Aktifkan" memanggil uji ini sendiri sebelum mengubah status. Datanya sintetis (tanpa nama asli), jadi aman di produksi.

### 8.4 Pratinjau dev (`?preview=nir-*`, hanya dev server)

Didaftarkan di `main.jsx` di dalam blok `if (import.meta.env.DEV)`, masing-masing lazy:

| Pratinjau | Berkas | Parameter |
|---|---|---|
| `nir-rapor` | `pages/nir/rapor/RaporPreview.jsx` | `&data=telkom\|variasi-a\|variasi-b\|bundle`, `&siswa=<kunci_sumber atau nomor urut>`, `&keadaan=tidak-berlaku\|batas-laju\|memuat\|gagal` (`gagal` = RPC ditolak seperti jaringan putus, keadaan `gagal` di `useRaporPublik`; tanpa parameter = normal) |
| `nir-walas` | `pages/nir/walas/WalasPreview.jsx` | `&data=...`, `&kelas=<nomor urut akun wali kelas hasil semai, mulai 1>` (bukan `kelas_kunci`; nilai di luar rentang dijepit ke 1..jumlah akun) |
| `nir-pdf` | `pages/nir/pdf/PdfPreview.jsx` | `&data=...`, `&siswa=...`, `&ekstrem=1` (memakai `datasetEkstrem` yang sama dengan tombol uji di CMS produksi) |
| `nir-cms` | `pages/admin/screens/nir/NirCmsPreview.jsx` | `&data=telkom\|variasi-a\|variasi-b\|bundle`, `&mulai=siap\|awal`, `&layar=integrasi\|template\|sekolah\|periode\|tindak-lanjut\|akun` (bawaan `periode`) |

Arti `&mulai` di `nir-cms` (bawaan `siap`): `siap` = template aktif dengan sidik formula yang direkam dari Superhuman tiruan, sekolah sudah diatur, master tindak lanjut tertanam (berstatus `disetujui`, kecuali satu baris variasi B yang sengaja `menunggu_persetujuan` supaya terbit terblokir), tinggal tarik periode; `awal` = template masih draf, sekolah belum diatur, master kosong, untuk menguji alur dari nol.

Ketiga pratinjau situs (`nir-rapor`, `nir-walas`, `nir-pdf`) dan pratinjau CMS punya cara pengisian tiruan yang berbeda, karena yang diuji berbeda:

- **Supabase tiruan di memori**: `pages/nir/bersama/supabaseTiruan.js` (milik `nir-ui-rapor`) meniru `from(...).select/insert/upsert/update/delete` dengan grant kolom dan RLS per peran, `rpc()` untuk semua fungsi `nir_*` di `20261216120000_nir_fungsi.sql` dengan kode galat yang sama seperti bagian 4, dan `functions.invoke` untuk fungsi yang diberikan pemanggil lewat opsi `fungsi`. Opsi `paksaPublik` (`tidak_berlaku`/`batas_laju`) dan `jeda` (`Infinity` = memuat terus) dipakai `&keadaan=`.
- **Pratinjau situs** (`nir-rapor`, `nir-walas`, `nir-pdf`): `bersama/SemaiPreview.js` (`siapkanPratinjau(sumber)`, di-cache per sumber) membangun dataset dengan `bangunDataset` lalu menyemai tiruan lewat `bersama/semaiTiruan.js`, yaitu alur RPC yang sama dengan CMS (7.2 dan 7.3): `nir_mulai_draf` -> `cocokkanIdentitas`/`terapkanKeputusan` -> `siapkanTulis` -> `nir_simpan_draf_batch` -> `nir_tutup_draf` -> create-user -> `nir_ikat_walas` -> `nir_terbitkan`. Rapor dibaca lewat `nir_rapor_publik` tiruan, dashboard lewat RLS tiruan sebagai akun wali kelas hasil semai. Fixture `telkom` berisi dua periode supaya saringan periode teruji. Rinciannya di `docs/nir/bersama.md`.
- **Pratinjau CMS** (`nir-cms`): `NirCmsPreview.jsx` (milik `nir-cms`) TIDAK menyemai periode; ia menanam template, sekolah, dan master sesuai `&mulai`, lalu admin tiruan menjalankan sendiri penarikan sampai terbit di layar. Respons `nir-superhuman` berasal dari `lib/superhuman/tiruan.js` (`buatTiruanSuperhuman(ruangDariCsv(...))`, milik `nir-integrasi-superhuman`), yaitu tiruan yang membangun ruang kerja dari teks CSV fixture (atau CSV bundle) dengan validasi, kode galat, dan bentuk respons sama dengan Edge Function (6.3). Tidak ada folder rekaman di `pages/admin/screens/nir/`; satu-satunya rekaman nyata ada di `lib/superhuman/__rekaman__/` (`api-superhuman.json`, `fungsi-nir-superhuman.json`), dipakai uji adaptor, bukan pratinjau. `admin-actions` (`toggle-module`, `edit-school`) juga ditiru di berkas itu.
- **`lib/pratinjau.js` (nir-mesin)** BUKAN pengisi tiruan. Isinya `bentukRaporPublik`/`dataPublik`, peniru keluaran `nir_rapor_publik` dengan `KUNCI_DATA_PUBLIK` yang sama, dan dipakai CMS produksi: pratinjau sebelum simpan (`PeriodePratinjau.jsx`, 7.1 langkah 7), uji ekstrem (`HasilUjiEkstrem.jsx`, 8.3), dan `WizardTemplate.jsx`. Karena masuk build produksi, berkas ini tidak boleh mengimpor fixture (dijaga `pratinjau.test.js`); fixture hanya dimuat berkas `*Preview` dan `SemaiPreview.js`.
- **Pemuat bundle**: satu pemuat bersama `bersama/bundleDev.js` (milik `nir-ui-rapor`), dipakai `SemaiPreview.js` dan `NirCmsPreview.jsx`; salinan sementara `pages/admin/screens/nir/bundleDev.js` beserta ujinya dihapus `nir-cms` dan `NirCmsPreview.jsx` mengimpor `../../../nir/bersama/bundleDev.js`. Tanda tangan: `muatBundleDev(template) -> Promise<{ csv: Array<[teks, nama]>, kelengkapanBaris, masterBaris, berkas: { kelengkapan: { nama, isi: ArrayBuffer }, master: { nama, isi } | null }, label } | null>`. `berkas` membawa buffer asli untuk alur unggah CMS, `label` selalu label netral `LABEL_BUNDLE` ("Bundle lokal"). Pemuat hanya memakai `/__nir-bundle/daftar`: semua `*.csv` menjadi dokumen (urutan alami nama berkas); tiap `*.xlsx` dibuka lalu dipilih menurut nama sheet, yaitu berkas yang memuat `template.sumber.kelengkapan.sheet` menjadi kelengkapan dan yang memuat `template.sumber.tindak_lanjut.sheet` menjadi master (master tidak dicari bila `template.tindak_lanjut.aktif === false`). Tidak ada nama berkas atau nama sekolah tertulis di kode; bila sheet yang dicari ada di lebih dari satu berkas atau tidak ada sama sekali, pemuat mengembalikan `null` dan pratinjau jatuh ke fixture dengan catatan di bilah pratinjau. `bersama.test.js` menjaga bahwa `bundleDev.js` satu-satunya pemanggil `/__nir-bundle/` di `pages/nir/` dan tanpa nama berkas bundle tertulis (RA12 selesai).
- **Master yang belum disetujui di pratinjau situs** (keputusan orkestrator fase 3): semai pratinjau TIDAK PERNAH mengubah status master. `bersama/masterPratinjau.js` (`saringMasterPratinjau`, dipakai `SemaiPreview.js` untuk semua sumber) membuang baris master yang statusnya bukan `disetujui` sebelum ditanam ke Supabase tiruan, lalu melepas dari `tindak_lanjut` tiap siswa kunci `indikator|kategori` yang hanya punya master belum disetujui, supaya `nir_terbitkan` tiruan meloloskan periode hanya dengan master yang memang disetujui. Indikatornya tetap di `perlu_perhatian` dan tetap merah; yang hilang hanya tahap tindak lanjutnya, dan angka tidak dihitung ulang. Kunci yang tidak punya master sama sekali dibiarkan, sehingga penghalang terbit tetap terlihat untuk fixture rusak. Bilah pratinjau menyebut jumlah baris yang dibuang dan siswa terdampak (`catatanMasterDibuang`). Akibatnya pada `&data=variasi-b`: satu baris `menunggu_persetujuan` di fixture tidak pernah tampil di rapor, dashboard, maupun PDF pratinjau. Cara lama (menyetujui baris itu di tiruan supaya periode bisa terbit) dibuang karena membuat teks yang belum disetujui tampil, bertentangan dengan butir 6 CLAUDE.md. Pratinjau CMS (`nir-cms`, `&mulai=siap`) tetap menanam baris itu berstatus `menunggu_persetujuan` karena di sana yang diuji justru terbit yang terblokir.
- **Data bundle di dev (C7)**: `&data=bundle` TIDAK memakai `import.meta.glob`. Bundle dilayani plugin Vite `nirBundleDev()` di `web/scripts/nir/viteNirBundle.js` (milik nir-mesin), didaftarkan orkestrator di `web/vite.config.js`:

  ```js
  // web/scripts/nir/viteNirBundle.js
  export function nirBundleDev() {
    return {
      name: "nir-bundle-dev",
      apply: "serve",                 // tidak pernah ada di `vite build`
      configureServer(server) {
        server.middlewares.use("/__nir-bundle/", (req, res) => { /* lihat aturan di bawah */ });
      },
    };
  }
  ```

  Aturan middleware: (1) hanya `GET`; (2) hanya dari loopback (`req.socket.remoteAddress` `127.0.0.1`, `::1`, `::ffff:127.0.0.1`), supaya `vite --host` tidak membuka nama siswa ke jaringan lokal; selain itu 403; (3) akar tetap `web/nir-data-lokal/2_data_masukan/`; path di-`decodeURIComponent`, ditolak bila memuat `..`, `\`, atau byte kendali, lalu `path.resolve` wajib tetap di bawah akar; (4) ekstensi hanya `.csv`, `.xlsx`, `.json`; (5) `/__nir-bundle/daftar` mengembalikan `{ ada: boolean, berkas: string[] }` (path relatif, tanpa isi); folder tidak ada -> `{ ada: false, berkas: [] }`; (6) header `Cache-Control: no-store`; (7) tidak mencetak isi atau nama berkas ke konsol.
  Pemanggil (`fetch("/__nir-bundle/...")`) hanya ada di `muatBundleDev` di `bersama/bundleDev.js`, yang diawali penjaga `if (!import.meta.env.DEV) return null`, dan berkas itu hanya diimpor `bersama/SemaiPreview.js` dan `NirCmsPreview.jsx`, yang hanya dipakai berkas `*Preview` yang didaftarkan di blok dev `main.jsx`, sehingga terbuang dari build. Tidak ada impor statis atau dinamis dari `nir-data-lokal` di `web/src/` (K31). `nir-qa` memindai `dist/` terhadap daftar nama bundle setelah build dan hanya mencetak jumlah.

---

## 9. Kontrak antarmodul

### 9.1 Mesin (`web/src/pages/nir/lib/`, milik `nir-mesin`)

Fungsi murni, tanpa Supabase, tanpa DOM, semua bisa diuji `node --test`. Galat validasi dikembalikan sebagai data, bukan dilempar.

```js
/** @typedef {{ kode: string, pesan: string, lokasi?: { dokumen?: string, baris?: number, kolom?: string, kunci_sumber?: string } }} Isu */

// ---- template ----
validasiTemplate(template) -> { galat: Isu[], peringatan: Isu[] }     // bagian 2.4 dan 2.9 analisis
templateTampil(template) -> object
//   { skema, kode, versi, nama, instrumen, skala, tindak_lanjut: {aktif, jumlah_tahap},
//     aturan: { ambang_warna_bar_dashboard, per_halaman_dashboard, pembulatan }, tampilan (tanpa pesan_wa_bawaan),
//     pesan_wa_bawaan, placeholder_wa_wajib }
//   Tanpa sumber, sidik_formula, id kolom. Dipakai untuk nir_periode.template_tampil.

// ---- wizard template (C6; dipakai layar Template Laporan di CMS produksi) ----
/**
 * setup: baris hasil tarik-baris dua tabel Setup, kunci = id kolom:
 *   { karakter: Array<Record<kolom_id, nilai>>, rubrik: Array<Record<kolom_id, nilai>> }
 * tabelSetup: template.sumber.tabel_setup
 *   { karakter: { id, kolom: { nama, kode } }, rubrik: { id, kolom: { kode, teks, kode_karakter } } }
 */
instrumenDariSetup(setup, tabelSetup)
  -> { instrumen: { karakter: Array<{ kode, nama, nama_sumber, indikator: Array<{ kode, teks }> }> },
       galat: Isu[], peringatan: Isu[] }
//   Urutan karakter dan indikator = urutan baris tabel Setup. `nama` awal = `nama_sumber`; admin
//   menyunting nama tampil di layar (mis. Resilience -> Resiliensi). Kode ganda, indikator tanpa
//   karakter, karakter tanpa indikator, dan pelanggaran batas analisis 2.9 -> galat.

usulkanPemetaan(struktur, template, opsi?: { template_lama?: object })
  -> { tabel_siswa: { id, nama } | null,
       kolom: { nama: Usulan, kelas: Usulan, jenjang: Usulan, nilai_akhir: Usulan,
                karakter: Record<kode, Usulan>, indikator: Record<kode, Usulan> },
       belum: string[] }                    // peran tanpa usulan, bentuk 'indikator.K2P3'
//   Usulan = { id, judul, dasar: 'id_lama' | 'judul_persis' | 'judul_bawaan' | 'judul_mirip' } | null.
//   struktur = respons struktur-dokumen (6.3). Urutan dasar: id kolom template_lama yang masih ada,
//   lalu judul persis setelah normalisasi, lalu (hanya untuk peran tanpa judul acuan, yaitu template
//   baru) judul bawaan JUDUL_BAWAAN di wizard.js lewat cocokBawaan bila tepat satu kolom cocok:
//   nama (Nama, Nama Siswa, Nama Lengkap, Nama Murid), kelas (Kelas, Rombel), jenjang (Jenjang,
//   Tingkat), nilai_akhir (GRAND PERSEN, Nilai Akhir, Persen Akhir), karakter (TOTAL K1 PERSEN,
//   TOTAL K1, PERSEN K1), indikator (judul berakhir dengan kodenya), lalu kemiripan judul. Satu kolom tidak pernah dipakai
//   untuk dua peran. Admin selalu mengonfirmasi; hasil konfirmasi menjadi template.sumber.kolom.

datasetEkstrem(template)
  -> { dataset,                             // bentuk sama dengan keluaran bangunDataset: satu kelas, satu siswa
       kelengkapan: Kelengkapan,
       tindakLanjut: Record<string, string[]>,
       tautan: string }                     // tautanRapor() dengan token berpola sah, bukan token sungguhan
//   Slot dari DATA diisi panjang maksimum batas analisis 2.9 dengan huruf lebar ('W', 'M'):
//   nama siswa 60, label kelas 80, wali kelas dan kepala sekolah 80, tempat 60, tanggal 40,
//   nama sekolah 120, tiap tahap tindak lanjut 600 karakter x jumlah_tahap. Slot dari TEMPLATE memakai
//   teks terpanjang yang ada di template itu (indikator terpanjang di semua baris perlu perhatian,
//   karakter bernama terpanjang di semua kartu Top). Jumlah perlu perhatian = maks_perlu_perhatian_pdf,
//   Top = top_n, Berita Baik = indikator terpanjang. Sintetis, deterministik, tanpa nama asli.

// ---- sumber ----
bacaCsv(teks: string) -> { judul: string[], baris: Array<Record<string,string>> }   // BOM, CRLF, kutip
bacaMasterTindakLanjut(barisSheet, template) -> { baris: Array<{indikator, kategori, tahap: string[]}>, galat: Isu[] }

/**
 * @typedef Kelengkapan   (C5; satu bentuk untuk jalur xlsx dan cms, sama dengan fixture *.kelengkapan.json jalur cms)
 * { periode: { label: string, tempat: string, tanggal: string, kepala_sekolah: string },
 *   kelas:   Array<{ kunci: string, label: string, wali_kelas: string }> }
 *   `kunci` = kelas_kunci yang sudah dinormalkan (bangunDataset tetap menerapkan kunciKelas, idempoten).
 *   `tanggal` = tanggal tanda tangan berupa teks tampil. Wali kelas apa adanya; gelar diproses
 *   menurut sumber.kelengkapan.nama_orang saat dibaca dari sheet.
 */
bacaKelengkapan(barisSheet, template) -> { kelengkapan: Kelengkapan, galat: Isu[] }
//   Jalur xlsx. periode.label dikosongkan (diisi admin di formulir). Tempat, tanggal, dan kepala
//   sekolah wajib seragam di semua baris; beda -> galat 'kelengkapan_tidak_seragam' dengan label kelas.

/**
 * @typedef SidikTabelAcuan   (C4; bentuk yang sama di Edge Function, SumberDokumen, dan template)
 * { tabel_id: string, nama: string, sha256: string|null, jumlah_baris: number, kolom_ids: string[] }
 *   Dibandingkan lewat tabel_id lalu sha256. `harapan` di template hanya catatan manusia.
 *   sha256 null di template: "berubah" di jalur API, "tidak_diperiksa" di jalur CSV, sampai wizard
 *   merekam sidik (6.3); aktivasi template wajib didahului perekaman itu (2.1).
 *
 * @typedef SumberDokumen
 * { petunjuk_jenjang: string,                 // judul dokumen Superhuman atau nama berkas CSV
 *   kunci_kolom: 'id' | 'judul',             // 'id' untuk jalur API, 'judul' untuk CSV
 *   kolom: Array<{ id?: string, judul: string }>,
 *   baris: Array<Record<string, string|number|boolean|null|Array<string|number>>>,
 *   sidik?: { kolom: Record<kolom_id, string|null>, tabel_acuan: SidikTabelAcuan[] } | null,
 *   ditarik_pada: string }
 *
 * @typedef Sumber
 * { jalur: 'superhuman' | 'csv',
 *   dokumen: SumberDokumen[],
 *   kelengkapan: Kelengkapan }
 */
validasiPenarikan(sumberTanpaBaris, template)
  -> { galat: Isu[], peringatan: Isu[],
       dokumen: Array<{ petunjuk_jenjang, jenjang: string|null, kolom_dipakai: string[] }>,
       sidik: Record<string, 'cocok'|'berubah'|'tidak_diperiksa'> }
//   Kunci `sidik`: peran kolom ('nilai_akhir', 'karakter.K1', 'indikator.K1P1') dan
//   'tabel_acuan.<tabel_id>'. Dipanggil SEBELUM tarik-baris (kolom ada, jenjang terbaca, sidik
//   dibandingkan) dan diulang di dalam bangunDataset. sumberTanpaBaris = Sumber dengan baris boleh kosong.

bangunDataset(sumber: Sumber, template, opsi: { sekolah_nama: string })
  -> { periode: object,      // analisis 1.3 tanpa status, ditambah sidik_formula_hasil; label dari sumber.kelengkapan.periode.label
       kelas: object[],      // analisis 1.2; label dan wali_kelas dari sumber.kelengkapan.kelas
       siswa: object[],      // analisis 1.1 dengan murid_id = null, termasuk urutan_karakter (C2) dan bendera C8
       validasi: { galat: Isu[], peringatan: Isu[] } }
//   urutan_karakter (C2): SEMUA kode karakter instrumen, urut nilai karakter turun (R8), seri dipecah
//   urutan instrumen, karakter bernilai null di akhir menurut urutan instrumen. top_karakter selalu
//   sama dengan awalan urutan_karakter yang bernilai, dipotong top_n.

// ---- identitas ----
kunciNama(teks) -> string
kunciKelas(teks, aturanKelas) -> string
/**
 * registri: { ada_periode_terbit: boolean,
 *             murid: Array<{ id, kunci_nama, nama, aktif, kelas_terakhir: string|null, punya_periode: boolean }>,
 *             alias: Array<{ murid_id, kunci_nama }> }
 *   CMS hanya membaca murid yang punya baris nir_siswa_periode; punya_periode tetap dibawa sebagai penjaga.
 */
cocokkanIdentitas(siswa, registri, opsi?: { ambang_mirip?: number })
  -> { cocok: Array<{ kunci_sumber, murid_id, cara: 'persis'|'alias'|'pindah_kelas' }>,
       antrian: Array<{ kunci_sumber, nama, kelas_kunci,
                        usulan: Array<{ murid_id, nama, kelas_terakhir, skor }> }>,   // usulan boleh []
       baru: Array<{ kunci_sumber }>,
       peringatan: Isu[] }       // pindah_kelas, murid_tidak_muncul, murid_nonaktif_muncul
//   Aturan (tahan putus, C3):
//   1. Kandidat = murid dengan punya_periode true beserta aliasnya. Murid yatim tidak pernah jadi kandidat.
//   2. Tepat satu kandidat dengan kunci_nama persis (murid atau alias) dan kunci_nama itu muncul sekali
//      di dataset -> cocok otomatis. Kelas berbeda dari kelas_terakhir -> cara 'pindah_kelas' + peringatan (A7).
//   3. Lebih dari satu kandidat persis, atau kunci_nama muncul lebih dari sekali di dataset -> antrian.
//   4. Tanpa kandidat persis, ada kandidat mirip (skor >= ambang_mirip) -> antrian dengan usulan urut skor.
//   5. Tanpa kandidat sama sekali: bila !ada_periode_terbit -> baru; bila ada periode terbit -> antrian
//      dengan usulan [] (diputuskan admin, bisa lewat aksi massal).
//   6. Murid nonaktif yang cocok tetap cocok, dengan peringatan murid_nonaktif_muncul:<murid_id>.
keputusanBaruMassal(hasilCocok) -> Array<{ kunci_sumber, murid_id: null }>
//   Aksi massal "Jadikan siswa baru": semua butir antrian yang usulan-nya kosong. Tidak menyentuh
//   butir berusulan.
terapkanKeputusan(hasilCocok, keputusan: Array<{ kunci_sumber, murid_id: string|null }>, buatId = () => crypto.randomUUID())
  -> { peta: Record<kunci_sumber, murid_id>,
       murid_baru: Array<{ id, kunci_nama, nama }>,
       alias_baru: Array<{ murid_id, kunci_nama, cara }>,
       sisa_antrian: number }               // simpan draf hanya bila 0

// ---- tulis ----
siapkanTulis(dataset, hasilKeputusan, konteks: { kelengkapan: Kelengkapan, kelas_lama?: Record<kelas_kunci, id> })
  -> { periode_admin: [object], kelas: object[], murid_baru: object[], murid_ubah_nama: object[],
       alias: object[], siswa_periode: object[] }
//   Tiap kunci keluaran = p_baris untuk nir_simpan_draf_batch dengan p_jenis yang sama namanya (C1).
//   Baris TIDAK membawa periode_id, school_id, atau muat_id (diisi fungsi dari muat_id).
//   kelas[].id dari kelas_lama bila kelas_kunci sudah ada di periode itu, selain itu crypto.randomUUID();
//   siswa_periode[].kelas_id merujuk id itu. Mengirim id baru untuk kelas_kunci lama ditolak
//   nir:kunci_berubah. periode_admin[0].kelengkapan = konteks.kelengkapan.

// ---- tampil (dipakai rapor, dashboard, PDF; tidak menghitung angka baru) ----
formatPersen(n, aturanPembulatan) -> string           // '83,62%'
isiLabel(label, nilai: Record<string, string|number>) -> string   // {n}, {x}, {sapaan}, ...
kalimatBeritaBaik(siswa, templateTampil) -> string
pesanWhatsApp(isiTemplate, { nama, tautan }, wajib: string[] = templateTampil.placeholder_wa_wajib)
  -> { ok: true, teks, url }
   | { ok: false, kode: 'placeholder_hilang', hilang: string[] }   // urut PLACEHOLDER_WA
   | { ok: false, kode: 'terlalu_panjang' }
//   C9: daftar wajib dibaca dari template; '[LINK_LAPORAN]' selalu wajib walau tidak tercantum.
//   K27: replaceAll dengan fungsi pengganti, encodeURIComponent sekali, awalan https://wa.me/?text=
namaBerkasAman(teks, cadangan) -> string               // K28; daftar putih C10

// ---- kontrak bersama (lib/kontrak.js) ----
POLA_TOKEN = /^[A-Za-z0-9_-]{22}$/
KUNCI_DATA_PUBLIK = ['nama', 'nilai_akhir_persen', 'karakter', 'indikator', 'top_karakter',
  'urutan_karakter', 'karakter_tercapai', 'total_karakter', 'indikator_tercapai', 'total_indikator',
  'perlu_perhatian', 'berita_baik', 'penilaian_belum_lengkap', 'tindak_lanjut']
PLACEHOLDER_WA = ['[NAMA_SISWA]', '[LINK_LAPORAN]']
KODE_GALAT_PUBLIK = ['tidak_berlaku', 'batas_laju']
VERSI_RAPOR_PUBLIK = 1

// ---- pratinjau (lib/pratinjau.js; dipakai CMS produksi dan uji, bukan pengisi tiruan pratinjau dev; tanpa impor fixture) ----
bentukRaporPublik(dataset, kunci_sumber, master, { token, kelengkapan, periodeLain? }) -> RaporPublik
```

Fixture `*.hasil.json` wajib memuat `urutan_karakter` per siswa (C2). Kunci fixture yang bukan bagian kontrak dataset berada di bagian `tampil` terpisah (C11, milik nir-mesin), bukan di `siswa[]`.

`kunci_sumber`, `murid_id`, `pdf_ditahan`, dan `alasan_tahan` disimpan sebagai kolom `nir_siswa_periode`; `siapkanTulis` membuangnya dari `data`.

### 9.2 Bentuk `RaporPublik` (keluaran `nir_rapor_publik`, dibaca `nir-ui-rapor`)

```ts
type RaporPublik =
  | { ok: false; kode: 'tidak_berlaku' | 'batas_laju' }
  | {
      ok: true;
      versi: 1;
      murid: { nama: string };
      periode: Array<{                       // terbaru dulu
        id: string; kode: string; label: string; tanggal_acuan: string;
        tempat: string; tanggal: string; kepala_sekolah: string;   // kelengkapan periode (C5)
        sekolah: { nama: string; logo_url: string | null };
        kelas: { label: string; wali_kelas: string };
        template: TemplateTampil;            // tanpa pesan_wa_bawaan
        siswa: {
          nama: string; nilai_akhir_persen: number | null;
          karakter: Array<{ kode: string; persen: number | null; jumlah_indikator: number; jumlah_dinilai: number; tercapai: boolean }>;
          indikator: Array<{ kode: string; karakter: string; persen: number | null; kategori: string; tercapai: boolean; perlu_perhatian: boolean; belum_dinilai: boolean }>;
          top_karakter: string[];
          urutan_karakter: string[];         // C2: semua kode karakter, urut R8; dipakai urutan kartu di web
          karakter_tercapai: number; total_karakter: number;
          indikator_tercapai: number; total_indikator: number;
          perlu_perhatian: string[]; berita_baik: string | null; penilaian_belum_lengkap: boolean;
          tindak_lanjut: Array<{ indikator: string; kategori: string }>;
        };
        tindak_lanjut: Record<string /* 'K1P1|kadang' */, string[] /* teks tahap */>;
      }>;
    };
```

Kunci `tindak_lanjut` siswa yang tidak punya entri di peta `tindak_lanjut` periode tidak ditampilkan kartunya (hanya bisa terjadi bila master diganti statusnya setelah terbit). Semua label, nama karakter, teks indikator, warna kategori, dan jumlah tahap dibaca dari `template`; komponen tidak memuat angka 4, 16, 80, 75, 3, atau nama karakter. Warna kategori memakai kode token (`hijau`, `merah`, `ungu`, `abu`) yang dipetakan ke custom property modul; nilai di luar daftar itu jatuh ke `abu` (K26).

### 9.3 Template tampil (`TemplateTampil`)

Keluaran `templateTampil(template)` (9.1). Satu bentuk untuk rapor web, dashboard, dan PDF.

### 9.4 Data dashboard wali kelas (dibaca `nir-ui-rapor` lewat RLS)

Query ditulis dengan daftar kolom (K17):

```js
supabase.from("nir_periode")
  .select("id, kode, label, tanggal_acuan, template_kode, template_tampil, identitas, tempat, tanggal, kepala_sekolah")
  .order("tanggal_acuan", { ascending: false });

supabase.from("nir_kelas")
  .select("id, periode_id, kelas_kunci, jenjang, label, urutan, wali_kelas_nama, ringkasan")
  .eq("periode_id", periodeId).order("urutan");

// nir_murid ter-embed hanya bila periode terbit terbaru murid itu ada di kelas akun ini (C14);
// selain itu nir_murid bernilai null. Nama tampil dibaca dari data.nama, bukan dari nir_murid.
supabase.from("nir_siswa_periode")
  .select("murid_id, kelas_id, no, data, pdf_ditahan, alasan_tahan, nir_murid(token, aktif)")
  .eq("kelas_id", kelasId).order("no");

supabase.from("nir_tindak_lanjut")
  .select("template_kode, school_id, indikator, kategori, tahap")
  .eq("status", "disetujui").eq("template_kode", templateKode);

supabase.from("nir_template_wa").select("isi, diperbarui_pada").maybeSingle();
supabase.from("nir_template_wa").upsert({ profile_id: session.user_id, isi });

supabase.rpc("nir_ganti_token", { p_murid: muridId });
```

Hook `useNirWalas(session, { periodeId, kelasId })` (di `pages/nir/walas/`) menyusun:

```ts
type DashboardWalas = {
  periode: Array<{ id; kode; label; tanggal_acuan; template_kode; template: TemplateTampil; identitas;
                   tempat; tanggal; kepala_sekolah }>;
  periodeAktif: string;
  kelas: Array<{ id; kelas_kunci; label; wali_kelas_nama; ringkasan: RingkasanKelas }>;
  kelasAktif: string;
  siswa: Array<{ murid_id; no; nama /* data.nama */;
                 token: string | null;      // null = tautan dipegang wali kelas periode terbaru (C14)
                 aktif: boolean | null;
                 pdf_ditahan; alasan_tahan; data: DataSiswa /* 1.1 analisis */ }>;
  jumlahPdf: number;                        // C15: siswa dengan pdf_ditahan = false DAN token tidak null
  jumlahPdfDitahan: number;                 // C15: siswa dengan pdf_ditahan = true
  tindakLanjut: Record<string, string[]>;   // 'indikator|kategori' -> tahap (sekolah dulu, lalu umum)
  templateWa: string;                       // baris miliknya, atau template.pesan_wa_bawaan
};
```

Ringkasan kelas, badge, warna bar (bendera C8), dan rata-rata dibaca dari `ringkasan` dan `data`, tidak dihitung ulang. Pengecualian yang disengaja (C15): jumlah PDF dan jumlah PDF ditahan dihitung saat tampil dari kolom `pdf_ditahan` baris yang sudah dimuat, bukan dari `ringkasan.jumlah_pdf`/`jumlah_pdf_ditahan`, karena admin boleh mengubah tahan PDF setelah terbit sedangkan ringkasan terkunci. Ini menghitung baris, bukan menurunkan nilai. Siswa yang `token`-nya null tidak punya tombol bagikan, QR, maupun PDF, dan tidak masuk Download All; barisnya memberi keterangan bahwa tautan dipegang wali kelas periode terbaru. Saringan, cari, dan halaman 20 baris (`template.aturan.per_halaman_dashboard`) dikerjakan di React atas data yang sudah dimuat.

### 9.5 PDF, QR, ZIP (`web/src/pages/nir/pdf/`, milik `nir-pdf-qr`)

```js
buatPdfSiswa({
  template: TemplateTampil,
  periode: { label, tempat, tanggal, kepala_sekolah, identitas: { sekolah_nama, logo_url } },   // C5
  kelas: { label, wali_kelas_nama },
  siswa: { nama, data },                 // data = DataSiswa
  tindakLanjut: Record<string, string[]>,
  tautan: string,                        // dari tautanRapor(token)
  logo?: Uint8Array | null,
}) -> Promise<{ pdf: Uint8Array, luber: string[] }>   // C6; satu halaman A4, vektor

matriksQr(teks) -> boolean[][]           // dipakai PDF (persegi vektor) dan web (SVG <rect>)
buatZip(entri: Array<{ nama: string, isi: Uint8Array }>) -> Promise<Blob>   // tanpa kompresi untuk PDF
namaBerkasPdf(template, { nama, kelas_label, periode_label }) -> string    // memakai namaBerkasAman
```

- **`luber` (C6)**: daftar id slot yang teksnya tidak muat di kotak yang disediakan dan terpaksa dipotong atau diperkecil di bawah ukuran minimum. Id slot tetap dan bisa diuji: `nama`, `kelas`, `sekolah`, `wali_kelas`, `kepala_sekolah`, `tempat_tanggal`, `top.<i>`, `perlu_perhatian.<i>`, `berita_baik`, `tindak_lanjut.<indikator>|<kategori>.<tahap>`. PDF tetap dibuat walau `luber` tidak kosong (teks dipotong dengan elipsis, tidak pernah menimpa kotak lain). Di CMS: uji ekstrem memblokir aktivasi template bila `luber` tidak kosong (8.3), dan pratinjau periode menampilkan jumlah siswa ber-`luber`. Di dashboard wali kelas `luber` tidak ditampilkan.
- Siswa `pdf_ditahan` tidak dibuatkan PDF dan tidak masuk Download All; tombol unduh menampilkan label `pdf_ditahan`.
- Download All membuat PDF satu per satu (antrian, bukan paralel penuh) supaya ponsel wali kelas tidak kehabisan memori, lalu satu ZIP.
- Logo (K26): hanya diambil bila `logoAman(identitas.logo_url)` benar, yaitu `https` dan berawalan `${VITE_SUPABASE_URL}/storage/v1/object/public/school-logos/`. Bila tidak lolos atau gagal diambil, PDF tetap dibuat tanpa logo.

### 9.6 Pembagian berkas

Sama dengan bagian 4 rencana induk, ditambah:

| Berkas | Pemilik |
|---|---|
| `web/src/pages/nir/lib/kontrak.js`, `lib/pratinjau.js` | nir-mesin |
| `web/src/pages/nir/bersama/tautan.js`, `bersama/supabaseTiruan.js`, `bersama/ikonMaterial.js` | nir-ui-rapor |
| `web/src/pages/nir/lib/superhuman/sidik.js`, `sidik.vektor.json` | nir-integrasi-superhuman |
| `web/src/pages/nir/lib/superhuman/tiruan.js`, `lib/superhuman/__rekaman__/` (rekaman untuk uji adaptor, bukan pratinjau) | nir-integrasi-superhuman |
| `web/src/pages/nir/bersama/semaiTiruan.js`, `bersama/SemaiPreview.js`, `bersama/bundleDev.js`, `bersama/masterPratinjau.js` | nir-ui-rapor |
| `web/src/pages/admin/screens/nir/NirCmsPreview.jsx` | nir-cms |
| Uji header `/r/` di `vercel.json` dan `.htaccess` | orkestrator (`web/scripts/nir/rute.test.js`) |
| `web/scripts/nir/viteNirBundle.js` (plugin dev C7) | nir-mesin |
| Pendaftaran plugin di `web/vite.config.js` | orkestrator |
| `logoAman` di `web/src/pages/nir/bersama/tautan.js` | nir-ui-rapor (dipakai juga nir-pdf-qr) |

---

## 10. Urutan migration dan pembatalan

Semua dijalankan di SQL Editor, berurutan, masing-masing aman dijalankan ulang (`if not exists`, `create or replace`, `drop policy if exists`).

| Urutan | Berkas | Isi |
|---|---|---|
| 1 | `supabase/migrations/20261216100000_nir_tabel.sql` | `pgcrypto`, entitlement `nir`, `nir_rahasia`, `nir_token_baru`, `nir_hmac`, `nir_tahap_sah`, tiga belas tabel (termasuk `nir_laju_klien`), indeks, trigger `nir_sentuh`, `nir_template_jaga`, `nir_periode_jaga`, `nir_murid_isi_token`, `nir_jaga_terbit`, `nir_tl_jaga` |
| 2 | `supabase/migrations/20261216110000_nir_rls.sql` | `nir_boleh_kelola`, helper `nir_*_saya`, `enable row level security`, revoke, grant, policy |
| 3 | `supabase/migrations/20261216120000_nir_fungsi.sql` | `nir_klien`, `nir_jenis`, `nir_larik_teks`, `nir_pilih_kunci`, `nir_template_publik`, `nir_data_publik`, `nir_rapor_publik`, `nir_ganti_token`, `nir_saya`, fungsi admin termasuk `nir_simpan_draf_batch`, revoke/grant execute |

Ketiganya dijalankan dalam satu sesi, berurutan. Supaya tidak ada jendela waktu ketika tabel baru terbuka lewat grant bawaan Supabase, migration 1 langsung memasang `enable row level security` dan `revoke all ... from anon, authenticated` pada setiap tabel tepat setelah tabel dibuat. Bila sesi berhenti setelah migration 1, tabel tertutup untuk semua pengguna API (aman, tetapi modul belum bisa dipakai). Migration 2 mengulang langkah itu (idempoten) lalu memberi grant dan policy.

Tidak ada data sekolah atau akun yang ditanam lewat migration. `nir_sekolah`, template, dan periode diisi dari CMS.

Uji statis `web/scripts/nir/migration.test.js` (milik nir-database) membaca ketiga berkas dan memeriksa: setiap `security definer` punya `set search_path` dan pasangan `revoke ... from public`; satu-satunya `grant execute ... to anon` adalah `nir_rapor_publik`; tidak ada `to anon` pada policy; tidak ada `create view` dan `materialized`; setiap `create table public.nir_` punya `enable row level security`; `KUNCI_DATA_PUBLIK` dari `lib/kontrak.js` muncul di `nir_data_publik` dan tidak ada kunci lain (termasuk `urutan_karakter`); pola token sama dengan `POLA_TOKEN`. Tambahan Gerbang 1: tidak ada pemanggilan fungsi `public.` di dalam `check (...)` (C16); setiap placeholder di `PLACEHOLDER_WA` muncul di constraint `nir_template_wa` dan `nir_template` (C9); `nir_klien` tidak menyebut `x-forwarded-for` maupun `x-real-ip` (K05); tidak ada pembatas di depan pencarian (tidak ada `return` dan tidak ada pembacaan `nir_laju_klien` sebelum `from public.nir_murid m`), syarat 20 gagal per klien dibaca tepat di satu tempat, yaitu `v_tahan` di cabang token tidak ditemukan, berlaku untuk klien berkepala IP maupun ember bersama, dan diputuskan sebelum penghitung di-upsert (uji mutasi "lapis 1 hanya untuk token tidak ditemukan"); tidak ada `grant insert` ke `authenticated` pada `nir_kelas`, `nir_murid`, `nir_murid_alias`, `nir_siswa_periode`, `nir_periode_admin` (C1); `nir_ganti_token` dan policy `nir_murid_walas` sama-sama memakai `nir_murid_saya` (C14).

### 10.1 Pembatalan (`docs/nir/rollback.sql`, milik nir-database)

Urutan (sama dengan `rollback.sql`; tabel dihapus SEBELUM fungsi, karena policy yang memanggil helper `nir_*_saya`/`nir_boleh_kelola` dan trigger yang memanggil fungsi trigger ikut terhapus bersama tabelnya, sedangkan bila fungsi dihapus lebih dulu Postgres menolak karena masih dipakai):

1. Catat akun wali kelas yang dibuat modul ini sebelum tabel dihapus:
   `select (v ->> 'profile_id')::uuid as profile_id, v ->> 'username' as username from public.nir_sekolah s, jsonb_each(s.wali_kelas) e(k, v);`
   Hapus akun itu lewat Admin CMS > Pengguna atau `create-user` `{ delete_user_ids }` bila memang ingin dibuang. Akun tidak terhapus otomatis. Karena D4 memakai ulang akun lama yang username-nya sama, daftar ini bisa memuat akun yang sudah ada sebelum modul `nir`; periksa tanggal pembuatan akun (`auth.users.created_at`) dan modul lain sekolah itu sebelum menghapus. Menghapus tabel `nir` tidak mencabut akses akun ini ke modul lain: akun baru tetap WaliKelas sekolah itu dan tetap membaca tabel golongan (b) dan (c) di RA2 (`pa_lembaga`, `karakter_aspek_config`, `karakter_indikator_config`, ditambah policy produksi yang belum diketahui) sampai akunnya dihapus. Akun yang cakupannya hanya berisi nilai berawalan `nir:` adalah akun buatan modul ini dan aman dihapus bila tidak dipakai lagi.
2. `delete from public.school_modules where modul = 'nir';`
3. Hapus tabel mengikuti arah foreign key, tanpa `cascade` supaya tidak ikut menjatuhkan objek modul lain: `nir_laju_klien`, `nir_akses_log`, `nir_template_wa`, `nir_siswa_periode`, `nir_murid_alias`, `nir_kelas`, `nir_periode_admin`, `nir_periode`, `nir_tindak_lanjut`, `nir_murid`, `nir_sekolah`, `nir_template`, `nir_rahasia`.
4. Hapus fungsi (sesudah tabel, `drop function if exists` tanpa `cascade`): `nir_rapor_publik`, `nir_ganti_token`, `nir_saya`, fungsi admin (termasuk `nir_simpan_draf_batch`, `nir_penghalang_terbit`, `nir_tindak_lanjut_tinjauan`), helper `nir_*_saya`, `nir_boleh_kelola`, internal (`nir_data_publik`, `nir_template_publik`, `nir_pilih_kunci`, `nir_larik_teks`, `nir_jenis`, `nir_klien`, `nir_hmac`, `nir_token_baru`, `nir_tahap_sah`), lalu fungsi trigger (triggernya sudah ikut terhapus bersama tabel).
5. Pasang ulang `school_modules_modul_check` tanpa `'nir'` dengan blok `do $$` yang sama seperti bagian 2.0.

Pembatalan sebagian (hanya fungsi publik dimatikan, mis. saat insiden): `revoke execute on function public.nir_rapor_publik(text) from anon, authenticated;`. Semua tautan langsung menampilkan galat jaringan di halaman; pulihkan dengan grant ulang. Cara yang lebih halus per sekolah: matikan `school_modules` `nir` sekolah itu (tautan menjawab `tidak_berlaku`, wali kelas kehilangan akses).

---

## 11. Dependensi baru

Semua dimuat lazy di jalur yang membutuhkannya. Rute `/r/` hanya memuat React, klien Supabase yang sudah ada, dan font Archivo; tanpa pustaka PDF, QR, atau ZIP.

| Kebutuhan | Pilihan | Lisensi | Alasan | Yang ditolak |
|---|---|---|---|---|
| Font | `@fontsource/archivo` 5.3.1, berat 400, 500, 600 (tanpa 700; sama dengan `bersama/font.js` dan `pdf/fontPdf.js`), subset latin | OFL-1.1 | Pengecualian font yang sudah dikunci. Berkas WOFF2 untuk web, diimpor hanya dari CSS modul nir sehingga tidak masuk bundle shell lain. Subset latin memuat `’` dan huruf Indonesia. | Google Fonts CDN (K11: tanpa pihak ketiga di `/r/`) |
| Font di PDF | Google Sans Flex statis (`@fontsource/google-sans-flex/files/google-sans-flex-latin-<berat>-normal.woff`, sejak 2026-12-17; sebelumnya `.../files/archivo-latin-<berat>-normal.woff`, diambil lewat `?url`) | OFL-1.1 | Satu sumber font untuk web dan PDF. `nir-pdf-qr` wajib memastikan fontkit membaca WOFF dan melakukan subset; bila tidak, cadangannya berkas TTF statis Archivo dari repositori resmi Google Fonts, disimpan di `pages/nir/pdf/font/` beserta `OFL.txt`. | woff2 di bundle `4_kode/aset/font` (ada di folder gitignored, tidak bisa dipakai build) |
| PDF di browser | `pdf-lib` + `@pdf-lib/fontkit` | MIT, MIT | Keluaran vektor (teks bisa dipilih dan tajam saat dicetak), font kustom dengan subset sehingga 35 PDF tetap kecil, gambar logo PNG/JPEG, dan path SVG untuk ikon. Tata letak ditulis manual, yang masuk akal karena PDF satu halaman dengan batas isi dikunci mesin (analisis 2.9). Diukur `nir-pdf-qr` setelah dipasang: ukuran chunk dan ukuran PDF per siswa. | `jspdf` (MIT; font kustom lewat konversi TTF ke base64 dan subset tidak sekuat fontkit, tata letak tetap manual); `@react-pdf/renderer` (MIT; tata letak otomatis tetapi chunk jauh lebih besar, mesin layout kedua untuk dirawat, dan WOFF2 tidak didukung); `html2canvas` + `jspdf` (raster: teks buram, berkas besar, tidak bisa dipilih); `window.print()` (vektor, tetapi tidak bisa menghasilkan berkas untuk ZIP) |
| QR | `qrcode-generator` | MIT | Tanpa dependensi, API matriks (`isDark(r, c)`), sehingga QR digambar sebagai persegi vektor di PDF dan `<rect>` SVG di React tanpa data URL dan tanpa `innerHTML`. Tingkat koreksi M. | `qrcode` (MIT; membawa dependensi CLI dan PNG yang tidak dipakai); API QR daring (K11) |
| ZIP | `fflate` | MIT | Kecil, cepat, bisa menyimpan tanpa kompresi (`level: 0`, PDF sudah terkompresi), menghasilkan `Uint8Array` yang langsung jadi `Blob`. | `jszip` (lisensi ganda MIT/GPL-3, lebih besar; salinan di dalam `exceljs` tidak bisa dipakai ulang karena dibundel di dalam build browser exceljs) |
| Ikon | tanpa paket: path `d` dari Material Icons varian Filled disalin ke `pages/nir/bersama/ikonMaterial.js` beserta catatan lisensi | Apache-2.0 | Hanya belasan ikon; dipakai di SVG React dan `drawSvgPath` PDF dari data yang sama. Pola sama dengan `ikonData.js` di prototipe Proteksi. | paket SVG utuh (ratusan berkas untuk belasan ikon); font ikon dari CDN (K11) |
| Excel PIN | `exceljs` (sudah ada) | MIT | Sudah dipakai modul sw; dimuat saat tombol ditekan. | - |

Versi terpasang (dikunci persis di `web/package.json`, tanpa `^`): `pdf-lib` 1.17.1, `@pdf-lib/fontkit` 1.1.1, `fflate` 0.8.4, `qrcode-generator` 2.0.4, `@fontsource/archivo` 5.3.1. `npm audit --omit=dev` sesudah pemasangan: 0 kerentanan.

Dependensi transitif runtime yang ikut masuk lewat `pdf-lib` dan `@pdf-lib/fontkit` (diperiksa dengan `npm ls --all` dan kolom `license` di `package.json` tiap paket, 17 Desember 2026). `fflate`, `qrcode-generator`, dan `@fontsource/archivo` tidak punya dependensi.

| Paket | Versi | Lisensi | Ditarik oleh | Catatan |
|---|---|---|---|---|
| `@pdf-lib/standard-fonts` | 1.0.0 | MIT | `pdf-lib` | baru di lockfile |
| `@pdf-lib/upng` | 1.0.1 | MIT | `pdf-lib` | baru di lockfile |
| `tslib` | 1.14.1 | 0BSD | `pdf-lib` (salinan bersarang di `node_modules/pdf-lib/node_modules/tslib`) | baru di lockfile; yang dipakai bundle PDF |
| `pako` | 1.0.11 | MIT AND Zlib | `pdf-lib`, `@pdf-lib/fontkit`, `@pdf-lib/standard-fonts`, `@pdf-lib/upng` | sudah ada sebelumnya lewat `exceljs` > `jszip`; dipakai bersama (deduped) |
| `tslib` | 2.8.1 | 0BSD | tidak dipakai jalur nir | sudah ada sebelumnya lewat `@supabase/*`; disebut supaya tidak tertukar dengan 1.14.1 |

Zlib dan 0BSD adalah lisensi permisif tanpa syarat copyleft (0BSD bahkan tanpa kewajiban mencantumkan pemberitahuan; Zlib hanya mensyaratkan asal perangkat lunak tidak disalahakui, versi ubahan ditandai, dan pemberitahuan tidak dihapus dari distribusi kode sumber; bundle hasil build tidak terkena syarat terakhir). Keduanya diterima K34 sejak 17 Desember 2026. Bila versi `pdf-lib` naik, ulangi `npm ls pdf-lib @pdf-lib/fontkit --all` dan perbarui tabel ini.

Catatan: rilis terakhir `pdf-lib` sudah lama; bila `npm audit` atau pemeriksaan menemukan masalah, fork yang masih dirawat dengan API sama (`@cantoo/pdf-lib`, MIT) adalah pengganti langsung.

---

## 12. Peta kontrol keamanan ke rancangan

| Kontrol | Dipenuhi oleh |
|---|---|
| K01 | `nir_token_baru` (16 byte, base64url 22), indeks unik, check pola (2.6, 4.1) |
| K02 | `tautanRapor` satu-satunya pembentuk URL (5) |
| K03 | trigger token, grant tanpa kolom token, `nir_ganti_token(p_murid)` (2.6, 3.2, 4.2) |
| K04 | `nir_rapor_publik` memeriksa `aktif`, modul, periode terbit; token lama tidak disimpan (4.1) |
| K05 | tiga lapis, tanpa pembatas di depan pencarian sehingga token sah selalu dilayani: 20 gagal/15 menit per klien HMAC dari `nir_laju_klien`, sesudah pencarian dan hanya untuk token tidak ditemukan (temuan CGNAT); 500 gagal/10 menit global atau 20/15 menit di ember bersama, juga hanya untuk token tidak ditemukan; 60 pembukaan sah/15 menit per (murid, klien), tanda `murid_ramai` lintas klien; pencatatan `buka_ok` berhenti di 300 baris per murid per 15 menit (rapor tetap dikirim). Klien dari `cf-connecting-ip` yang lolos cast `inet` (IPv6 per /64), selain itu ember `tanpa-ip`; tanpa `x-forwarded-for` dan `x-real-ip` (2.11, 2.11a, 4.1) |
| K06 | satu query pencarian, dua kode gagal (4.1) |
| K07 | `nir_data_publik` allowlist, template tanpa pesan WA, tanpa badge, tanpa id akun (4.1) |
| K08 | tanpa parameter periode; RPC POST (A10, 4.1) |
| K09 sampai K12 | header di `vercel.json` dan `.htaccess`, meta dari `RuteRapor`, tanpa formulir dan penyimpanan; tautan keluar `rel="noopener noreferrer"` dengan uji statis (8.1) |
| K13 | `nir_kelas.walas_profile_id` + `profiles.peran/school_id` + modul aktif di `nir_kelas_saya` (3.1) |
| K14 | revoke dari anon dan authenticated, tanpa view (3.2) |
| K15 | `(select ...)` dan helper set; `nir_boleh_kelola` ber-search_path tetap (3.1) |
| K16 | semua policy wali kelas lewat periode terbit; template dan periode admin admin-only (3.3) |
| K17 | tabel admin-only dengan grant tingkat tabel; grant per kolom di tabel yang dibaca wali kelas, termasuk `kunci_sumber`, `kunci_nama`, `walas_kunci` baris kelasnya (penyimpangan D); query berkolom (3.2, 9.4) |
| K18 | policy tulis wali kelas hanya `nir_template_wa` (3.3) |
| K19 | `nir_ganti_token` dan baca token memakai satu helper `nir_murid_saya` (periode terbit terbaru, C14), mencatat log (3.1, 4.2) |
| K20 | aturan fungsi (4), pengecualian tunggal `nir_boleh_kelola` (A7); tanpa fungsi di CHECK (A12) |
| K21, K22, K24 | Edge Function (6) |
| K23 | peran dari `profiles`, CORS disalin inline dari `create-user` dengan daftar origin yang sama dan uji pembanding (6.1, penyimpangan D) |
| K25, K27, K28 | kontrak `pesanWhatsApp` (placeholder wajib dari template, C9), constraint placeholder, `namaBerkasAman`, PDF tanpa HTML (2.10, 9.1, 9.5) |
| K26 | warna kategori dari daftar token; `logo_url` hanya `https` dari bucket `school-logos` proyek, disaring di `nir_mulai_draf` dan `logoAman` (4.4, 8.1, 9.5) |
| K29 sampai K31 | plugin Vite `apply: 'serve'` dengan loopback dan akar tetap, fixture sintetis, pemindaian `dist/` (8.4, C7) |
| K32 | kolom log tanpa nama dan token, log Edge Function hanya kode dan jumlah (2.11, 6.2) |
| K33 | PIN dari `create-user`, Excel sekali di browser dengan peringatan rahasia di layar dan di berkas, Reset PIN, pesan login seragam (7.3) |
| K34 | tabel dependensi (11) |

---

## 13. Risiko tersisa dan keputusan pemilik produk

### 13.1 Risiko tersisa

| # | Risiko | Penanganan sekarang |
|---|---|---|
| RA1 | Bentuk API Superhuman belum diuji dengan token sungguhan; teks formula dari API bisa berbeda dari arsip, sehingga sidik di template Telkom tidak cocok. | Sidik ditangkap ulang lewat `sidik-formula` saat koneksi pertama (6.3); jalur CSV tetap jalan tanpa API. |
| RA2 | Akun WaliKelas yang dibuat alur terbit adalah akun FIR biasa, jadi policy modul lain berlaku untuknya lewat PostgREST walau akun itu dibuat hanya untuk rapor `nir`. Tiga golongan (diperiksa di repo 2026-12-16): (a) saringan `my_school_id()` + `kelas_id`/`kelas`/`scope_id = any(my_cakupan())`: `karakter_skor`, `karakter_skor_indikator`, `karakter_pernyataan_ortu`, `mi_hasil`, `tindak_lanjut`, `briefing`, `pa_siswa`, `pa_esai` (migration `20260828100000` baris 69-131, 146-148, 163-165; `20260711100000` baris 109-117; `20260801110000` baris 14-35; `20260807100000` baris 21-47); (b) semua WaliKelas sekolah itu tanpa saringan kelas: `pa_lembaga` (angka agregat lembaga, tanpa baris per anak); (c) semua akun sekolah itu, role `public`, hanya `school_id`: `karakter_aspek_config`, `karakter_indikator_config` (konfigurasi, tanpa data siswa). Policy baca `mi_input`, `karakter_summary`, dan baca sendiri `schools`/`school_modules`/`profiles` tidak ada di migration, jadi bentuknya di produksi belum diketahui. | Golongan (a) ditutup lewat cakupan berawalan `nir:` untuk akun baru (A3, 7.3 langkah 3), sehingga `= any(my_cakupan())` tidak pernah cocok dengan kelas modul lain. Akun lama yang dipakai ulang (D4) tetap dengan cakupannya sendiri; aksesnya ke modul lain memang sudah ada sebelum `nir`. Golongan (b) dan (c) tidak tertutup tanpa mengubah policy modul lain, yang di luar cakupan modul ini; isinya agregat dan konfigurasi. Runbook (`docs/nir/runbook-pemasangan.md` langkah V5) memuat daftar tabel ini dan langkah sebelum terbit pertama tiap sekolah: periksa `school_modules` sekolah itu, lalu periksa di produksi (`select polname, pg_get_expr(polqual, polrelid) from pg_policy where polrelid in ('public.mi_input'::regclass, 'public.karakter_summary'::regclass, 'public.schools'::regclass, 'public.school_modules'::regclass, 'public.profiles'::regclass)`) apakah ada policy yang memberi WaliKelas baris tanpa saringan kelas atau memperlakukan cakupan kosong sebagai seluruh sekolah. Wajib dicek untuk SMA Telkom Bandung. |
| RA3 | Batas global 500 gagal per 10 menit dan ember bersama 20 per 15 menit bisa dipicu penyerang dengan banjir token acak. | Dampaknya dipersempit (fase 2): kedua batas itu diperiksa SESUDAH pencarian dan hanya untuk token yang tidak ditemukan, jadi tautan orang tua yang sah tetap terbuka selama batas aktif; yang tertahan hanya pencatatan `buka_gagal` per baris (log tidak tumbuh) dan penyerang menerima `batas_laju`. Lapis 1 per klien tetap berjalan karena `nir_laju_klien` di-upsert pada setiap kegagalan, dan sejak temuan CGNAT (17 Desember 2026) lapis 1 juga diperiksa sesudah pencarian, jadi orang yang berbagi IP publik dengan penyapu tetap bisa membuka tautan sahnya. Sisa risiko: lapis 3 (60 pembukaan sah per 15 menit per murid dan klien) bisa menahan satu keluarga yang memakai satu IP bersama dengan pemegang tautan terusan yang membuka berulang; pengunjung dari IP lain tidak terdampak. |
| RA4 | Header `/r/` di LiteSpeed (Hostinger) bergantung pada flag `[E=NIR_RAPOR:1]` mod_rewrite dan pada `env=` / `env=REDIRECT_...` di `Header`. | Penanda sudah dipasang lewat `RewriteRule [E=...]`, bukan `SetEnvIf` (8.1, fase 4). Tetap wajib diperiksa `curl -I` di produksi setelah rilis: kelima header harus muncul di fammi.id dan di domain Vercel; bila tidak, tautan tidak dibagikan sampai diperbaiki (runbook V3). |
| RA5 | PIN wali kelas hilang bila admin menutup halaman sebelum mengunduh Excel. | Unduhan ditawarkan langsung setelah create-user; pemulihan lewat Reset PIN. |
| RA6 | `pdf-lib` jarang dirilis; dukungan WOFF di fontkit belum diverifikasi. | Pengganti dan cadangan TTF sudah ditetapkan (11). |
| RA7 | Penulisan draf dari browser terdiri dari banyak permintaan; jaringan putus di tengah meninggalkan murid yatim. | `nir_simpan_draf_batch` idempoten per `muat_id`, `nir_tutup_draf` menjamin isi periode utuh dan membuang murid yatim (7.2, RA11). |
| RA8 | `is_admin_fammi()` produksi tidak ada di repo; perilakunya diasumsikan dari catatan migration `20261111120000`. | Semua pemanggilan lewat `nir_boleh_kelola()`; uji jalur API sebagai `authenticator` di database uji. Definisi produksi dan hak bawaan Supabase atas objek `nir_*` diperiksa sesudah migration (runbook V1). |
| RA9 | Token di path URL tercatat di log akses Hostinger dan Vercel (R3 model ancaman). | Log hosting hanya bisa dibaca pemegang akun Fammi; lihat D1. |
| RA10 | Bila produksi tidak meneruskan `cf-connecting-ip` ke PostgREST, semua pengunjung berbagi ember `tanpa-ip` (K05; `x-real-ip` sengaja tidak dibaca sejak fase 2). Nilai header yang bukan alamat IP sah juga masuk ember ini (fase 3), jadi header palsu berisi teks acak tidak membuat ember baru; yang tersisa, bila PostgREST bisa dicapai tanpa lewat Cloudflare, penyerang yang memalsukan alamat IP sah berbeda tiap permintaan. Untuk tautan sah, pertumbuhan log dari cara itu ditahan batas pencatatan 300 `buka_ok` per murid per 15 menit; selama batas itu tercapai lapis 3 murid tersebut tidak bertambah, jadi yang dibayar hanya biaya agregasi satu siswa. | Ember bersama diperiksa dengan syarat 20 per klien yang sama dengan lapis 1, sesudah pencarian (token sah tetap dilayani), dan kegagalannya diringkas satu baris `gagal_tanpa_ip` per menit. Akibatnya bila header tidak sampai: 20 token salah dari siapa pun dalam 15 menit membuat token salah berikutnya dijawab `batas_laju` (tautan sah tidak terdampak), dan lapis 3 menyatukan semua pengunjung satu murid ke satu klien (60 pembukaan sah per 15 menit untuk satu tautan). Pemeriksaan di produksi (runbook V4): buka `/r/AAAAAAAAAAAAAAAAAAAAAA` (22 huruf A: bentuk sah, token tidak ada; token salah bentuk ditolak di browser tanpa RPC sehingga tidak tercatat) dari dua jaringan berbeda, lalu bandingkan kolom `klien` baris `buka_gagal` terbaru di `nir_akses_log` (langkah lengkap di 4.1). `select public.nir_klien()` tidak bisa dipakai karena fungsi itu dicabut dari semua peran API. Bila header tidak sampai dan batasnya terlalu ketat, angkanya dinaikkan, bukan memakai `x-forwarded-for` atau `x-real-ip`. |
| RA11 | Murid yatim yang dibuat upaya putus hidup sampai `nir_tutup_draf` berikutnya di sekolah itu. | Tidak tampil di mana pun (tanpa periode terbit), tidak jadi kandidat identitas (C3), dan dibersihkan otomatis (4.4). |
| RA12 | (Selesai, fase 3.) Pemuat bundle dev sempat tersalin di `SemaiPreview.js` dan `NirCmsPreview.jsx` dengan lima nama berkas bundle sekolah pertama tertulis tetap (8.4). | Ditutup: satu pemuat `bersama/bundleDev.js` memilih berkas dari `/__nir-bundle/daftar` menurut nama sheet template, tanpa nama berkas atau nama sekolah di kode, label netral "Bundle lokal"; dipakai `SemaiPreview.js` dan `NirCmsPreview.jsx` (salinan di `admin/screens/nir` dihapus `nir-cms`). Dijaga `bersama.test.js`. |

### 13.2 Keputusan Gerbang 1 (16 Desember 2026)

Sumber: `docs/nir/keputusan-gerbang-1.md` bagian B. Semua sudah diterapkan di dokumen ini.

| # | Keputusan | Diterapkan di |
|---|---|---|
| D1 | Tautan tetap `/r/<token>`. Risiko token di log hosting (RA9) diterima. | 5, 8.1 |
| D2 | Teks tindak lanjut mengikuti master `disetujui` terbaru. Mode beku tetap bisa dipasang kelak tanpa ubah tabel (fungsi publik memilih versi dengan `ditinjau_pada <= terbit_pada` dan `diganti_pada` kosong atau setelah `terbit_pada`). | 2.9, 4.1 |
| D3 | Terbit diblokir bila ada kelas tanpa akun wali kelas. | 4.4 `kelas_tanpa_akun`, 7.3 |
| D4 | Username yang sudah ada dipakai dan diikat (bila `WaliKelas` sekolah yang sama); bila belum ada, dibuat baru dengan cakupan berawalan `nir:` (A3). RA2 diperiksa `nir-keamanan` di mode migration dan dicatat di runbook. (bawaan, bisa diubah pemilik produk) | 7.3 langkah 2, 8.2, 10.1, RA2 |
| D5 | Username `<kode_akun>.<nama-wali-kelas>`. | 7.3 langkah 2 |
| D6 | Mematikan modul `nir` sekolah mematikan semua tautan orang tua sekolah itu. | 4.1, 7.4 |
| D7 | PIN 6 angka tanpa CAPTCHA. | 7.3 |
| D8 | Log akses disimpan 90 hari. | 2.11, 4.1 |
| D8a | Kegagalan buka tautan (`buka_gagal`, `gagal_tanpa_ip`) dicatat satu baris ringkasan per (klien, menit) dan disimpan 14 hari (fase 5). | 2.11, 4.1 |
| A1 sampai A7, A4a | Keputusan analis (bagian A dokumen keputusan) diterapkan `nir-mesin` di template dan mesin. Yang menyentuh rancangan ini: A4 (penghalang `tindak_lanjut_belum_disetujui`), A4a (master dari Excel sekolah langsung disetujui lewat `nir_setujui_tindak_lanjut` saat diunggah), A5 (= D2), A7 (aturan 2 `cocokkanIdentitas`). | 4.4, 9.1 |

Keputusan teknis yang diserahkan ke arsitek:

| # | Pilihan | Alasan singkat |
|---|---|---|
| C16 | `nir_tahap_sah` tidak dipakai di CHECK; isinya diperiksa trigger `nir_tl_jaga` (SECURITY DEFINER), CHECK hanya bentuk luar larik. Tidak ada `grant execute` tambahan ke `authenticated`. | Fungsi di CHECK butuh EXECUTE untuk role penulis; trigger tidak. Aturan "semua fungsi `revoke ... from public`" tetap tanpa pengecualian, dan penjaga tabel ini berkumpul di satu trigger (2.9, A12). |

### 13.3 Yang masih butuh pemilik produk

| # | Hal | Keadaan sekarang |
|---|---|---|
| P1 | Akun WaliKelas yang dipakai ulang dari modul lain (D4) pindah ke shell Rapor Karakter dan tidak lagi melihat shell modul lamanya. | CMS memberi peringatan saat terbit. Bila sekolah `nir` juga memakai modul lain untuk wali kelas yang sama, perlu keputusan: pemilih modul di shell, atau akun terpisah. |
| P2 | Database mewajibkan `[NAMA_SISWA]` di pesan WhatsApp wali kelas walau template boleh tidak mewajibkannya (2.10). | Lebih ketat dari template, disengaja. Ubah hanya bila ada sekolah yang menolak nama siswa di pesan. |
