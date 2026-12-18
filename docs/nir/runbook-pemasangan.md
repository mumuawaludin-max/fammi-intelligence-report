# Runbook pemasangan dan verifikasi modul `nir`

Disusun nir-arsitek (17 Desember 2026) dari temuan tinjauan fase 4, dilengkapi nir-dokumentasi di fase 6 (cara menempel migration, deploy Edge Function lewat Dashboard, secret, Edge Function lama, jalur CSV, setup pertama SMA Telkom Bandung, pembatalan). Langkah verifikasi di sini tidak boleh dibuang atau dipendekkan. Semua langkah dijalankan pemilik produk lewat SQL Editor, Dashboard Supabase, dan terminal sendiri. Agen tidak menjalankan SQL ke database mana pun dan tidak menguji domain produksi. Pekerjaan admin sehari-hari sesudah pemasangan (sekolah kedua, template baru, penarikan bulanan, antrean identitas, ganti tautan, siswa lulus) ada di `docs/nir/panduan-admin.md`.

Rujukan: `docs/nir/arsitektur.md` (bagian 4.1, 6.1, 8.1, 10, dan risiko RA2, RA4, RA5, RA10), `docs/nir/model-ancaman.md`, `docs/nir/superhuman-api.md` bagian 5 dan 6, `docs/nir/rollback.sql`.

Migration tidak mengisi data sekolah apa pun. Sesudah langkah 1 sampai 6, semua tabel `nir_*` masih kosong: template, pengaturan sekolah, master tindak lanjut, periode, siswa, dan akun wali kelas dibuat admin lewat CMS di bagian 7. Akun wali kelas dan PIN-nya baru ada sesudah langkah Terbitkan, dan PIN hanya tampil sekali di layar itu.

Supabase CLI tidak terpasang di komputer pemilik produk. Semua perintah di runbook ini memakai SQL Editor, Dashboard, `curl`, `grep`, dan `deno`. Bila suatu saat CLI dipakai, jalankan lewat `npx supabase ...` dari folder repo; jangan mengetik `supabase` polos.

Token contoh di runbook ini, `AAAAAAAAAAAAAAAAAAAAAA` (22 huruf A), bentuknya sah menurut `POLA_TOKEN` tetapi tidak pernah dipakai siswa mana pun: peluang token acak 128 bit sama dengannya bisa diabaikan.

## Urutan

| Langkah | Kapan | Bila gagal |
|---|---|---|
| 1. Migration | sekali, sebelum apa pun | berhenti, lihat bagian 9 |
| 2. V1 hak akses database | tepat sesudah langkah 1 | jangan lanjut ke langkah 3 |
| 3. V2 Edge Function, secret, dan Edge Function lama | V2.0 sebelum setiap deploy `nir-superhuman`; 3.1 dan 3.2 sekali; V2.1 sampai V2.4 sesudah deploy dan setiap deploy ulang; 3.4 sekali sebelum terbit pertama | V2.0 merah: jangan deploy. Sesudah deploy: CMS tidak bisa menarik dari Superhuman; jalur CSV (3.5) tetap jalan |
| 4. V3 header dan rute `/r/` | sesudah rilis frontend pertama, dan setiap rilis yang mengubah `web/public/.htaccess` atau `web/vercel.json` | jangan bagikan tautan rapor apa pun |
| 4b. V3b sisipan hosting di `/r/` | sesudah rilis frontend pertama, setiap rilis yang mengubah `web/index.html`, dan setiap kali pengaturan CDN, analytics, atau optimasi di panel Hostinger atau Vercel diubah | jangan bagikan tautan rapor apa pun |
| 5. V4 header IP | sekali sesudah langkah 1 dan 4, ulangi bila Supabase memindahkan proyek atau mengganti gateway | catat, bawa ke pemilik produk; tautan sah tetap jalan |
| 6. V5 akun wali kelas dan batas login (RA2) | sebelum terbit pertama TIAP sekolah (wajib untuk SMA Telkom Bandung); V5.4 diulang setiap kali pengaturan Authentication di Dashboard diubah | jangan terbitkan sekolah itu |
| 7. Setup pertama SMA Telkom Bandung (CMS, atau SQL seed di 7b) | sesudah langkah 1 sampai 5; langkah 6 di tengahnya, tepat sebelum Terbitkan | berhenti di langkah yang gagal, baca pesannya di layar |
| 8. Lembar catatan | setiap langkah V | |
| 9. Pembatalan | hanya bila ada insiden atau modul ditarik | |

## 1. Migration

Tiga berkas dijalankan berurutan di SQL Editor (arsitektur bagian 10). Urutannya wajib 100000, lalu 110000, lalu 120000: berkas kedua memakai tabel dari berkas pertama, dan berkas ketiga memakai helper RLS dari berkas kedua.

1. Buka Supabase Dashboard, pilih proyek FIR, lalu menu SQL Editor > New query.
2. Buka `supabase/migrations/20261216100000_nir_tabel.sql` di editor teks, salin SELURUH isinya, tempel ke kotak query, lalu tekan Run. Hasil yang diharapkan: "Success. No rows returned". Bila muncul galat, berhenti, salin teks galatnya ke lembar catatan, dan jangan lanjut ke berkas berikutnya.
3. Kosongkan kotak query (atau buka New query baru), lalu ulangi langkah 2 untuk `supabase/migrations/20261216110000_nir_rls.sql`.
4. Ulangi untuk `supabase/migrations/20261216120000_nir_fungsi.sql`.
5. Periksa hasilnya dengan kueri berikut di query baru. Hasil yang diharapkan ada di komentar tiap baris:

```sql
select
  (select count(*) from pg_tables where schemaname = 'public' and tablename like 'nir\_%')       as tabel,       -- 13
  (select count(distinct p.proname) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname like 'nir\_%')                                     as fungsi,      -- 35
  (select count(*) from public.nir_rahasia)                                                       as kunci_hmac,  -- 1
  (select pg_get_constraintdef(oid) like '%''nir''%' from pg_constraint
    where conname = 'school_modules_modul_check')                                                as modul_nir,   -- true
  (select count(*) from pg_indexes where indexname = 'nir_log_gagal_klien_menit_idx')            as indeks_d8a;  -- 1
```

Bila `tabel` kurang dari 13, berkas 1 belum selesai. Bila `fungsi` kurang dari 35, berkas 3 belum dijalankan atau berhenti di tengah. Bila `kunci_hmac` 0, berkas 1 tidak sampai ke bagian kunci HMAC (pgcrypto belum terpasang di skema `extensions`). Dalam semua kasus itu jalankan ulang ketiga berkas dari awal, berurutan.

Berkas `20261216120000_nir_fungsi.sql` versi sebelum 2026-12-17 gagal di langkah 4 dengan `syntax error at end of input`: dua syarat IF di `nir_penghalang_terbit` memuat CASE tanpa kurung, dan PL/pgSQL memotong syarat itu di THEN milik CASE. Bila galat itu sempat muncul, ambil berkas terbaru dari master dan jalankan ulang berkas 3 saja; berkas 1 dan 2 tidak perlu diulang. Uji `scripts/nir/migration.test.js` sekarang menolak pola itu.

**Tanda tangan digital wali kelas (2026-12-17).** Berkas keempat, `supabase/migrations/20261217110000_nir_ttd_walas.sql`, membuat tabel `nir_ttd_walas`: satu gambar tanda tangan (data URL PNG, paling besar 200 ribu karakter) per akun wali kelas, yang dicetak di kolom wali kelas pertama setiap PDF yang dibuat akun itu. RLS: pemilik akun membaca dan menulis barisnya sendiri (tulis hanya bila ia terikat ke kelas terbit), Admin Fammi membaca dan menghapus; anon tidak punya hak apa pun, dan fungsi publik rapor orang tua tidak membacanya. Jalankan sesudah tiga berkas di atas, sekali, di query baru. Aman diulang. Sebelum berkas ini dijalankan, tombol Tanda Tangan di dashboard wali kelas menampilkan "Fitur tanda tangan belum aktif" dan PDF tetap dibuat tanpa tanda tangan. Periksa: `select relrowsecurity, (select count(*) from pg_policy where polrelid = 'public.nir_ttd_walas'::regclass) from pg_class where oid = 'public.nir_ttd_walas'::regclass;` harus `true` dan `2`; sesudahnya `tabel` di kueri atas menjadi 14.

**Akun kepala sekolah dan ganti nama sendiri (2026-12-17).** Berkas kelima, `supabase/migrations/20261217120000_nir_kepsek_nama.sql`, jalankan sesudah berkas keempat. Isinya:

- Tabel `nir_kepsek`: satu akun kepala sekolah per sekolah plus gambar tanda tangannya. Akunnya berperan `WaliKelas` dengan cakupan persis `{nir:kepsek}`, SENGAJA bukan `KepalaSekolah`: peran KepalaSekolah membaca data seluruh sekolah di puluhan policy modul lain, sedangkan akun ini cuma perlu mengubah nama dan tanda tangan. Karena cakupannya berawalan `nir:`, pengecualian RA2 (`nir_akun_rapor_saja()`) ikut berlaku. Akun ini tidak membaca tabel rapor (kelas, siswa, nilai); RLS-nya tidak berubah.
- Fungsi `nir_kepsek_saya`, `nir_kepsek_ubah_nama`, `nir_kepsek_simpan_ttd` untuk dashboard kepala sekolah, `nir_ttd_kepsek` agar PDF yang dibuat wali kelas memuat tanda tangan kepala sekolah, `nir_walas_ubah_nama` agar wali kelas mengganti namanya sendiri, dan `nir_ikat_kepsek` (hanya Admin Fammi).
- `nir_jaga_terbit` diganti: kelas periode terbit tetap terkunci, kecuali kolom `wali_kelas_nama` saat diubah lewat `nir_walas_ubah_nama`. `nir_saya` kini juga mengembalikan `kepsek`.

Ganti nama mengubah nama di semua periode sekolah itu yang masih memakai nama lama, juga nama bawaan untuk periode berikutnya, jadi rapor web dan PDF yang sudah terbit langsung memakai nama baru. Nama berisi `;` atau `&` ditolak (pemisah dua wali kelas). Wali kelas yang mengetik nama milik wali kelas lain di sekolah yang sama ditolak (`nir:nama_dipakai`) supaya akun tidak tertukar saat penarikan berikutnya.

Periksa: `select relrowsecurity, (select count(*) from pg_policy where polrelid = 'public.nir_kepsek'::regclass) from pg_class where oid = 'public.nir_kepsek'::regclass;` harus `true` dan `2`; `tabel` di kueri atas menjadi 15. Sebelum berkas ini dijalankan, kartu "Akun kepala sekolah" di CMS menampilkan peringatan migration belum dijalankan, tombol pensil ganti nama di dashboard wali kelas gagal dengan pesan umum, dan PDF tetap dibuat tanpa tanda tangan kepala sekolah.

Membuat akunnya: Admin CMS > Rapor Karakter > Akun & Tautan > kartu "Akun kepala sekolah" > Buat akun kepala sekolah, lalu Unduh Excel PIN. Username `<kode akun>.kepsek`. Lupa PIN: Reset PIN di kartu yang sama.

**Tarik dari Google Sheet (2026-12-17).** Tombol "Tarik dari Google Sheet" di tab Tindak Lanjut butuh dua hal:

1. Migration `supabase/migrations/20261217140000_nir_sumber_sheet.sql`, jalankan sesudah berkas kelima. Tabel `nir_sumber_sheet` hanya menyimpan id spreadsheet per template dan cakupan, supaya admin tidak menempel link setiap kali menarik. Hanya Admin Fammi yang membaca dan menulis (RLS `nir_boleh_kelola()`), anon tidak punya hak. Periksa: `select relrowsecurity, (select count(*) from pg_policy where polrelid = 'public.nir_sumber_sheet'::regclass) from pg_class where oid = 'public.nir_sumber_sheet'::regclass;` harus `true` dan `1`; `tabel` di kueri atas menjadi 16. Tanpa tabel ini tombol tetap jalan, tetapi link tidak tersimpan.
2. Edge Function `nir-sheet-tindak-lanjut`: Dashboard > Edge Functions > Deploy a new function > Via Editor, nama `nir-sheet-tindak-lanjut`, tempel isi `supabase/functions/nir-sheet-tindak-lanjut/index.ts` apa adanya, "Verify JWT" tetap aktif. Tidak ada secret baru; `ALLOWED_ORIGIN` yang sudah ada dipakai ulang. Fungsi ini hanya mengunduh spreadsheet sebagai xlsx untuk Admin Fammi (peran dibaca lewat JWT pemanggil, tanpa service role); id dicocokkan pola ketat dan host-nya tetap `docs.google.com`. Pembacaan, dialog daftar perubahan, penulisan, dan persetujuan tetap di browser lewat jalur unggah Excel. Uji tanpa jaringan: `deno test --allow-env supabase/functions/nir-sheet-tindak-lanjut/index.test.ts`.

Spreadsheet wajib dibagikan "Siapa saja yang memiliki link" sebagai Pelihat; berkas Excel (.xlsx) di Drive tidak perlu diubah jadi Google Sheet. Isinya hanya teks tindak lanjut, tanpa data siswa. Periksa sesudah deploy: tab Tindak Lanjut, tempel link, tekan Tarik dari Google Sheet. Hasil yang diharapkan: pemberitahuan "Google Sheet, sheet <nama>: N baris, ..." dan "Terakhir ditarik" terisi. Bila muncul "Edge Function nir-sheet-tindak-lanjut belum dipasang", langkah 2 belum dikerjakan.

**Tren perkembangan dan warna oranye (2026-12-18).** Migration `supabase/migrations/20261218100000_nir_tren_perkembangan.sql`, jalankan sesudah berkas `20261217140000`. **Wajib dijalankan SEBELUM kode branch ini di-merge dan di-deploy**: layar Sekolah di CMS langsung membaca kolom `nir_sekolah.tren_perkembangan`, dan tanpa kolom itu layar Rapor Karakter (NIR) gagal memuat. Isinya:

- Kolom `nir_sekolah.tren_perkembangan` (boolean, bawaan `false`) plus hak insert/update kolom itu untuk `authenticated` (RLS `nir_sekolah` tetap hanya Admin Fammi).
- `nir_rapor_publik` diganti: mengembalikan `tren` di tingkat atas, dan bila sakelar sekolah menyala, `tindak_lanjut` dikosongkan untuk semua periode kecuali periode terbit terbaru murid itu. Pembatas laju, galat seragam, dan `search_path` kosong tidak berubah.

Periksa: `select column_name from information_schema.columns where table_name = 'nir_sekolah' and column_name = 'tren_perkembangan';` mengembalikan satu baris. Sesudah itu buka satu tautan rapor yang sudah terbit: harus tetap tampil seperti sebelumnya selama sakelar mati. Warna oranye pengganti merah dan ikon daun pengganti jempol bawah di rapor orang tua tidak butuh migration; berlaku begitu kode ter-deploy.

Ketiganya aman diulang: setiap objek memakai `if not exists`, `create or replace`, atau `drop ... if exists` sebelum dibuat, dan kunci HMAC tidak ditimpa bila sudah ada. Bila sesi berhenti sesudah berkas 1, tabel tertutup untuk semua peran API sampai berkas 2 dan 3 dijalankan. Data modul lain tidak tersentuh; satu-satunya perubahan di luar tabel `nir_*` adalah nilai `'nir'` di check constraint `school_modules_modul_check`, yang dipasang ulang dari daftar modul yang sudah ada.

## 2. V1: hak akses database sesudah migration

Alasannya: migration mencabut hak bawaan Supabase (default privileges skema `public` memberi `anon` dan `authenticated` hak atas tabel dan fungsi baru) lalu memberi ulang yang perlu saja. Isi migration sudah diperiksa per tabel dan per fungsi, tetapi hak bawaan di produksi hanya terlihat sesudah dipasang.

Skenario bila langkah ini dilewati: bila fungsi internal seperti `nir_hmac` atau `nir_klien` masih bisa dijalankan `anon`, pengunjung tanpa akun bisa menghitung HMAC alamat IP tertentu dan mencocokkannya ke kolom `klien` di `nir_akses_log`. Bila tabel `nir_*` masih punya grant `anon`, RLS menjadi satu-satunya penghalang.

Jalankan semua kueri di bawah. Hasil yang diharapkan tertulis di atas tiap kueri.

**V1.1 Tabel: `anon` tidak punya hak apa pun. Harus kosong.**

```sql
select table_name, privilege_type
from information_schema.role_table_grants
where grantee = 'anon' and table_name like 'nir\_%';
```

View `information_schema` hanya menampilkan grant untuk peran yang aktif bagi pengguna SQL Editor, jadi kueri berikut yang menentukan. Keduanya juga harus kosong:

```sql
select c.relname, h.hak
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join unnest(array['SELECT', 'INSERT', 'UPDATE', 'DELETE', 'TRUNCATE', 'REFERENCES', 'TRIGGER']) as h(hak)
where n.nspname = 'public' and c.relname like 'nir\_%' and c.relkind in ('r', 'p', 'v', 'm')
  and has_table_privilege('anon', c.oid, h.hak);

select c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname like 'nir\_%' and c.relkind in ('r', 'p', 'v', 'm')
  and has_any_column_privilege('anon', c.oid, 'SELECT, INSERT, UPDATE, REFERENCES');
```

**V1.2 Tabel rahasia dan penghitung: `authenticated` juga tidak punya hak apa pun. Harus kosong.**

```sql
select c.relname
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname in ('nir_rahasia', 'nir_laju_klien')
  and (has_any_column_privilege('authenticated', c.oid, 'SELECT, INSERT, UPDATE, REFERENCES')
       or has_table_privilege('authenticated', c.oid, 'DELETE, TRUNCATE, TRIGGER'));
```

**V1.3 Fungsi: satu-satunya fungsi `nir_` yang bisa dijalankan `anon` adalah `nir_rapor_publik`. Harus tepat satu baris.**

```sql
select p.proname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public' and p.proname like 'nir\_%'
  and has_function_privilege('anon', p.oid, 'execute');
```

`has_function_privilege` ikut menghitung hak yang diwarisi dari `PUBLIC`, jadi fungsi yang lupa dicabut dari `public` juga muncul di sini.

**V1.4 Fungsi internal: `authenticated` juga tidak boleh menjalankannya. Harus kosong.**

```sql
select p.proname
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('nir_klien', 'nir_hmac', 'nir_token_baru', 'nir_tahap_sah', 'nir_jenis',
                    'nir_larik_teks', 'nir_pilih_kunci', 'nir_template_publik', 'nir_data_publik',
                    'nir_penghalang_terbit', 'nir_sentuh', 'nir_template_jaga', 'nir_periode_jaga',
                    'nir_murid_isi_token', 'nir_jaga_terbit', 'nir_tl_jaga')
  and has_function_privilege('authenticated', p.oid, 'execute');
```

**V1.5 RLS menyala di ketiga belas tabel. Harus 13 baris, semuanya `true`.**

```sql
select c.relname, c.relrowsecurity
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
where n.nspname = 'public' and c.relname like 'nir\_%' and c.relkind = 'r'
order by 1;
```

Daftar yang diharapkan: `nir_akses_log`, `nir_kelas`, `nir_laju_klien`, `nir_murid`, `nir_murid_alias`, `nir_periode`, `nir_periode_admin`, `nir_rahasia`, `nir_sekolah`, `nir_siswa_periode`, `nir_template`, `nir_template_wa`, `nir_tindak_lanjut`.

**V1.6 Tidak ada policy `nir_` untuk `anon` atau `public`. Harus kosong.**

```sql
select p.polrelid::regclass as tabel, p.polname
from pg_policy p
join pg_class c on c.oid = p.polrelid
where c.relname like 'nir\_%'
  and (0 = any(p.polroles) or (select oid from pg_roles where rolname = 'anon') = any(p.polroles));
```

**V1.7 Helper admin (RA8).** `is_admin_fammi()` produksi tidak ada di repo. Baca definisinya dan pastikan ia hanya bernilai benar untuk baris `profiles` milik `auth.uid()` yang `peran = 'AdminFammi'`:

```sql
select pg_get_functiondef('public.is_admin_fammi()'::regprocedure);
```

**Bila salah satu hasil tidak sesuai:** jangan lanjut ke langkah 3. Jalankan ulang berkas 2 dan 3 (idempoten, keduanya mengulang `revoke`), lalu ulangi V1. Bila masih tersisa, cabut manual hak yang muncul (`revoke all on public.<tabel> from anon;` atau `revoke all on function public.<fungsi>(<argumen>) from public, anon;`), ulangi V1, dan catat di lembar catatan supaya migration diperbaiki.

## 3. V2: Edge Function `nir-superhuman`, secret, dan Edge Function lama

Urutannya: V2.0 (uji Deno di komputer sendiri), 3.1 (secret), 3.2 (deploy lewat Dashboard), V2.1 sampai V2.4 (pemeriksaan sesudah deploy), lalu 3.4 (dua Edge Function lama yang dipakai CMS). Bila token Superhuman belum ada, lewati 3.1, 3.2, dan V2.1 sampai V2.4; CMS tetap bisa dipakai lewat jalur CSV (3.5). Rincian perilaku fungsi ada di `docs/nir/superhuman-api.md`.

**V2.0 Uji Deno sebelum deploy.** Uji Edge Function ditulis untuk Deno, jadi tidak ikut `npm test` (yang menjalankan `node --test`) dan tidak dijalankan Vercel maupun Hostinger. Jalankan dari akar repo, juga sebagai butir daftar periksa PR yang menyentuh `supabase/functions/nir-superhuman/`:

```
deno check supabase/functions/nir-superhuman/index.ts
deno test --allow-read --allow-env supabase/functions/nir-superhuman/index.test.ts
```

Uji ini tidak memanggil Superhuman dan tidak butuh token. Per 17 Desember 2026: 14 lulus, 0 gagal (Deno 2.9.2). Bila ada yang gagal, jangan tempel berkas ke editor Dashboard. Bila Deno belum terpasang, pasang dari https://deno.com (satu perintah di halaman itu), tutup dan buka lagi terminal, lalu cek dengan `deno --version`.

**3.1 Pasang secret `SUPERHUMAN_API_TOKEN`.**

1. Di Superhuman, buka pengaturan akun bagian API, buat token baru dengan pembatasan baca saja, sebaiknya terbatas pada folder rapor sekolah. Salin nilainya sekali; jangan menempelnya di chat, repo, tiket, atau dokumen.
2. Supabase Dashboard > Project Settings > Edge Functions > Secrets (di sebagian versi Dashboard: Edge Functions > Secrets).
3. Tambah secret baru: nama `SUPERHUMAN_API_TOKEN`, nilai token dari langkah 1. Simpan.
4. Pastikan secret `ALLOWED_ORIGIN` sudah ada di daftar yang sama (dipakai `create-user`). Isinya diperiksa di V2.4.
5. Dashboard hanya menampilkan sidik (digest) secret, bukan nilainya. Itu wajar.

Mengganti token kelak: cabut token lama di Superhuman, buat yang baru, lalu ubah nilai secret yang sama. Pemanggilan berikutnya memakai nilai baru; bila belum, deploy ulang fungsi (3.2).

**3.2 Deploy `nir-superhuman` lewat Dashboard.**

1. Supabase Dashboard > Edge Functions > Deploy a new function > Via Editor.
2. Nama fungsi: `nir-superhuman` (persis, huruf kecil, dengan tanda hubung). Frontend memanggil nama ini.
3. Hapus isi contoh di editor. Buka `supabase/functions/nir-superhuman/index.ts` di editor teks, salin seluruh isinya, tempel. Jangan ikut menempel `index.test.ts`. Berkas ini sengaja tidak mengimpor `../_shared/`, jadi satu berkas sudah cukup.
4. Biarkan pengaturan "Verify JWT" menyala.
5. Tekan Deploy, tunggu status selesai.
6. Deploy ulang (sesudah berkas berubah): buka fungsi `nir-superhuman` > Code, ganti seluruh isi dengan berkas terbaru, Deploy. Jalankan V2.0 dulu dan V2.1 sampai V2.4 sesudahnya.

Alternatif bila kelak memakai terminal: `npx supabase functions deploy nir-superhuman` dari akar repo, sesudah `npx supabase login` dan `npx supabase link`. Jangan memakai `--no-verify-jwt`.

**V2.1 Verify JWT tetap aktif.** Dashboard > Edge Functions > `nir-superhuman` > Details: pengaturan verifikasi JWT menyala. Uji dari terminal (ganti `<ref>` dengan id proyek):

```
curl -i -X POST https://<ref>.supabase.co/functions/v1/nir-superhuman -H "content-type: application/json" -d "{\"aksi\":\"daftar-folder\"}"
```

Harus dijawab 401 oleh gateway Supabase tanpa menyentuh Superhuman. Bila dijawab 200 atau 503 `belum_dikonfigurasi`, verifikasi JWT mati: nyalakan lagi lalu ulangi. Pemeriksaan peran AdminFammi di dalam fungsi (403 `bukan_admin`) tetap berjalan, tetapi gateway adalah lapis pertama.

**V2.2 Tanpa service_role.** Berkas hanya membaca `ALLOWED_ORIGIN`, `SUPABASE_URL`, `SUPABASE_ANON_KEY`, dan `SUPERHUMAN_API_TOKEN`. Periksa sebelum menempel ke editor Dashboard:

```
grep -n -o 'Deno.env.get("[A-Z_]*")' supabase/functions/nir-superhuman/index.ts
```

Harus tepat empat nama itu. Respons fungsi tidak pernah memuat kunci apa pun.

**V2.3 `SUPERHUMAN_API_TOKEN` berlingkup baca saja.** Token dibuat pemilik produk di pengaturan API akun Superhuman dengan pembatasan baca saja, sebaiknya terbatas pada folder rapor sekolah. Buka halaman pengaturan API itu dan pastikan token yang dipasang tercatat dengan pembatasan baca. Nilai token tidak pernah ditempel di chat, repo, tiket, atau kode browser. Bila token pernah terlihat di tempat lain, cabut di Superhuman, buat token baru, dan ganti secret.

**V2.4 `ALLOWED_ORIGIN` memuat `https://fammi.id`.** Secret ini dipakai bersama `create-user` dan fungsi lain. Nilainya daftar origin dipisah koma; tanpa `https://fammi.id`, CMS yang dibuka di fammi.id gagal CORS saat memanggil `nir-superhuman` (dan juga `create-user` saat terbit). Dashboard hanya menampilkan sidik secret, jadi periksa dari browser:

1. Buka `https://fammi.id`, masuk sebagai Admin Fammi, buka Admin CMS > Rapor Karakter (NIR), lalu jalankan uji koneksi Superhuman.
2. DevTools > Network, pilih permintaan `nir-superhuman`. Header respons `access-control-allow-origin` harus `https://fammi.id`.
3. Ulangi dari `https://fammi-intelligence-report.vercel.app` bila CMS juga dipakai di sana; nilainya harus domain Vercel itu.

Bila nilainya domain lain, set ulang secret `ALLOWED_ORIGIN` dengan semua origin yang dipakai (minimal `https://fammi.id,https://fammi-intelligence-report.vercel.app`, tambah varian `www` bila situs juga dibuka di sana), lalu uji lagi. Secret baru berlaku untuk pemanggilan berikutnya; bila belum, deploy ulang fungsinya.

**3.3 Uji koneksi dari CMS.** Admin CMS > Rapor Karakter (NIR) > tab Integrasi Superhuman > Uji koneksi. Hasil yang diharapkan: koneksi berhasil dan daftar folder terbaca. Pesan "Secret belum dipasang" berarti 3.1 belum berlaku; ulangi 3.1, lalu deploy ulang (3.2). Pesan lain dipetakan ke kode tetap (`tidak_berizin`, `tidak_ditemukan`, `batas_laju`, `gagal_jaringan`, `format_berubah`); artinya ada di `docs/nir/superhuman-api.md` bagian 4. Sesudah koneksi berhasil, cocokkan asumsi A1 sampai A13 di bagian 5 dokumen itu.

**3.4 Edge Function lama yang dipakai CMS: `create-user` dan `admin-actions`.** Modul `nir` tidak membawa Edge Function baru selain `nir-superhuman`. CMS memakai dua fungsi yang sudah terpasang untuk modul lain:

| Fungsi | Dipakai untuk | Aksi |
|---|---|---|
| `create-user` | membuat akun wali kelas saat Terbitkan, dan Reset PIN di layar Akun & Tautan | body `{ users: [...] }` dan `{ reset_users: [...] }`; PIN 6 angka acak |
| `admin-actions` | tombol Aktifkan modul / Matikan modul dan unggah logo di layar Sekolah | `toggle-module`, `edit-school` |

Tidak perlu deploy ulang bila versi yang terpasang sudah sama dengan `master`. Cara memeriksa tanpa membaca kode:

1. Dashboard > Edge Functions: kedua fungsi ada di daftar dan berstatus aktif. Bila salah satu tidak ada, deploy lewat Via Editor seperti 3.2 dengan nama `create-user` atau `admin-actions` dan isi `supabase/functions/<nama>/index.ts`.
2. Di CMS, layar Sekolah, tekan Aktifkan modul untuk sekolah uji. Chip berubah menjadi "Rapor Karakter aktif". Bila muncul galat "Edge Function admin-actions gagal dipanggil", deploy ulang `admin-actions`.
3. Saat terbit pertama (bagian 7 langkah 11), PIN di tabel "Username dan PIN" harus tepat 6 angka. Bila PIN berisi huruf atau lebih dari 6 karakter, `create-user` yang terpasang versi lama: deploy ulang dari `supabase/functions/create-user/index.ts`, lalu pakai Reset PIN untuk akun yang sudah terlanjur dibuat.

Kedua fungsi membaca secret `ALLOWED_ORIGIN` yang sama (V2.4).

**3.5 Jalur CSV cadangan bila Superhuman belum tersambung.** Selama token belum ada atau Uji koneksi gagal, semua langkah CMS tetap bisa dijalankan dengan berkas CSV ekspor Superhuman:

1. Di Superhuman, buka dokumen tiap jenjang, buka tabel siswa (untuk SMA Telkom Bandung: `Approval Individu`), lalu ekspor ke CSV. Satu berkas per jenjang. Beri nama berkas sesuai jenjangnya, mis. `X.csv`, `XI.csv`, `XII.csv`, karena template Telkom membaca jenjang dari nama berkas.
2. Wizard template: di langkah "Dokumen contoh", pilih "Unggah CSV (jalur cadangan)" dan unggah satu berkas. Karakter dan indikator diisi manual di langkah berikutnya karena CSV tidak membawa tabel Setup.
3. Penarikan periode: di langkah Sumber, pilih "Unggah CSV (cadangan)", unggah ketiga berkas, periksa jenjang yang terbaca, lalu Baca berkas.
4. Akibat yang diterima: CSV tidak membawa formula, jadi sidik formula tidak diperiksa. Validasi menampilkan peringatan `sidik_tidak_diperiksa` dan terbit tetap boleh. Nilai CSV empat desimal; angka tampil sama dengan jalur API (A6).

Begitu token tersedia, jalankan 3.1 sampai 3.3, lalu buat versi template baru dari versi CSV (tombol "Versi baru dari ini" di layar Template Laporan), pilih dokumen contoh dari folder Superhuman, dan rekam sidik formula di langkah Sidik formula sebelum versi itu diaktifkan.

## 4. V3 dan V3b: header keamanan dan sisipan hosting `/r/<token>` di kedua domain

Alasannya: di Hostinger (LiteSpeed) kelima header bergantung pada penanda `[E=NIR_RAPOR:1]` dari mod_rewrite dan pada `env=NIR_RAPOR` / `env=REDIRECT_NIR_RAPOR` di direktif `Header` (RA4). Isi `web/public/.htaccess` dan `web/vercel.json` sudah dijaga `web/scripts/nir/rute.test.js`, tetapi perilaku LiteSpeed terhadap `env=` hanya bisa dipastikan di server produksi.

Skenario bila LiteSpeed mengabaikan `env=`: halaman `/r/<token>` terkirim tanpa `X-Frame-Options` dan `frame-ancestors` (bisa dibingkai situs tiruan, T29), tanpa `X-Robots-Tag` (tautan yang diposting publik bisa diindeks, T05), dan tanpa `no-store` (rapor tertinggal di cache perangkat bersama, T28). Meta robots dan referrer yang dipasang `RaporWeb.jsx` hanya berlaku sesudah JavaScript jalan dan tidak menutup pembingkaian maupun cache.

Jalankan sesudah rilis:

```
curl -sS -I https://fammi.id/r/AAAAAAAAAAAAAAAAAAAAAA
curl -sS -I https://fammi-intelligence-report.vercel.app/r/AAAAAAAAAAAAAAAAAAAAAA
```

Kelima header ini WAJIB muncul di KEDUA domain:

| Header | Nilai |
|---|---|
| `X-Robots-Tag` | `noindex, nofollow, noarchive` |
| `Referrer-Policy` | `no-referrer` |
| `X-Frame-Options` | `DENY` |
| `Content-Security-Policy` | `frame-ancestors 'none'` |
| `Cache-Control` | `no-store` |

Saringan cepat (harus lima baris per domain): tambahkan `| grep -iE "x-robots-tag|referrer-policy|x-frame-options|content-security-policy|cache-control"`. Sebagian server menjawab `HEAD` berbeda dari `GET`, jadi ulangi sekali dengan `curl -sS -D - -o /dev/null https://fammi.id/r/AAAAAAAAAAAAAAAAAAAAAA`. Untuk memastikan penanda tidak bocor ke halaman lain, `curl -sS -I https://fammi.id/buku | grep -i x-robots-tag` harus kosong.

`curl` tidak menjalankan JavaScript, jadi pemeriksaan ini tidak memanggil `nir_rapor_publik` dan tidak menulis log.

**Rute `/r/` di kedua hosting.** Baris pertama keluaran `curl -I` di atas harus `HTTP/... 200` di kedua domain: path satu segmen di-rewrite ke `index.html`. Aturannya: `{ "source": "/r/:token", "destination": "/index.html" }` di `web/vercel.json`, dan di `web/public/.htaccess` aturan sendiri `RewriteCond %{REQUEST_FILENAME} !-f` lalu `RewriteRule ^r/[^/]+/?$ /index.html [L]` (BUKAN lagi `^(buku|profil|r)(/.*)?$`, yang dulu ikut meneruskan `/r` dan path bersegmen banyak). Periksa juga bahwa path lain di bawah `/r` TIDAK di-rewrite:

```
curl -sS -o /dev/null -w "%{http_code}\n" https://fammi.id/r/AAAAAAAAAAAAAAAAAAAAAA
curl -sS -o /dev/null -w "%{http_code}\n" https://fammi.id/r/a/b
curl -sS -o /dev/null -w "%{http_code}\n" https://fammi.id/r
curl -sS -o /dev/null -w "%{http_code}\n" https://fammi-intelligence-report.vercel.app/r/a/b
```

Yang diharapkan: `200`, lalu `404`, `404`, `404`. Bila `fammi.id/r/<22 karakter>` menjawab 404, `.htaccess` di `public_html` Hostinger bukan versi rilis ini (build belum dibangun ulang dari `master`, atau berkas tertimpa); jangan bagikan tautan sampai 200. Bila `/r/a/b` menjawab 200, aturan lama masih terpasang; rilis ulang dari `master`.

**Bila satu header pun tidak muncul di fammi.id: jangan bagikan tautan rapor** (jangan kirim pesan WhatsApp, jangan bagikan PDF atau QR) sampai diperbaiki dan V3 diulang dengan hasil lengkap. Tautan di PDF dan QR selalu `https://fammi.id/r/<token>` (`ASAL_RAPOR`), jadi tautan Vercel bukan jalan keluar. Perbaikan ada di `web/public/.htaccess` (berkas orkestrator) dan wajib diikuti pembaruan `rute.test.js`. Kandidat yang dicoba berurutan, masing-masing diikuti `curl` ulang: (1) menambah `SetEnvIf Request_URI "^/r/" NIR_RAPOR` sebagai sumber penanda kedua; (2) memindahkan kelima `Header` ke dalam blok `<If "%{REQUEST_URI} =~ m#^/r/#">`; (3) menanyakan ke dukungan Hostinger apakah LiteSpeed paket itu mendukung `Header ... env=`. Bila header hilang di Vercel saja, blok `headers` di `vercel.json` belum ikut terpasang: periksa deployment terakhir.

### V3b: tanpa sisipan pihak ketiga dan tanpa penyimpanan di `/r/` (K11, T04, T28)

Alasannya: K11 sudah terverifikasi di kode dan bundle (`web/index.html` tanpa analytics, `pages/nir` tidak memakai localStorage, sessionStorage, IndexedDB, atau Cache Storage, `buku-sw.js` ber-scope `/buku`). Yang tidak terlihat di repo maupun di `curl -I` adalah sisipan di sisi hosting: lapisan CDN, panel Hostinger, atau Vercel (mis. fitur Web Analytics atau optimasi otomatis) bisa menyuntik skrip ke HTML yang dikirim.

Skenario: CDN fammi.id menyuntik beacon analytics. Setiap pembukaan `/r/<token>` mengirim URL lengkap berisi token ke pihak ketiga (T04), dan siapa pun yang memegang log analytics itu bisa membuka rapor siswa mana pun yang pernah dibuka.

Jalankan di KEDUA domain, sesudah V3 lulus:

1. Pemeriksaan HTML (terminal). Bandingkan tag skrip yang benar-benar dikirim dengan hasil build:

   ```
   curl -sS https://fammi.id/r/AAAAAAAAAAAAAAAAAAAAAA | grep -oiE "<script[^>]*>|<link[^>]*>|<iframe[^>]*>|<img[^>]*>"
   curl -sS https://fammi-intelligence-report.vercel.app/r/AAAAAAAAAAAAAAAAAAAAAA | grep -oiE "<script[^>]*>|<link[^>]*>|<iframe[^>]*>|<img[^>]*>"
   grep -oiE "<script[^>]*>|<link[^>]*>" web/dist/index.html
   ```

   Setiap `src` dan `href` harus berawalan `/` (berkas situs sendiri, mis. `/assets/...`) atau sama dengan baris di `web/dist/index.html` dari build rilis itu (nama berkas ber-hash boleh beda bila build lain). Tag yang menunjuk domain lain, atau skrip sebaris yang tidak ada di `web/dist/index.html`, berarti sisipan hosting.
2. Pemeriksaan browser. Pakai tautan sah satu siswa (mis. siswa yang sudah setuju dipakai untuk uji, atau rapor yang memang dibagikan pemeriksa ke dirinya sendiri), karena tautan `AAAA...` hanya menampilkan "tautan tidak berlaku" dan tidak memuat isi rapor. Pembukaan ini tercatat sebagai satu `buka` di `nir_akses_log`, seperti pembukaan orang tua biasa.
   1. Buka jendela privat (incognito) tanpa ekstensi; ekstensi bisa menambah permintaan sendiri dan mengaburkan hasil.
   2. Buka DevTools SEBELUM memuat halaman. Tab Network: centang "Preserve log" dan "Disable cache".
   3. Muat `https://fammi.id/r/<token sah>`. Tunggu rapor tampil, ganti saringan periode sekali bila siswa punya lebih dari satu periode terbit, ketuk bagian yang bisa dibuka, lalu gulir sampai bawah.
   4. Network: tambahkan kolom Domain (klik kanan judul kolom). Yang boleh muncul hanya `fammi.id` (atau domain Vercel saat menguji Vercel) dan `<ref>.supabase.co`, ditambah entri `data:` dan `blob:` yang dibuat di browser sendiri. Domain lain apa pun (mis. analytics, tag manager, insights, font, QR) adalah temuan.
   5. Application > Storage, untuk origin halaman itu: Local storage, Session storage, IndexedDB, dan Cache storage tidak boleh memuat nama siswa, nilai, isi rapor, atau token. Di jendela privat yang baru dibuka, isinya seharusnya kosong; satu-satunya yang wajar adalah kunci sesi Supabase (`sb-<ref>-auth-token`) bila pemeriksa sempat masuk akun di jendela yang sama. Cookie dari domain lain adalah temuan; cookie dari domain sendiri dicatat namanya.
   6. Application > Service workers: tidak boleh ada pekerja yang scope-nya mencakup `/r/`. `buku-sw.js` (scope `/buku`) hanya muncul bila jendela itu sempat membuka `/buku`.
   7. Tutup jendela privat. Ulangi langkah 1 sampai 6 di `https://fammi-intelligence-report.vercel.app/r/<token sah>`.

**Bila ada temuan: jangan bagikan tautan rapor** sampai sisipan dimatikan atau `/r/` dikecualikan di pengaturan hosting, lalu ulangi V3b. Bila tautan sudah sempat dibagikan selama sisipan aktif, anggap token yang dibuka dalam rentang itu bocor ke pemegang log pihak ketiga; bawa ke pemilik produk untuk memutuskan penggantian tautan (Ganti tautan per siswa) dan pemberitahuan ke sekolah. Bila sisipan berasal dari skrip yang kelak ditambahkan ke `web/index.html`, `/r/` wajib dikecualikan (K11).

Jangan menulis token sah, URL lengkapnya, atau nama siswa di lembar catatan; tulis cukup "token uji satu siswa" dan daftar domain yang terlihat.

## 5. V4: header IP untuk pembatas laju (RA10)

Alasannya: pembatas laju per klien di `nir_rapor_publik` hanya bermakna bila Supabase meneruskan `cf-connecting-ip` ke PostgREST. Kode sudah aman terhadap header palsu (nilai bukan IP masuk ember `tanpa-ip`; `x-forwarded-for` dan `x-real-ip` tidak dibaca), tetapi apakah header itu sampai hanya terlihat di produksi.

Skenario bila header tidak sampai: semua pengunjung berbagi satu ember `tanpa-ip`. Akibatnya 20 token salah dari siapa pun dalam 15 menit membuat token salah berikutnya dijawab `batas_laju` (tautan sah tidak terdampak), dan lapis 3 menyatukan semua pembuka satu tautan menjadi 60 pembukaan per 15 menit.

`select public.nir_klien()` tidak bisa dipakai untuk memeriksa: fungsi itu dicabut dari semua peran API.

Langkah (arsitektur 4.1):

1. Dari jaringan pertama (mis. Wi-Fi kantor), buka `https://fammi.id/r/AAAAAAAAAAAAAAAAAAAAAA` di browser. Halaman menampilkan "tautan tidak berlaku".
2. Dari jaringan kedua (mis. data seluler ponsel, Wi-Fi dimatikan), buka tautan yang sama.
3. Di SQL Editor:

```sql
select jenis, klien, jumlah, waktu
from public.nir_akses_log
where jenis in ('buka_gagal', 'gagal_tanpa_ip') and waktu > now() - interval '30 minutes'
order by waktu desc
limit 10;
```

Jangan memakai token salah bentuk (bukan 22 karakter base64url): `tokenDariPath` dan `useRaporPublik` menolaknya di browser tanpa memanggil RPC, jadi `nir_akses_log` tidak mendapat baris apa pun dan hasilnya terbaca seolah header tidak sampai.

Cara membaca:

| Hasil | Arti | Tindakan |
|---|---|---|
| Dua baris `buka_gagal` dengan `klien` berbeda | header sampai | catat, selesai |
| Dua baris `buka_gagal` dengan `klien` sama | kedua jaringan keluar lewat IP yang sama | ulangi dengan jaringan lain |
| Tidak ada `buka_gagal` baru, ada `gagal_tanpa_ip` di menit itu | header tidak sampai, semua pengunjung berbagi ember `tanpa-ip` | catat, bawa ke pemilik produk; bila batasnya terlalu ketat, angka dinaikkan lewat migration baru, BUKAN dengan membaca `x-forwarded-for` atau `x-real-ip` |
| Tidak ada baris sama sekali | RPC tidak terpanggil (token salah bentuk, frontend lama, atau galat jaringan) | periksa tab Network, ulangi |

Kedua pembukaan ini menambah satu kegagalan pada ember masing-masing jaringan; jauh di bawah batas 20 per 15 menit.

## 6. V5: sebelum terbit pertama tiap sekolah (RA2, D4, D7)

Alasannya: akun WaliKelas yang dibuat atau dipakai ulang (D4) oleh alur terbit adalah akun FIR biasa, jadi policy modul lain berlaku untuknya lewat PostgREST dengan JWT-nya sendiri. Akun baru diberi cakupan berawalan `nir:` (`PeriodeTerbit.jsx`, `cakupan: r.kelas.map((k) => 'nir:' + k.label)`), sehingga policy yang menyaring `kelas = any(my_cakupan())` tidak pernah cocok. Tetapi policy baca `mi_input`, `karakter_summary`, `schools`, `school_modules`, dan `profiles` tidak ada di repo, jadi bentuknya di produksi belum diketahui.

Skenario: bila di produksi ada policy yang memberi WaliKelas semua baris sekolah, atau memperlakukan cakupan (kosong atau tidak cocok) sebagai seluruh sekolah, wali kelas yang akunnya dibuat untuk rapor `nir` bisa membaca data modul lain seluruh sekolah.

Yang sudah diketahui dari repo dan diterima (arsitektur RA2): akun WaliKelas sekolah mana pun, termasuk akun `nir`, membaca `pa_lembaga` (angka agregat lembaga, tanpa baris per anak) dan `karakter_aspek_config`, `karakter_indikator_config` (konfigurasi, tanpa data siswa) milik sekolahnya.

**V5.1 Modul sekolah itu.** Ganti `<SCHOOL_ID>`:

```sql
select modul, aktif from public.school_modules where school_id = '<SCHOOL_ID>' order by modul;
```

Catat daftarnya. Bila sekolah hanya punya `nir`, tabel modul lain tidak berisi baris sekolah itu, tetapi V5.2 tetap dijalankan karena `profiles` dan `schools` berlaku untuk semua sekolah.

**V5.2 Policy lima tabel yang tidak ada di repo.**

```sql
select c.relname as tabel, c.relrowsecurity as rls, p.polname, p.polcmd,
       array(select coalesce(r.rolname, 'public') from unnest(p.polroles) as u(oid)
             left join pg_roles r on r.oid = u.oid) as peran,
       pg_get_expr(p.polqual, p.polrelid) as saringan
from pg_class c
left join pg_policy p on p.polrelid = c.oid
where c.oid in (select to_regclass(t) from unnest(array['public.mi_input', 'public.karakter_summary',
                'public.schools', 'public.school_modules', 'public.profiles']) as t)
order by 1, 3;
```

Bentuk ringkas yang disebut RA2 (`select polname, pg_get_expr(polqual, polrelid) from pg_policy where polrelid in ('public.mi_input'::regclass, ...)`) memberi isi yang sama, tetapi gagal bila salah satu tabel tidak ada; kueri di atas memakai `to_regclass` dan sekaligus menampilkan status RLS.

Cara membaca, hanya baris dengan `polcmd` `r` (select) atau `*` (semua) dan peran `authenticated` atau `public`:

| Saringan | Arti |
|---|---|
| memuat `auth.uid()` untuk baris milik sendiri, atau `is_admin_fammi()` | aman |
| memuat saringan peran yang tidak mengizinkan `WaliKelas` | aman |
| `kelas`/`kelas_id`/`scope_id` `= any(my_cakupan())` | aman untuk akun baru (cakupan `nir:` tidak cocok) |
| hanya `school_id = my_school_id()` pada `schools` atau `school_modules` | wajar: data tingkat sekolah |
| hanya `school_id = my_school_id()` pada `mi_input` atau `karakter_summary` | **bahaya**: data per siswa atau per kelas seluruh sekolah |
| `true`, atau ekspresi yang memberi baris saat cakupan kosong atau tidak cocok (mis. `cardinality(my_cakupan()) = 0 or ...`, `coalesce(..., true)`) | **bahaya** |
| `profiles` memberi semua profil satu sekolah | catat: wali kelas melihat nama, username, dan peran rekan sekolahnya |
| `rls` bernilai `false` | **bahaya**: semua baris terbuka bagi peran yang punya grant |

**Bila ada baris bahaya: jangan terbitkan sekolah itu.** Catat tabel, policy, dan saringannya, lalu bawa ke pemilik produk. Perbaikannya mengubah policy modul lain lewat migration terpisah, di luar cakupan modul `nir`.

**Temuan produksi 2026-12-17 dan perbaikannya.** Di produksi `karakter_summary_baca` (`sekolah_id = my_school_id() and status = 'disetujui'`) dan `mi_input_baca` (`sekolah_id = my_school_id()`) hanya menyaring sekolah. Di sekolah yang juga memakai modul Karakter, baris `karakter_summary` tingkat kelas memuat nama siswa (`top5_siswa_terendah` dan sejenisnya) serta kutipan pernyataan orang tua dan siswa. Migration `20261217100000_nir_tutup_baca_modul_lain.sql` menambahkan pengecualian ke kedua policy itu: akun WaliKelas yang SEMUA cakupannya berawalan `nir:` (akun yang dibuat CMS saat Terbitkan) tidak membaca kedua tabel. Akun WaliKelas modul lain, termasuk yang dipakai ulang lewat D4, tidak berubah. Jalankan migration itu sebelum Terbitkan pertama, lalu ulangi V5.2: saringan kedua policy harus diakhiri `NOT ( SELECT nir_akun_rapor_saja() ...)`. Bila V5.2 di sekolah lain menemukan tabel ketiga yang bahaya, tambahkan pengecualian yang sama lewat migration baru.

**V5.3 Tanda `modulLain` di layar Terbitkan CMS.** Di tabel "Akun wali kelas", chip "akun dipakai modul lain, akan masuk tampilan Rapor Karakter" muncul bila username wali kelas sudah ada sebagai WaliKelas sekolah ini, akun itu tidak dibuat di layar ini, dan cakupannya tidak memuat nilai berawalan `nir:`. Artinya akun itu dipakai modul lain sebelum `nir`. Sesudah diikat:

1. Saat masuk, `App.jsx` membawa akun itu ke dashboard Rapor Karakter secara eksklusif (`session.nir.walas`); tampilan modul lamanya tidak lagi terbuka dari akun itu.
2. Cakupan dan hak baca akun itu di modul lain tidak diubah. Aksesnya ke data modul lain sudah ada sebelum `nir` dan tetap seperti semula.
3. PIN tidak berubah dan akun itu tidak masuk Excel PIN baru. Bila wali kelas lupa PIN, pakai Reset PIN.

Sebelum menekan Terbitkan, pastikan ke sekolah bahwa wali kelas bertanda itu tidak lagi memakai tampilan modul lamanya. Bila masih memakai, jangan terbitkan dulu dan bawa ke pemilik produk (D4 bisa diubah pemilik produk, mis. akun terpisah untuk rapor).

**V5.4 Batas laju login Supabase Auth (D7, R2, T26).** D7 memutuskan PIN 6 angka tanpa CAPTCHA. Satu-satunya penahan tebakan PIN adalah batas laju bawaan Supabase Auth untuk masuk per IP, dan pengaturan itu hanya terlihat di Dashboard produksi. Pengaturannya berlaku untuk seluruh proyek, jadi bisa berubah karena kebutuhan modul lain tanpa ada yang menyentuh `nir`.

Skenario: batas masuk dinaikkan, misalnya untuk impor akun massal, lalu tidak dikembalikan. Penyerang yang menebak username dari pola D5 (`<kode_akun>.<nama-wali-kelas>`, mudah diturunkan dari nama guru) menebak PIN dari satu IP jauh lebih cepat, masuk sebagai wali kelas, lalu membaca nilai dan token seluruh kelas.

Langkah:

1. Dashboard > Authentication > Rate Limits (label menu bisa berubah antarversi Dashboard). Catat nilai batas untuk masuk (baris "sign-ups and sign-ins" atau padanannya) beserta satuannya, mis. "30 per 5 menit per IP". Saat dokumen ini ditulis, nilai bawaan Supabase untuk baris itu 30 permintaan per 5 menit per IP; cocokkan dengan teks keterangan di Dashboard, jangan dengan angka di sini.
2. Dashboard > Authentication > Attack Protection: catat apakah CAPTCHA menyala. Mati sesuai D7; bila menyala, form masuk FIR yang belum mengirim token CAPTCHA akan gagal untuk semua akun, jadi catat dan bawa ke pemilik produk.
3. Bandingkan dengan ambang. Pada 30 per 5 menit, satu IP mendapat paling banyak 8.640 tebakan sehari, jadi peluang menebak satu PIN dalam sehari sekitar 0,9% (8.640 dari 1.000.000), terlepas dari berapa akun yang disasar. Peluang itu naik sebanding dengan batasnya: 300 per 5 menit sudah sekitar 8% sehari dari satu IP. Penyerang dengan banyak IP tidak ditahan batas ini sama sekali (R2).
4. Bila nilainya sama dengan bawaan atau lebih ketat: catat dan lanjut. Bila lebih longgar: jangan terbitkan sekolah itu sampai pemilik produk memutuskan, dengan pilihan (a) kembalikan ke bawaan, (b) terima nilai itu dan catat sebagai keputusan baru yang merujuk D7 dan R2, atau (c) buka ulang D7 (CAPTCHA atau PIN lebih panjang).

Di lembar catatan tulis nilai yang terbaca, status CAPTCHA, dan rujukan "D7 / R2". Jangan menulis username atau PIN siapa pun.

## 7. Setup pertama SMA Telkom Bandung

Semua langkah di bagian ini dikerjakan Admin Fammi di Admin CMS > Rapor Karakter (NIR), tanpa SQL. Langkah 1 sampai 9 juga bisa diganti SQL seed (7b) bila bundle sekolah sudah ada di `web/nir-data-lokal/`; langkah 10 sampai 16 tetap di CMS. Tidak ada data Telkom yang terpasang otomatis oleh migration; template, master tindak lanjut, siswa, dan akun wali kelas tercipta dari langkah-langkah ini. Periode acuan: November 2026.

**Prasyarat**

- Bagian 1 sampai 5 runbook ini sudah lulus. Bagian 6 (V5) dijalankan di langkah 10 di bawah.
- Sekolah SMA Telkom Bandung sudah ada di Admin CMS > Sekolah & Modul. Bila belum, tambahkan di sana dulu; pemilih sekolah di layar NIR membaca daftar itu.
- Berkas dari sekolah:
  - akses ke folder Superhuman berisi tiga dokumen jenjang (judulnya memuat `(X)`, `(XI)`, `(XII)`), atau tiga CSV ekspor tabel `Approval Individu` bernama `X.csv`, `XI.csv`, `XII.csv` (3.5);
  - Excel kelengkapan dengan sheet `KELENGKAPAN PDF` (kolom Kelas, Wali Kelas, Kepala Sekolah, Tempat, Tanggal);
  - Excel database tindak lanjut dengan sheet `SMA Telkom Bandung` (kolom Indikator, Rubrik, Tindak Lanjut 1, Tindak Lanjut 2, Tindak Lanjut 3);
  - logo sekolah PNG, paling besar 512 KB (pilihan).
- Simpan berkas itu di komputer admin, bukan di folder repo. Salinan untuk uji lokal hanya di `web/nir-data-lokal/` (gitignored).

**Langkah**

1. **Aktifkan modul.** Tab Sekolah, pilih SMA Telkom Bandung. Di kartu Modul tekan Aktifkan modul. Chip berubah menjadi "Rapor Karakter aktif". Tombol ini memanggil `admin-actions` (3.4).
2. **Buat template.** Tab Template Laporan > Template baru. Wizard sembilan langkah:
   1. *Dasar*: nama template (mis. "Rapor Karakter Bulanan Wali Kelas SMA Telkom Bandung"), kode template huruf kecil dengan tanda hubung (tidak bisa diganti sesudah disimpan), centang jalur Superhuman dan CSV.
   2. *Dokumen contoh*: pilih "Folder Superhuman", folder, lalu dokumen jenjang X, lalu tabel siswa `Approval Individu`. Tanpa token: pilih "Unggah CSV (jalur cadangan)" dan unggah `X.csv`.
   3. *Karakter dan rubrik*: jalur Superhuman memilih tabel karakter dan tabel rubrik di dokumen, lalu Baca dari tabel Setup. Jalur CSV mengisi manual. Hasil yang diharapkan untuk Telkom: empat karakter (K1 Empati 3 indikator, K2 Inisiatif 3, K3 Resiliensi 3, K4 7 Kebiasaan Anak Indonesia Hebat 7), total 16 indikator. Nama tampil boleh disunting (mis. Resilience menjadi Resiliensi).
   4. *Pemetaan kolom*: di kartu Aturan pada layar yang sama, ubah "Nilai akhir" dan "Nilai karakter" ke cara kolom DULU (bawaan template baru adalah rata-rata, yang tidak memetakan kolom `GRAND PERSEN` dan `TOTAL Kx PERSEN`). Lalu tekan Usulkan otomatis. Usulan berurutan dari id kolom template lama, judul persis, judul bawaan, lalu judul mirip. Pada template baru, kolom Nama, Kelas, `GRAND PERSEN`, `TOTAL Kx PERSEN`, dan kolom indikator terisi dari judul bawaan bila tepat satu kolom cocok, dengan chip "tebakan dari judul, periksa". Periksa setiap baris; kolom yang belum terpetakan disebut di pesan kuning.
   5. *Skala dan aturan*: isi sesuai tabel "Nilai Telkom di wizard" di bawah. Bawaan template baru TIDAK sama dengan Telkom pada label skala, label sumber, cek silang, dan Berita Baik.
   6. *Sumber pendukung* (bawaan template baru: kelengkapan dan tindak lanjut lewat CMS, ubah ke `xlsx`): jenjang dibaca dari judul dokumen atau nama berkas; sumber kelengkapan `xlsx` dengan sheet `KELENGKAPAN PDF` dan akhiran label kelas ` - SMA Telkom Bandung`; tindak lanjut aktif, tiga tahap, sumber master `xlsx` dengan sheet `SMA Telkom Bandung`, indikator dicocokkan lewat teks persis.
   7. *Tampilan*: judul PDF, judul web, sapaan, nama berkas PDF, dan pesan WhatsApp bawaan wali kelas. Pesan wajib memuat `[LINK_LAPORAN]` dan `[NAMA_SISWA]`.
   8. *Sidik formula*: jalur Superhuman tekan Rekam sidik formula. Tabel sidik terisi untuk setiap kolom nilai yang dipetakan (nilai akhir, empat karakter, 16 indikator), tanpa chip merah "kosong". Sebelum merekam, centang tabel acuan yang ikut diawasi (Telkom: Nilai Karakter dan Kode Penilaian Approval Guru). Bila ada tabel acuan, pesan "Versi ini belum bisa diaktifkan" berarti ada tabel acuan yang belum terekam atau terbaca 0 baris; periksa id tabelnya lalu rekam ulang. Jalur CSV tidak bisa merekam sidik (3.5).
   9. *Uji dan simpan*: tekan Uji teks terpanjang sampai lolos (tidak ada teks yang meluber di rapor web maupun PDF), boleh juga Pratinjau dengan data contoh, lalu Simpan sebagai versi 1. Template tersimpan berstatus draf.

   **Nilai Telkom di wizard.** Acuan lengkapnya `web/src/pages/nir/lib/__fixtures__/template-telkom.json` (template yang lolos uji angka bundle). Isian yang berbeda dari bawaan template baru:

   | Langkah wizard | Isian | Nilai Telkom |
   |---|---|---|
   | Pemetaan kolom / Skala dan aturan | Nilai akhir | kolom (`GRAND PERSEN`) |
   | Pemetaan kolom / Skala dan aturan | Nilai karakter | kolom (`TOTAL K1 PERSEN` sampai `TOTAL K4 PERSEN`) |
   | Skala dan aturan | Cek silang nilai karakter dan nilai akhir | aktif, toleransi 0,0001 |
   | Skala dan aturan | Berita Baik wajib dari indikator tercapai | tidak (A2: perilaku skrip sekolah dipertahankan) |
   | Skala dan aturan | Label dan label sumber tingkat | Konsisten Muncul / `KONSISTEN MUNCUL` (1, hijau, tercapai); Sering Muncul / `SERING MUNCUL` (0,75, hijau, tercapai); Kadang Muncul / `KADANG MUNCUL` (0,5, merah, perlu perhatian); Belum Muncul / `BELUM MUNCUL` (0,25, merah, perlu perhatian); Belum Dinilai (0, abu, belum dinilai) |
   | Sumber pendukung | Cara membaca jenjang | dari dokumen, pola `\((?<jenjang>XII\|XI\|X)\)` dan `(?<jenjang>XII\|XI\|X)\.csv$`, urutan X, XI, XII |
   | Sumber pendukung | Sumber kelengkapan | `xlsx`, sheet `KELENGKAPAN PDF`, buang akhiran ` - SMA Telkom Bandung` |
   | Sumber pendukung | Sumber master tindak lanjut | `xlsx`, sheet `SMA Telkom Bandung`, cocokkan indikator lewat teks persis, 3 tahap |

   Label sumber wajib sama dengan teks di kolom Rubrik Excel tindak lanjut, karena kolom itu dicocokkan dengan label sumber tingkat. Yang lain (ambang 80 untuk badge dan warna bar, ambang karakter tercapai 0,75, Top 3, 3 baris perlu perhatian di PDF, tahan PDF 0,5, 20 siswa per halaman) sudah sama dengan bawaan.

   **Aturan kunci kelas Telkom.** Di langkah Sumber pendukung bagian Label kelas: teks yang dibuang `SMA Telkom Bandung` dan `Kelas` (satu per baris), sinonim `MIGO = MIGEO`, centang "Potongan pertama wajib sama dengan jenjang". Periksa di isian Coba label kelas: "Kelas XI MIGO 1" dan "Kelas XI - MIGEO - 1 - SMA Telkom Bandung" sama-sama menghasilkan `XI|MIGEO|1`. Tanpa sinonim itu kelas MIGO di Superhuman tidak bertemu kelas MIGEO di sheet kelengkapan dan muncul tanpa wali kelas. Jangan menerbitkan periode bila langkah 6 dan 7 di bawah tidak menunjukkan 31 kelas, semuanya dengan wali kelas.
3. **Aktifkan template.** Di daftar Template Laporan, baris versi 1, tekan Aktifkan. CMS menjalankan ulang Uji teks terpanjang dan memeriksa sidik tabel acuan; bila salah satu gagal, aktivasi ditolak dengan alasannya. Sesudah aktif, versi ini terkunci. Perubahan berikutnya lewat "Versi baru dari ini".
4. **Atur sekolah.** Tab Sekolah: pilih template dan versi yang baru aktif, isi Kode akun wali kelas (2 sampai 12 huruf kecil atau angka, mis. `telkombdg`; dikunci sesudah tersimpan karena menjadi awalan username), nama tampil sekolah, isian bawaan periode (kota, tanggal tanda tangan, kepala sekolah), lalu wali kelas per kelas lewat "Unggah sheet KELENGKAPAN (.xlsx)". Unggah logo sekolah (PNG, wajib: draf periode ditolak tanpa logo; cukup sekali, berlaku untuk semua siswa dan periode berikutnya). Tekan Simpan.
5. **Unggah master tindak lanjut.** Tab Tindak Lanjut: pilih template, Cakupan "Khusus SMA Telkom Bandung" (muncul sesudah langkah 4; pilih "Umum" hanya bila master yang sama berlaku untuk semua sekolah pemakai template). Di kartu Unggah Excel master, pilih berkas. Dialog "Tulis dan setujui N tindak lanjut?" muncul; tekan Tulis dan setujui. Baris dari Excel ini langsung disetujui (keputusan pemilik produk A4a, 2026-12-17) lewat `nir_setujui_tindak_lanjut`, dengan nama peninjau dan waktu tercatat. Yang diharapkan: angka "Menunggu persetujuan" 0 dan "Punya versi disetujui" sama dengan jumlah baris sheet yang terbaca. Baris yang disunting manual di layar ini kelak masuk sebagai versi baru berstatus menunggu, dan harus disetujui lewat tombol Setujui.
6. **Tarik periode.** Tab Penarikan Periode > Tarik periode baru. Langkah Sumber: Superhuman (pilih folder dan tiga dokumen jenjang) atau Unggah CSV (cadangan). Langkah Kelengkapan: unggah Excel kelengkapan, isi Label periode "November 2026", periksa kota, tanggal, kepala sekolah, dan wali kelas tiap kelas. Tekan Bangun dan validasi.
7. **Periksa validasi.** Tidak boleh ada galat. Angka acuan November 2026 (dari bundle, `docs/nir/angka-kunci.md`): 1.099 siswa, 31 kelas, Terbaik 516, Perlu Perhatian 109, Belum Lengkap 7, PDF ditahan 1. Peringatan "Formula di Superhuman berubah" berarti terbit akan diblokir; hentikan dan baca `docs/nir/panduan-admin.md` bagian template baru. Jalur CSV wajar memberi peringatan sidik tidak diperiksa.
8. **Konfirmasi identitas.** Tekan Cocokkan identitas. Pada periode pertama sekolah belum punya registri murid, jadi semua siswa masuk kelompok "Baru" dan "Perlu konfirmasi" kosong. Bila ada antrean (mis. nama ganda di satu sekolah), putuskan tiap baris, atau tekan "Jadikan siswa baru" untuk baris tanpa usulan. Lanjut ke Pratinjau.
9. **Pratinjau lalu simpan draf.** Periksa rapor web dan PDF beberapa siswa, termasuk siswa dengan PDF ditahan (Tahan PDF siswa ini / Lepas tahan PDF). Lanjut ke simpan draf, lalu Simpan draf. Draf belum terlihat oleh wali kelas maupun orang tua.
10. **Jalankan V5 (bagian 6)** untuk sekolah ini: V5.1, V5.2, V5.4, lalu V5.3 di layar berikutnya. Jangan lanjut bila ada hasil "bahaya".
11. **Buat akun wali kelas.** Di daftar periode tekan Terbitkan pada periode November 2026 (atau lanjutkan dari langkah Simpan draf). Tabel "Akun wali kelas" menampilkan username `<kode akun>.<nama-wali-kelas>` dan statusnya (akun baru, akun lama dipakai, sudah terikat). Tekan "Buat N akun wali kelas". Akun dibuat lewat `create-user` dengan PIN 6 angka acak (3.4).
12. **Unduh Excel username dan PIN, sekali saja (RA5).** Tekan Unduh Excel username dan PIN dan simpan berkasnya di tempat yang hanya bisa dibuka admin. PIN tidak disimpan di database maupun browser; begitu layar ditutup atau "Tutup dan hapus dari layar" ditekan, PIN tidak bisa ditampilkan lagi. CMS menahan tombol terbit sampai Excel diunduh (atau centang "PIN sudah saya catat di tempat aman tanpa mengunduh"), dan meminta konfirmasi bila admin pindah layar sebelum itu. PIN yang hilang dipulihkan lewat Reset PIN di tab Akun & Tautan, yang membuat PIN baru (PIN lama mati).
13. **Ikat akun dan terbitkan.** Tekan Ikat akun dan terbitkan. Bila terblokir, pesan di layar menyebut penghalangnya: draf belum lengkap, modul belum aktif, versi template belum aktif, formula berubah, tindak lanjut belum disetujui, jumlah tahap tidak sesuai, atau kelas tanpa akun. Sesudah berhasil muncul "November 2026 sudah terbit".
14. **Uji satu tautan.** Tab Akun & Tautan, salin tautan satu siswa, buka di ponsel. Pakai tautan ini untuk V3b langkah 2 bila belum dijalankan.
15. **Bagikan akun ke wali kelas.** Kirim username dan PIN ke tiap wali kelas secara pribadi (bukan di grup). Wali kelas masuk di `https://fammi.id` dengan username dan PIN sebagai kode khusus, lalu langsung masuk dashboard Rapor Karakter kelasnya.
16. **Wali kelas membagikan tautan.** Dari dashboard, per siswa: Kirim via WhatsApp (membuka WhatsApp tanpa nomor dengan pesan terisi; wali kelas memilih kontak orang tua), Salin tautan rapor, atau unduh PDF ber-QR. Download All membuat satu ZIP berisi PDF sekelas, tanpa siswa yang PDF-nya ditahan. Orang tua membuka `fammi.id/r/<token>` tanpa akun.

Bila sekolah atau berkasnya belum siap, seluruh alur ini bisa dilatih tanpa database di dev server: `?preview=nir-cms&data=telkom&mulai=awal` (lihat `docs/nir-new-intelligence-report.md`).

## 7b. Jalur cepat: SQL seed untuk setup pertama

Menggantikan langkah 1 sampai 9 bagian 7 dengan berkas SQL yang ditempel di SQL Editor. Hasilnya sama dengan jalur CMS: modul aktif, template versi 2 aktif, pengaturan sekolah (kode akun `telkombdg`, isian bawaan periode, wali kelas per kelas), 64 kunci master tindak lanjut (16 indikator x 4 rubrik) disetujui atas nama Admin Fammi, dan periode November 2026 berstatus Draf lengkap. Seed TIDAK membuat akun wali kelas dan TIDAK menerbitkan: PIN hanya boleh lahir di CMS dan tampil sekali di Excel unduhan, dan V5 dijalankan sebelum terbit.

SQL memanggil fungsi yang sama dengan CMS (`nir_mulai_draf`, `nir_simpan_draf_batch`, `nir_tutup_draf`, `nir_setujui_tindak_lanjut`) atas nama satu akun Admin Fammi lewat `request.jwt.claims`, jadi pemeriksaan di database tetap berlaku. Seed hanya untuk periode pertama: semua berkas menolak jalan bila sekolah sudah punya periode terbit, karena periode berikutnya butuh pencocokan identitas murid di CMS.

1. **Buat berkas.** Di folder `web`, dengan bundle di `web/nir-data-lokal/2_data_masukan`:

   ```
   npm run nir:seed-sql
   ```

   Skrip membangun dataset (angka harus sama dengan bagian 7 langkah 7: 1.099 siswa, 31 kelas, Terbaik 516, Perlu Perhatian 109, Belum Lengkap 7, PDF ditahan 1), menjalankan Uji teks terpanjang, lalu menulis `web/nir-data-lokal/seed/`: `01-setup.sql`, `02-draf-mulai.sql`, `03-siswa-1-dari-16.sql` sampai `16-dari-16` (masing-masing paling besar sekitar 250 KB, karena editor SQL Supabase menolak kueri sekitar 1 MB ke atas dengan pesan "Query is too large to be run via the SQL Editor"; perkecil lagi dengan `-- --batas-kb 200` bila perlu), `04-tutup-draf.sql`, dan `00-BACA.txt`. Folder itu gitignored dan BERISI NAMA SISWA: jangan di-commit, jangan dikirim lewat chat, hapus sesudah dipakai. Bila sekolah sudah memakai kode akun lain, tambahkan `-- --kode-akun <kode>`.
2. **Jalankan `01-setup.sql`.** Satu berkas per query baru. Sekolah dicari dari nama "SMA Telkom Bandung" dan Admin Fammi dari satu-satunya akun berperan `AdminFammi`; bila galat meminta, isi `p_admin_username` atau `p_school_id` di baris atas berkas. Hasil yang diharapkan: `status_template` aktif, `modul_aktif` 1, `master_disetujui` 32, `master_menunggu` 0.
3. **Unggah logo** bila kolom `ada_logo` false: Admin CMS > Rapor Karakter (NIR) > Sekolah. `02-draf-mulai.sql` menolak jalan tanpa logo.
4. **Jalankan `02-draf-mulai.sql`, semua `03-siswa-*` berurutan, lalu `04-tutup-draf.sql`.** Hasil terakhir wajib sama dengan baris "Angka acuan" di berkas itu, dengan `draf_lengkap` true dan `kelas_dengan_wali_kelas` 31. Menjalankan ulang `02` memulai upaya simpan baru, jadi semua `03` dan `04` diulang sesudahnya. Setiap berkas aman diulang. Membuat ulang berkas dengan `npm run nir:seed-sql` memberi id murid baru, jadi sesudahnya mulai lagi dari `02`; murid dari upaya lama dibuang `nir_tutup_draf`.
5. **Lanjutkan bagian 7 dari langkah 9**: di tab Penarikan Periode, periode November 2026 berstatus Draf dengan tombol Terbitkan. Periksa pratinjau beberapa siswa, jalankan V5 (langkah 10), lalu Terbitkan (langkah 11 sampai 16): CMS membuat akun wali kelas, Excel username dan PIN diunduh sekali, lalu Ikat akun dan terbitkan.

Seluruh urutan sudah diuji pada Postgres 17 (PGlite) dengan replika minimal Supabase: ketiga migration, `01` tanpa logo (ditolak di `02`), semua berkas dua putaran, penghalang terbit yang tersisa hanya `kelas_tanpa_akun`, dan `nir_rapor_publik` menjawab `tidak_berlaku` untuk token murid yang periodenya masih Draf.

**Gelar dan nama yang berubah.** Gelar wali kelas dan kepala sekolah adalah pilihan per sekolah (pemilik produk 2026-12-17: ada sekolah yang perlu gelar). Seed mempertahankan gelar; `-- --tanpa-gelar` membuang bagian sesudah koma dan gelar depan seperti "Hj.", lalu mencatat `tanpa_gelar` di isian bawaan sekolah. Di CMS pilihannya tombol "Gelar di nama" (Tampilkan gelar / Hapus gelar) di tab Sekolah dan di langkah Kelengkapan saat menarik periode; pilihan yang disimpan di tab Sekolah ikut dipakai saat sheet wali kelas berikutnya dibaca. Bila draf sudah tertanam lalu nama perlu diubah, perbarui sheet kelengkapan di bundle, buat ulang seed, dan jalankan `05-perbarui-nama-draf.sql` saja: berkas itu menyunting nama di `nir_kelas`, data siswa, `nir_periode`, `nir_periode_admin`, dan isian bawaan sekolah, tanpa menyentuh murid, nilai, atau token, dan menolak periode yang sudah terbit.

## 7c. Seed dari paket data sekolah lain (rubrik sendiri)

Untuk sekolah yang datanya datang sebagai paket olahan tim konten (`laporan_karakter.json`, folder `csv/` satu berkas per kelas, folder `tindak_lanjut/` satu CSV per kelompok rubrik), bukan bundle SMA Telkom Bandung. Satu kelompok rubrik menjadi satu template (`<kode akun>-<id rubrik>`, diturunkan dari template Telkom: skala, aturan, tampilan, pesan WhatsApp sama; instrumen, kolom CSV, dan jenjang milik paket) dan satu periode berkode akhiran (panduan admin bagian 3a).

1. Taruh paket di `web/nir-data-lokal/<folder>/` (gitignored, berisi nama siswa), lalu di folder `web`:

   ```
   npm run nir:seed-paket -- --paket nir-data-lokal/<folder> --kode-akun <kode>
   ```

   Pilihan: `--kode-bulan TTTT-BB` bila label periode paket tidak terbaca, `--tanpa-gelar`, `--batas-kb`, `--versi-template N` (7e). Skrip menolak jalan bila aturan paket (ambang 80, tercapai 0,75, tiga perlu perhatian di PDF, label kategori) berbeda dari template dasar, bila satu saja angka siswa hasil mesin berbeda dari angka paket, bila master tindak lanjut tidak lengkap, atau bila Uji teks terpanjang gagal.
2. Keluaran di `<folder>/seed/`: satu subfolder per rubrik berisi `01` sampai `04` seperti 7b, plus `00-BACA.txt`. Jalankan semua subfolder berurutan sampai `04-tutup-draf.sql` SEBELUM menerbitkan periode mana pun. `01` subfolder pertama memasang template bawaan sekolah; `01` subfolder berikutnya hanya memasang templatenya sendiri. Isian bawaan sekolah memuat kelas semua rubrik.
3. Terbitkan tiap periode di CMS seperti 7b langkah 5.

Sudah diuji pada PGlite dengan paket PAUD dua rubrik: kedua subfolder dua putaran, dua periode Draf lengkap, penghalang terbit yang tersisa hanya `kelas_tanpa_akun`. Template hasil seed berjalur CSV; penarikan berikutnya lewat Superhuman butuh versi template baru dengan pemetaan kolom Superhuman (wizard, Usulkan otomatis).

Template paket diturunkan dari template Telkom, jadi sejak 2026-12-17 ikut `tindak_lanjut.untuk = "semua"`: CSV `tindak_lanjut/` wajib memuat keempat kategori per indikator. Kalau template paket versi 1 sudah tertanam dengan isi lama, `01` menolak menimpanya; buat ulang seed dengan `--versi-template 2` (7e).

**Paket satu lembaga dengan beberapa sekolah** (bentuk KB dan TK Ashfiya, 2026-12-17: `sekolah` berupa larik, kelas dan siswa membawa `sekolah_id`, wali kelas berupa larik dua nama). Seed memecahnya per sekolah; tiap sekolah memakai kode akunnya sendiri dan template bawaannya sendiri:

```
npm run nir:seed-paket -- --paket nir-data-lokal/ashfiya-paket --kode-akun KB=kbashfiya,TK=tkashfiya --sheet-tindak-lanjut "<link spreadsheet master tindak lanjut>"
```

- CSV kelas dicari lewat kolom Kelas di setiap berkas `csv/`, jadi nama berkasnya bebas. Kelas yang berisi dua rubrik (reguler dan ABK) dipisah lewat kolom `Kelompok Rubrik`; tiap rubrik tetap periode sendiri, jadi wali kelasnya melihat kelas itu di dua periode (mis. "November 2026 TK B" dan "November 2026 TK B ABK").
- Rubrik `kebutuhan_khusus` mendapat `aturan.badge.terbaik = "tidak_ada"`: anak ABK tidak diperingkat di antara dua anak saja. Bila suatu bulan paket memberi Terbaik kepada anak ABK (karena tertinggi di kelas gabungan), seed berhenti di pembandingan angka dan aturan ini perlu ditinjau.
- Jenjang dibaca dari `kelas[].jenjang` paket lewat `sumber.jenjang.cara = "peta_kelas"`, karena nama kelas ("Kelompok Imam Bukhari") tidak memuat jenjang dan kuncinya melebihi 20 karakter kolom `nir_kelas.jenjang`.
- `--sheet-tindak-lanjut`: master diambil dari spreadsheet tim konten, bukan dari `tindak_lanjut/` paket. Untuk tiap rubrik dicari tab dan nilai kolom Kelas yang memuat SEMUA teks indikatornya; harus tepat satu, selain itu skrip berhenti. Template mencatat tab itu dan `saring: { kolom: "Kelas", nilai }`, jadi tombol "Tarik dari Google Sheet" di CMS membaca baris yang sama dan melewati baris rubrik lain di tab bersama tanpa galat. Tempel link spreadsheet sekali per template di tab Tindak Lanjut CMS.
- Teks indikator boleh sampai 170 karakter (batas keras, rubrik ABK 168). Hanya sampai 140 yang dijamin muat tanpa melihat isinya; di atas itu Uji teks terpanjang per template yang memutuskan, dan seed menjalankannya.

Diuji pada PGlite dengan paket Ashfiya (2 sekolah, 4 rubrik, 67 siswa): keempat subfolder dua putaran, 67 murid dengan token tetap, 240 master disetujui, rata-rata kelas sama dengan paket.

**Paket berskema SMA, satu rubrik untuk semua kelas** (bentuk TK Telkom Makassar, 2026-12-18: `rubrik` dan `karakter` di tingkat atas, tanpa `kelompok_rubrik`; `kelas[].jenjang` berisi TK A atau TK B). Seed membacanya sebagai satu kelompok rubrik `tunggal`: kode template sama dengan kode akun (`tktelkommks`), nama template tanpa keterangan rubrik, dan periodenya periode biasa tanpa akhiran (`2026-11`, "November 2026"). Hanya satu subfolder seed. Jenjang tetap dari `kelas[].jenjang` lewat `peta_kelas`. Tanpa `--sheet-tindak-lanjut`, master dibaca dari satu-satunya CSV di `tindak_lanjut/` apa pun namanya.

```
npm run nir:seed-paket -- --paket nir-data-lokal/tkmks-paket --kode-akun tktelkommks --sheet-tindak-lanjut "<link spreadsheet master tindak lanjut>"
```

SMP Telkom Makassar (2026-12-18) memakai bentuk yang sama dengan 5 karakter dan 19 indikator (`--kode-akun smptelkommks --batas-kb 600`, 8 berkas siswa untuk 959 siswa). Paket ini punya dua pasang nama kembar di kelas berbeda: pada periode pertama seed menjadikan masing-masing murid baru (sama dengan "Jadikan siswa baru" di CMS), dan `03` memakai id murid seed itu sendiri sebelum mencocokkan nama, jadi kembaran tidak pernah berbagi satu tautan. Seed ulang (7e) untuk periode yang SAMA memakai murid dari baris siswa lama berkunci sumber sama, jadi kembaran tetap memegang tautan masing-masing; untuk periode lain seed berhenti bila nama murid lama kembar, cocokkan lewat Tarik ulang di CMS.

SMP Telkom Bandung (2026-12-18) tidak datang sebagai paket olahan: paketnya disusun dari kolom APK sheet pengisian guru sekolah apa adanya, dengan indikator NA berlabel Belum Dinilai dan tidak ikut rata-rata (paket menyatakan `aturan.belum_dinilai_dalam_rata: "abaikan"`, keputusan pemilik produk 2026-12-18; jumlah indikator 7 Kebiasaan yang dinilai berbeda per kelas, 4 sampai 7), dengan skrip lokal di `nir-data-lokal/` yang mengikuti aturan hitung pengolah paket SMP, lalu ditanam dengan `--kode-akun smptelkombdg --batas-kb 600 --versi-template 2` (4 karakter, 16 indikator, 908 siswa; versi 1 sempat terbit dengan NA dihitung 0%, lalu ditarik terbit dan ditanam ulang). Teks indikatornya sama persis dengan SMP Telkom Makassar dan Padang, jadi tiga tab tindak lanjut sama-sama cocok; bila begitu, seed memakai tab yang namanya sama dengan nama sekolah di paket, dan tetap berhenti bila tidak ada satu pun.

## 7d. Tindak lanjut untuk semua indikator di draf yang sudah tertanam (2026-12-17)

Template Telkom versi 2 memberi tindak lanjut ke setiap indikator yang sudah dinilai: panduan penguatan untuk Belum dan Kadang Muncul, praktik baik untuk Sering dan Konsisten Muncul (panduan admin bagian 7). Draf November 2026 yang ditanam dengan versi 1 hanya menyimpan tindak lanjut perlu perhatian per siswa. Daftar itu dihitung saat penarikan, jadi drafnya wajib ditarik ulang.

1. Bila periodenya sudah Terbit: Periode > Tarik terbit dulu. Tautan orang tua tidak berubah, karena murid tetap sama.
2. Di folder `web`, buat ulang seed (`npm run nir:seed-sql`), lalu jalankan **hanya** `01-setup.sql`. Berkas ini memasang template versi 2, menjadikannya bawaan sekolah, dan menulis serta menyetujui 32 kunci master baru (Sering dan Konsisten Muncul). Kunci lama yang teksnya sama dilewati. Seed yang dibuat sebelum 2026-12-17 sore TIDAK BOLEH dipakai untuk `02` sampai `04`: id murid di berkas itu acak dan `nir_murid` tidak menolak nama kembar, jadi setiap siswa mendapat murid dan tautan kedua. Seed yang dibuat sesudahnya memakai ulang murid lama lewat `kunci_nama` (7e), tetapi Tarik ulang di CMS tetap jalur yang dianjurkan di sini karena pencocokan identitasnya juga menangkap ejaan nama yang berubah.
3. Periode > November 2026 > Tarik ulang. Di langkah Sumber, pilih template versi 2 dan unggah CSV X, XI, XII yang sama. Pencocokan identitas memakai murid yang sudah ada, sehingga tidak ada murid baru.
4. Pratinjau satu siswa: setiap indikator punya "Lihat praktik baik" atau "Lihat panduan penguatan", lalu Terbitkan seperti biasa.

## 7e. Data paket berubah sesudah seed tertanam (2026-12-17)

Dipakai saat tim konten mengirim paket pengganti untuk periode yang sudah ditanam lewat 7c, mis. Pembaruan 1 PAUD GISPI: siswa yang dicentang guru di dua kategori pada satu indikator sekarang mendapat kategori **paling akhir** di formulir (urutan Konsisten, Sering, Kadang, Belum), bukan yang tertinggi. Aturan itu diterapkan di pengolahan paket (`skrip/hitung_gispi.py --ganda terendah`, kini bawaan); mesin NIR membaca angka paket apa adanya.

1. Ganti `laporan_karakter.json` dan `csv/` di folder paket. `tindak_lanjut/` tetap kecuali paket pengganti menyertakannya. Simpan salinan lama di `nir-data-lokal/` saja.
2. Buat ulang seed. Bila seed lama sudah dijalankan dengan template versi 1 dan isinya berbeda (mis. sebelum tindak lanjut "semua"), pakai versi berikutnya:

   ```
   npm run nir:seed-paket -- --paket nir-data-lokal/<folder> --kode-akun <kode> --versi-template 2
   ```

   Skrip tetap berhenti bila satu angka siswa hasil mesin berbeda dari paket, jadi angka pengganti sudah diperiksa saat berkas ditulis. Versi 2 juga aman untuk sekolah yang belum pernah ditanam.
3. Bila salah satu periode sekolah itu sudah Terbit: Periode > Tarik terbit untuk SEMUA periodenya, karena seed menolak jalan selama ada periode terbit.
4. Jalankan semua folder `01` sampai `04` seperti 7c. `02` hanya menulis murid yang belum tercatat; `03` memakai id murid lama menurut `kunci_nama`, jadi tautan dan QR tidak berubah. Upaya simpan lama dibuang `nir_tutup_draf`.
5. Cocokkan baris "Angka acuan" di `04`, pratinjau siswa yang berubah, lalu Terbitkan. PDF siswa yang angkanya berubah wajib dibuat dan dibagikan ulang oleh wali kelas; tautan web langsung menampilkan angka baru.

Diuji pada PGlite dengan paket GISPI: seed lama lalu seed pengganti `--versi-template 2`, dan seed pengganti dua putaran pada basis kosong. Jumlah murid tetap 46, token tidak berubah, siswa periode tetap 46, kedua periode Draf lengkap memakai template versi 2.

## 7f. Riwayat bulan lalu untuk tren perkembangan (2026-12-18)

Dipakai bila sekolah menilai tiap bulan dan ingin rapor orang tua menampilkan grafik bulan ke bulan, sedangkan baru periode terbaru yang sudah terbit (kasus pertama: KB dan TK Ashfiya, November terbit, Agustus sampai Oktober menyusul). Prasyarat: migration `20261218100000` sudah jalan.

1. Susun satu folder paket per bulan lalu di `nir-data-lokal/`, bentuknya sama persis dengan paket periode terbit (`laporan_karakter.json`, `csv/` dengan judul kolom sama, `tindak_lanjut/`). Nilai siswa dari sumber bulan itu, aturan hitungnya sama dengan pengolah paket sekolah tersebut. Untuk Ashfiya: `node nir-data-lokal/ashfiya-tren/skrip/susun_riwayat.mjs` dari folder `web/` membaca tab "Pengisian Guru KB TK Ashfiya" (diunduh ke `nir-data-lokal/ashfiya-tren/sumber/pengisian.csv`) dan menulis `paket-2026-08`, `-09`, `-10`.
2. Buat seed per bulan dengan argumen yang SAMA dengan seed periode terbitnya, ditambah `--riwayat`:

   ```
   npm run nir:seed-paket -- --paket nir-data-lokal/ashfiya-paket --kode-akun KB=kbashfiya,TK=tkashfiya --sheet-tindak-lanjut "<link yang sama>" --riwayat nir-data-lokal/ashfiya-tren/paket-2026-08
   ```

   `--paket` hanya sumber template (harus identik dengan template di database), nilai siswa dari folder `--riwayat`. Kode periode dari label bulan paket riwayat (`2026-08-kb`, `-tka`, `-tkb`, `-tkbabk`). Skrip berhenti bila satu angka siswa berbeda dari paket riwayat. Berkas ditulis ke `<folder riwayat>/seed/`.
3. Jalankan `02` sampai `04` tiap subfolder (tidak ada `01-setup`). SQL menolak jalan bila template di database berbeda atau tidak aktif, bila tidak ada periode terbit template yang sama yang LEBIH BARU, atau bila ada siswa yang belum tercatat sebagai murid. Murid dipakai ulang lewat nama, jadi tautan dan QR tidak berubah. Periode terbit yang ada tidak disentuh.
4. Terbitkan tiap periode riwayat di CMS. Akun wali kelas sudah ada; terbit hanya mengikat kelas ke akunnya.
5. CMS > Rapor Karakter (NIR) > Sekolah > kartu "Tren perkembangan" > Tampilkan tren, untuk tiap sekolah (KB dan TK terpisah).

Hasil di rapor orang tua: rapor selalu membuka bulan terakhir tanpa pemilih periode, ada bagian Tren dengan grafik garis bulan ke bulan (Pencapaian atau satu karakter, dipilih lewat chip), dan rincian bulan terbuka saat titik atau nama bulan diketuk. Rencana tindak lanjut hanya ada untuk bulan terakhir; fungsi publik tidak mengirim tindak lanjut bulan lain. Grafik hanya membaca periode bertemplate sama dengan periode terbaru dan butuh paling sedikit dua bulan. PDF tidak memuat grafik tren. Dashboard wali kelas tidak berubah: tiap bulan tetap periode sendiri dengan PDF sendiri.

## 8. Lembar catatan

Isi setiap kali langkah V dijalankan. Jangan menulis nama siswa, token, PIN, alamat IP, atau nilai secret di sini.

| Tanggal | Pemeriksa | Langkah | Domain atau sekolah | Hasil | Tindakan |
|---|---|---|---|---|---|
| | | 1 migration (hasil kueri pemeriksa) | produksi | | |
| | | V1 | produksi | | |
| | | V2.0 | uji Deno lokal | | |
| | | 3.1 dan 3.2 secret dan deploy | `nir-superhuman` | | |
| | | V2 | `nir-superhuman` | | |
| | | 3.4 | `create-user`, `admin-actions` | | |
| | | V3 (header dan kode status `/r/`) | fammi.id | | |
| | | V3 (header dan kode status `/r/`) | vercel | | |
| | | V3b | fammi.id (domain yang terlihat, isi Storage, service worker) | | |
| | | V3b | vercel (domain yang terlihat, isi Storage, service worker) | | |
| | | V4 | produksi | | |
| | | V5.1 sampai V5.3 | SMA Telkom Bandung | | |
| | | V5.4 | produksi (batas masuk per IP, CAPTCHA; D7 / R2) | | |
| | | 7 setup (langkah terakhir yang selesai) | SMA Telkom Bandung | | |
| | | 7b seed (berkas terakhir yang selesai, angka acuan cocok?) | SMA Telkom Bandung | | |

## 9. Pembatalan

Pilih tingkat yang paling kecil yang cukup. Isi lengkap dan urutannya ada di `docs/nir/rollback.sql` (alasan urutan di arsitektur 10.1). Semua SQL dijalankan di SQL Editor, satu langkah per kali.

**9.1 Insiden tanpa menghapus data** (mis. tautan bocor massal, header `/r/` hilang sesudah rilis):

1. Satu siswa: tab Akun & Tautan > Ganti pada siswa itu. Tautan dan QR lama langsung mati. Lihat `docs/nir/panduan-admin.md`.
2. Satu sekolah: tab Sekolah > Matikan modul. Semua tautan orang tua sekolah itu menjawab "tidak berlaku", wali kelas kehilangan akses, terbit baru ditolak (D6). Menyalakan lagi memulihkan tautan yang sama.
3. Semua sekolah sekaligus:

   ```sql
   revoke execute on function public.nir_rapor_publik(text) from anon, authenticated;
   ```

   Halaman `/r/` lalu menampilkan keadaan gagal memuat (bukan isi rapor) di semua sekolah. Pulihkan dengan `grant execute on function public.nir_rapor_publik(text) to anon, authenticated;`, lalu ulangi V1.3 (hasilnya harus kembali tepat satu baris).

**9.2 Menarik satu periode yang salah terbit.** Tab Penarikan Periode > Tarik terbit pada periode itu. Periode kembali ke draf: wali kelas dan orang tua tidak lagi melihatnya, periode lain tetap tampil.

**9.3 Membongkar modul seluruhnya.** Langkah 3 dan 4 di bawah MENGHAPUS seluruh data modul `nir` dan tidak bisa dipulihkan.

1. Jalankan Langkah 1 `rollback.sql` (hanya membaca). Simpan daftar akun wali kelas yang diikat modul ini. Daftar itu bisa memuat akun lama yang dipakai ulang (D4), jadi periksa tanggal dibuat sebelum menghapus akun mana pun.
2. Jalankan Langkah 2 (cabut `school_modules` modul `nir`).
3. Jalankan Langkah 3 (hapus 13 tabel, urutan mengikuti foreign key).
4. Jalankan Langkah 4 (hapus 35 fungsi).
5. Jalankan Langkah 5 (pasang ulang `school_modules_modul_check` tanpa `nir`).
6. Periksa dengan kueri berikut (kueri pemeriksa bagian 1 tidak bisa dipakai karena membaca `nir_rahasia` yang sudah terhapus). Hasil yang diharapkan: `0`, `0`, `false`.

   ```sql
   select
     (select count(*) from pg_tables where schemaname = 'public' and tablename like 'nir\_%') as tabel,
     (select count(*) from pg_proc p join pg_namespace n on n.oid = p.pronamespace
       where n.nspname = 'public' and p.proname like 'nir\_%') as fungsi,
     (select pg_get_constraintdef(oid) like '%''nir''%' from pg_constraint
       where conname = 'school_modules_modul_check') as modul_nir;
   ```
7. Dashboard > Edge Functions > `nir-superhuman` > hapus fungsi. Dashboard > Edge Functions > Secrets > hapus `SUPERHUMAN_API_TOKEN`, lalu cabut tokennya di Superhuman.
8. Akun wali kelas yang memang dibuat hanya untuk modul ini dihapus lewat Admin CMS > Pengguna & Peran. Jangan menghapus akun yang sudah ada sebelum modul `nir`.
9. Frontend: selama kode modul masih ada di `master`, halaman `/r/` tetap terbuka tetapi menampilkan keadaan gagal memuat, dan menu Rapor Karakter (NIR) di CMS menampilkan galat baca. Menghapus kode dari `master` adalah keputusan pemilik produk terpisah.
