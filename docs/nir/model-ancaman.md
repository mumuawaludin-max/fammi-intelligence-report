# Model Ancaman Modul New Intelligence Report (`nir`)

Disusun 16 Desember 2026 oleh `nir-keamanan` (mode ancaman), fase 1 rencana induk `docs/nir-new-intelligence-report-plan.md`. Bagian 5 berisi kontrol wajib. Setiap kontrol adalah syarat lulus bagi agen pemiliknya dan diperiksa ulang di fase 2 (tinjauan migration) dan fase 5 (tinjauan akhir). Kontrol yang tidak dipenuhi dihitung sebagai temuan dengan tingkat yang tertulis di tabel ancaman.

## 1. Ruang lingkup

- Edge Function `nir-superhuman` (penarikan dari Superhuman Docs, token di secret server).
- Importer murni di browser Admin Fammi (`bangunDataset`), termasuk jalur cadangan CSV.
- Tabel `nir_*` di Postgres beserta RLS, fungsi SECURITY DEFINER, dan fungsi publik `nir_rapor_publik(token)`.
- Dashboard wali kelas (login, PIN 6 angka dari `create-user`).
- Rute publik `fammi.id/r/<token>` (React, tanpa login), di Hostinger (`web/public/.htaccess`) dan Vercel (`web/vercel.json`).
- PDF, QR, dan ZIP yang dibuat di browser.
- Data asli di `web/nir-data-lokal/`, fixture, dokumen, dan berkas yang di-commit.

## 2. Aset

| Aset | Lokasi | Yang boleh membaca |
|---|---|---|
| Nama dan nilai karakter 1.099 siswa | `nir_siswa_periode`, `nir_murid`, `nir_murid_alias`, `web/nir-data-lokal/` | Admin Fammi; wali kelas untuk kelasnya pada periode terbit; pemegang tautan untuk satu siswa itu pada periode terbit |
| Tautan orang tua (token) | kolom token siswa | Admin Fammi; wali kelas untuk kelasnya; fungsi publik hanya mencocokkan |
| Akun dan PIN wali kelas | Supabase Auth (hash), Excel hasil terbit | Wali kelas pemilik; PIN hanya terlihat sekali saat dibuat atau direset |
| Token API Superhuman | secret `SUPERHUMAN_API_TOKEN` | Edge Function saja |
| Template laporan dan master tindak lanjut yang belum disetujui | `nir_template`, `nir_tindak_lanjut` | Admin Fammi saja |
| Template pesan WhatsApp wali kelas | `nir_template_wa` | Wali kelas pemilik, Admin Fammi |
| Log akses | `nir_akses_log` | Admin Fammi |

## 3. Pelaku

| Kode | Pelaku | Kemampuan |
|---|---|---|
| P1 | Orang asing yang menebak tautan | memanggil `/r/` dan RPC publik dengan anon key, banyak IP |
| P2 | Pemegang PDF atau pesan WhatsApp yang diteruskan | memegang satu token sah |
| P3 | Wali kelas yang ingin melihat kelas lain | JWT sah, anon key, bisa memanggil PostgREST langsung |
| P4 | Akun peran lain di sekolah yang sama (Siswa, OrangTua, KepalaSekolah dari modul lain) | JWT sah dengan `school_id` sama |
| P5 | Akun sekolah lain | JWT sah, `school_id` berbeda |
| P6 | Pengunjung anon yang memanggil API Supabase langsung | anon key dari bundle JS, semua endpoint PostgREST dan RPC |
| P7 | Penyerang yang menyisipkan HTML lewat teks Superhuman atau template WhatsApp | mengubah isi dokumen Superhuman, nama, kolom AI, atau teks template |
| P8 | Orang dalam yang lalai (pengembang, agen) | commit, log, dokumen, berkas ekspor |

## 4. Tabel ancaman

Dampak: berat, sedang, ringan. Kemungkinan: tinggi, sedang, rendah (dinilai tanpa kontrol).

| ID | Pelaku | Jalur | Dampak | Kemungkinan | Kontrol |
|---|---|---|---|---|---|
| T01 | P1 | Menebak token secara massal lewat RPC `nir_rapor_publik` | berat, rapor siswa terbuka | rendah bila 128 bit, tinggi bila token pendek | K01, K02, K05, K06 |
| T02 | P1 | Menurunkan token dari nama dan kelas (id bundle `sha1(jenjang|kelas|nama)[:10]`) | berat, seluruh siswa bisa dihitung | tinggi bila id bundle dipakai ulang | K01, K03 |
| T03 | P2 | Membuka rapor dari PDF atau WhatsApp terusan, termasuk periode lain | sedang, satu siswa | tinggi (konsekuensi tanpa login) | K04, K07, K08, risiko sisa R1 |
| T04 | P1, P2 | Token bocor lewat header Referer, layanan QR atau font pihak ketiga, analytics, atau pelapor galat | sedang | sedang | K09, K10, K11, K12 |
| T05 | P1 | Mesin pencari mengindeks `/r/<token>` yang diposting di tempat publik | sedang | rendah | K09 |
| T06 | P1, P2 | Pratinjau tautan WhatsApp atau media sosial memuat nama siswa di `og:title` | sedang | rendah | K12 |
| T07 | P1, P6 | Enumerasi lewat beda pesan galat atau beda waktu jawab fungsi publik | sedang | sedang | K06 |
| T08 | P1 | Pemanggilan massal fungsi publik untuk menguras kuota atau menyapu token | ringan sampai sedang | sedang | K05 |
| T09 | P3 | Query langsung ke `nir_siswa_periode` tanpa filter kelas | sedang, 1.099 siswa | sedang bila RLS hanya per `school_id` | K13, K15, K18 |
| T10 | P3 | Membaca periode draf, template draf, atau master tindak lanjut belum disetujui | sedang | sedang | K16, K17 |
| T11 | P3 | Mengganti token siswa kelas lain, memilih nilai token sendiri, atau menulis nilai | sedang | sedang | K03, K19 |
| T12 | P4 | Membaca `nir_*` karena policy menyaring per `school_id` atau per peran `WaliKelas` saja | berat | sedang | K13, K15 |
| T13 | P5 | Membaca data sekolah lain | berat | rendah | K13, K15 |
| T14 | P6 | `select` langsung ke tabel `nir_*` lewat grant bawaan Supabase ke `anon` | berat | sedang | K14 |
| T15 | P6 | Memanggil fungsi `nir_*` selain fungsi publik (EXECUTE bawaan ke PUBLIC) | berat | sedang | K14, K20 |
| T16 | P6 | Fungsi SECURITY DEFINER dibelokkan lewat `search_path` | berat | rendah | K20 |
| T17 | P6, P3 | View tanpa `security_invoker` atau matview melewati RLS | berat | rendah | K14 |
| T18 | P8, P6 | Token Superhuman masuk bundle browser (variabel `VITE_*`), respons Edge Function, galat mentah, atau log | berat, workspace Superhuman semua sekolah | sedang | K21, K22 |
| T19 | P3, P4, P5 | Akun non-Admin memanggil `nir-superhuman`, atau peran dibaca dari `user_metadata` yang bisa diubah pengguna | berat | sedang | K23 |
| T20 | P3, P6 | Parameter liar ke Edge Function (URL bebas, id dokumen sembarang, respons raksasa) | sedang | rendah | K24 |
| T21 | P7 | HTML atau skrip lewat nama, kelas, kolom AI, catatan Superhuman, teks template CMS, master tindak lanjut | berat, XSS di sesi Admin Fammi berarti seluruh data | rendah sampai sedang | K25, K26 |
| T22 | P7 | Template WhatsApp memecah parameter `text`, menyisipkan tautan lain, atau menghapus placeholder | ringan sampai sedang | sedang | K27 |
| T23 | P7 | Nama berkas PDF atau entri ZIP berisi `../` atau karakter ilegal | ringan | rendah | K28 |
| T24 | P8 | Nama siswa asli ter-commit lewat fixture, dokumen, snapshot uji, pesan commit, atau masuk `dist/` lewat impor pratinjau | berat | tinggi (sudah terjadi, lihat bagian 6) | K29, K30, K31 |
| T25 | P8 | Nama siswa atau token tercatat di log Edge Function, konsol, `nir_akses_log`, atau log server web | sedang | sedang | K32, risiko sisa R3 |
| T26 | P1 | Menebak PIN 6 angka wali kelas lewat Supabase Auth | sedang, satu kelas | rendah sampai sedang | K33, risiko sisa R2 |
| T27 | P8 | Excel username dan PIN beredar atau tersimpan di tempat bersama | sedang | sedang | K33 |
| T28 | P2 | Data siswa tertinggal di localStorage, sessionStorage, IndexedDB, atau Cache Storage perangkat bersama | sedang | rendah sampai sedang | K11 |
| T29 | P1 | Halaman `/r/` dibingkai situs lain (clickjacking) atau dipalsukan untuk meminta data orang tua | ringan | rendah | K12 |
| T30 | P8 | Dependensi baru rentan atau berlisensi copyleft | sedang | rendah | K34 |

## 5. Kontrol wajib

Format: kontrol, syarat lulus yang bisa diperiksa, pemilik.

### A. Token dan tautan

**K01. Token acak 128 bit.** Token dibuat dari sumber acak kriptografis (`extensions.gen_random_bytes(16)` di Postgres, atau `crypto.getRandomValues` di server), 16 byte, dikodekan base64url tanpa padding (22 karakter, `^[A-Za-z0-9_-]{22}$`). Ada indeks unik pada kolom token. Tidak memakai `Math.random`, UUID v1, urutan, atau turunan data siswa.
Periksa: migration dan fungsi pembuat token; uji yang memastikan bentuk dan keunikan. Pemilik: `nir-database`.

**K02. Token tidak memuat dan tidak diturunkan dari data siswa.** URL hanya `https://fammi.id/r/<token>`, tanpa nama, kelas, NIS, atau id internal. QR berisi URL yang sama persis.
Periksa: `nir-pdf-qr` dan `nir-ui-rapor`. Pemilik: `nir-pdf-qr`, `nir-ui-rapor`.

**K03. Klien tidak pernah menentukan nilai token, dan id bundle tidak dipakai.** Token baru dibuat di server (default kolom atau fungsi `nir_ganti_token`). Parameter fungsi ganti tautan hanya id siswa, bukan nilai token. Kolom `id` dari `laporan_karakter.json` (sha1 nama, 40 bit) tidak diimpor ke tabel mana pun dan tidak dipakai sebagai token.
Periksa: grep importer untuk kolom `id` bundle; tanda tangan fungsi ganti tautan. Pemilik: `nir-database`, `nir-mesin`.

**K04. Tautan bisa dicabut dan dinonaktifkan.** Ganti tautan membuat token lama langsung tidak berlaku. Siswa nonaktif (lulus, pindah) dan sekolah yang modul `nir`-nya mati tidak tampil lewat token apa pun. Token tetap per siswa lintas periode, sesuai keputusan terkunci.
Periksa: uji fungsi publik dengan token lama, siswa nonaktif, dan modul nonaktif. Pemilik: `nir-database`.

### B. Fungsi publik `nir_rapor_publik`

**K05. Pembatasan laju.** Mengikuti pola `demo_verify` (migration `20261111100000`): kunci klien adalah HMAC dari IP, bukan IP mentah. Sumber IP hanya `cf-connecting-ip`; bila tidak ada, kosong, lebih dari 45 karakter, atau bukan alamat IP sah (gagal di-cast ke `inet`), permintaan masuk satu ember bersama `tanpa-ip`, sehingga teks acak di header tidak membuat ember baru per permintaan (temuan fase 3). Alamat sah dipakai dalam bentuk kanonik, IPv6 per awalan /64. `x-forwarded-for` (Gerbang 1) dan `x-real-ip` (temuan fase 2) TIDAK dipakai, karena klien bisa mengisi keduanya sendiri dan berganti ember di tiap permintaan. Tidak ada pembatas di depan pencarian: token sah selalu dilayani. Tiga lapis: (1) per klien, sesudah pencarian dan hanya untuk token yang tidak ditemukan, 20 gagal per 15 menit, dihitung dari tabel penghitung `nir_laju_klien` yang bertambah pada setiap kegagalan, juga selama batas menahan. Lapis ini sengaja tidak diperiksa sebelum pencarian (temuan CGNAT): satu IP publik bisa dipakai ratusan orang (operator seluler, Wi-Fi sekolah), jadi 20 token acak dari satu orang di jaringan itu akan menahan tautan sah semua orang tua di IP yang sama selama 15 menit, padahal menahan sebelum pencarian tidak menambah kerahasiaan token 16 byte acak. Akibat yang diterima: token lama (sesudah Ganti Tautan) dari klien yang sedang tertahan dijawab batas laju, bukan tidak berlaku. (2) Juga sesudah pencarian dan hanya untuk token yang tidak ditemukan, 500 gagal global per 10 menit atau 20 per 15 menit di ember bersama, sehingga token sah tetap dilayani selama batas aktif; (3) per (murid, klien), 60 pembukaan sah per 15 menit, dengan tanda `murid_ramai` di log bila satu murid dibuka 60 kali lintas klien (tanda saja, tidak menahan). Kegagalan berkepala IP diringkas satu baris `buka_gagal` per (klien, menit) dengan kolom `jumlah`, dan kegagalan ember `tanpa-ip` satu baris `gagal_tanpa_ip` per menit. Kedua jenis kegagalan itu dibersihkan setelah 14 hari (D8a), log lain setelah 90 hari (D8), penghitung setelah 15 menit. Pembukaan sah per token dicatat di `nir_akses_log` untuk mendeteksi penyapuan, paling banyak 300 baris `buka_ok` per murid per 15 menit lintas klien; di atas itu rapor tetap dikirim tanpa baris baru, supaya satu tautan sah yang dibuka dengan IP berganti tidak menumbuhkan log tanpa ujung (selama batas itu tercapai, lapis 3 murid tersebut tidak bertambah; yang dijaga ukuran log).
Periksa: isi fungsi `nir_klien` (tidak menyebut `x-forwarded-for` maupun `x-real-ip`, nilai bukan IP ke `tanpa-ip`), batas pencatatan `buka_ok`, urutan lapis di `nir_rapor_publik` (tidak ada `return` maupun pembacaan `nir_laju_klien` sebelum pencarian; syarat 20 per klien hanya di cabang token tidak ditemukan, untuk klien berkepala IP dan ember bersama), dan tabel `nir_laju_klien` (uji statis dan uji mutasi `web/scripts/nir/migration.test.js`). Header IP di produksi: `nir_klien` dicabut dari semua peran API, jadi `select public.nir_klien()` tidak bisa dipanggil dari luar. Buka `/r/` dengan token salah dari dua jaringan berbeda (mis. Wi-Fi dan data seluler), lalu di SQL Editor bandingkan kolom `klien` dua baris `buka_gagal` terbaru di `nir_akses_log` (satu baris ringkasan per klien per menit). Nilai berbeda berarti header sampai; tidak ada baris `buka_gagal` baru tetapi ada baris `gagal_tanpa_ip` di menit itu berarti semua pengunjung berbagi ember `tanpa-ip` (RA10 di arsitektur). Hasilnya dicatat di runbook. Pemilik: `nir-database`.

**K06. Galat seragam.** Token salah bentuk, tidak ada, sudah diganti, siswa nonaktif, periode bukan milik siswa, dan modul nonaktif menghasilkan jawaban yang identik (status HTTP, bentuk JSON, dan teks, misalnya "Tautan tidak berlaku"). Hanya batas laju yang boleh punya pesan sendiri. Semua keadaan "tidak ada" dan "tidak berlaku" melewati satu query pencarian yang sama, tanpa cabang kerja berat yang hanya jalan untuk token sah sebelum keputusan diambil.
Periksa: kode fungsi; uji yang membandingkan keluaran keempat keadaan. Pemilik: `nir-database`, `nir-ui-rapor` (teks di layar sama untuk semua keadaan).

**K07. Keluaran minimal dan hanya yang terbit.** Fungsi hanya mengembalikan data satu siswa pemilik token, hanya periode berstatus terbit, hanya baris tindak lanjut berstatus `disetujui`, dan salinan template yang tersimpan di periode itu. Daftar kolom ditulis eksplisit (tanpa `select *` dan tanpa `to_jsonb(baris)` utuh). Tidak ikut: siswa lain, peringkat, alias, catatan internal, baris mentah Superhuman, username atau id akun wali kelas, template draf.
Periksa: isi fungsi. Pemilik: `nir-database`.

**K08. Parameter periode divalidasi.** Bila fungsi menerima saringan periode, periode itu wajib milik sekolah siswa dan berstatus terbit; selain itu jawabannya sama dengan K06. RPC dipanggil lewat POST (bawaan `supabase.rpc`) supaya token tidak masuk URL log PostgREST.
Periksa: fungsi dan pemanggil di `nir-ui-rapor`. Pemilik: `nir-database`, `nir-ui-rapor`.

### C. Rute `/r/`

**K09. Noindex.** Header `X-Robots-Tag: noindex, nofollow, noarchive` untuk `/r/` di `web/public/.htaccess` dan `web/vercel.json` (dua tempat, sama), ditambah `<meta name="robots" content="noindex, nofollow">` yang dipasang React saat rute `/r/` terbuka.
Periksa: `curl -I` di `vite preview` dan isi kedua berkas konfigurasi. Pemilik: orkestrator (`.htaccess`, `vercel.json`), `nir-ui-rapor` (meta).

**K10. `Referrer-Policy: no-referrer` untuk `/r/`.** Di kedua berkas konfigurasi, ditambah `<meta name="referrer" content="no-referrer">` dari React. Semua tautan keluar dari halaman `/r/` memakai `rel="noopener noreferrer"`.
Periksa: header dan grep `target="_blank"` di `web/src/pages/nir/rapor/`. Pemilik: orkestrator, `nir-ui-rapor`.

**K11. Tanpa pihak ketiga dan tanpa penyimpanan.** Halaman `/r/` tidak memuat skrip, font, ikon, gambar, atau layanan QR dari domain luar; satu-satunya koneksi keluar adalah ke Supabase. Font Archivo dan ikon Material dibundel lokal. QR dibuat di browser dengan pustaka lokal, tidak pernah lewat API QR. Tidak ada analytics atau pelapor galat yang mengirim URL. Halaman tidak menulis data siswa ke localStorage, sessionStorage, IndexedDB, atau Cache Storage, dan tidak ada service worker yang scope-nya mencakup `/r/` (`buku-sw.js` tetap ber-scope `/buku`). Per 16 Desember 2026 `web/index.html` tidak memuat analytics; bila kelak ditambah, `/r/` wajib dikecualikan.
Periksa: tab Network dan Application di browser saat membuka `/r/`; grep `localStorage|sessionStorage|indexedDB|caches\.` di `web/src/pages/nir/rapor/`. Pemilik: `nir-ui-rapor`, `nir-pdf-qr`.

**K12. Meta generik, tanpa bingkai, tanpa permintaan kredensial.** `og:title`, `og:description`, dan `<title>` di `/r/` tidak memuat nama siswa (pratinjau WhatsApp hanya mengambil cangkang HTML). Header `X-Frame-Options: DENY` atau `Content-Security-Policy: frame-ancestors 'none'` untuk `/r/`. Halaman `/r/` tidak pernah menampilkan formulir login atau meminta data apa pun, supaya halaman tiruan yang meminta data mudah dikenali. `Cache-Control: no-store` untuk HTML `/r/` disarankan.
Periksa: header dan komponen rapor. Pemilik: orkestrator, `nir-ui-rapor`.

### D. Basis data dan RLS

**K13. Isolasi per kelas dan per sekolah.** Wali kelas membaca baris siswa hanya bila kelasnya terikat ke akunnya lewat kolom eksplisit (misalnya `nir_kelas.walas_profile_id = (select auth.uid())`), bukan sekadar `peran = 'WaliKelas'` atau `school_id = my_school_id()`. Peran lain di sekolah yang sama (KepalaSekolah, WakilKepalaSekolah, Yayasan, Siswa, OrangTua, dan peran modul `sw`/`wa`) tidak mendapat akses di versi pertama. Akun sekolah lain tidak mendapat apa pun. Hanya Admin Fammi yang lintas sekolah.
Periksa: setiap policy `nir_*`; uji statis yang membaca migration. Pemilik: `nir-database`.

**K14. Tidak ada akses langsung untuk anon.** Setiap tabel `nir_*` `enable row level security`, ditambah `revoke all on ... from anon` (dan dari `authenticated`, lalu grant ulang per kolom yang perlu), karena privilege bawaan Supabase memberi `anon` dan `authenticated` akses ke tabel baru di skema `public`. Tidak ada policy yang menyebut `anon` atau `public` sebagai role. View memakai `with (security_invoker = true)`. Tidak ada materialized view yang terbaca `anon` atau `authenticated`. Satu-satunya pintu anon adalah `nir_rapor_publik`.
Periksa: grep `to anon`, `to public`, `grant`, `create view`, `materialized` di migration. Pemilik: `nir-database`.

**K15. Pola InitPlan.** Policy memakai `(select auth.uid())` dan `(select public.is_admin_fammi())`, bukan pemanggilan per baris, sesuai pola YPT. Helper yang dipanggil dari fungsi ber-`search_path` kosong wajib ber-`search_path` tetap (catatan proyek: `is_admin_fammi()` mengikuti `search_path` pemanggil; pakai pembungkus seperti `buku_boleh_kelola()`).
Periksa: migration; `explain` bila database uji tersedia. Pemilik: `nir-database`.

**K16. Draf tidak terbaca selain Admin Fammi.** Periode draf, versi template yang belum dipakai periode terbit, dan master tindak lanjut selain `disetujui` hanya terbaca Admin Fammi. Policy wali kelas menyertakan syarat periode terbit.
Periksa: policy `nir_periode`, `nir_template`, `nir_tindak_lanjut`, `nir_siswa_periode`. Pemilik: `nir-database`.

**K17. Kolom sensitif tidak ikut grant umum.** Di tabel yang juga dibaca wali kelas (`nir_periode`, `nir_kelas`, `nir_murid`, `nir_siswa_periode`, `nir_tindak_lanjut`), grant `select` ke `authenticated` ditulis per kolom. Tabel yang RLS-nya hanya mengembalikan baris kepada Admin Fammi (`nir_template`, `nir_sekolah`, `nir_periode_admin`, `nir_murid_alias`, `nir_akses_log`) boleh memakai grant tingkat tabel, karena tidak ada baris yang sampai ke peran lain (disesuaikan di Gerbang 1). Kolom token hanya terbaca wali kelas untuk siswa yang periode terbit terbarunya ada di kelasnya, dan Admin Fammi. Wali kelas boleh membaca `kunci_sumber`, `kunci_nama`, dan `walas_kunci` pada baris kelasnya, karena isinya nama siswa kelasnya sendiri dan namanya sendiri. Kolom alias, catatan pencocokan identitas, dan sidik formula hanya untuk Admin Fammi (tabel admin-only). Query React wajib menyebut kolom, bukan `select('*')`.
Periksa: blok `grant` di migration (grant tingkat tabel hanya pada tabel admin-only); grep `select\(['"]\*` di `web/src/pages/nir/`. Pemilik: `nir-database`, `nir-ui-rapor`.

**K18. Hak tulis wali kelas sempit.** Wali kelas hanya boleh menulis baris `nir_template_wa` miliknya (`profile_id = (select auth.uid())`, dengan `with check` yang sama) dan memanggil fungsi ganti tautan untuk siswa kelasnya. Tidak ada policy `insert`, `update`, atau `delete` lain untuk wali kelas. Penulisan Admin Fammi lewat RLS `is_admin_fammi()`.
Periksa: semua policy tulis. Pemilik: `nir-database`.

**K19. Ganti tautan diperiksa di fungsi.** `nir_ganti_tautan(murid_id)` memeriksa sendiri bahwa pemanggil Admin Fammi atau wali kelas yang terikat ke kelas siswa itu pada periode terbit terbaru, membuat token di server (K03), dan mencatat kejadian di `nir_akses_log` tanpa nama.
Periksa: isi fungsi. Pemilik: `nir-database`.

**K20. Disiplin SECURITY DEFINER.** Setiap fungsi SECURITY DEFINER: `set search_path = ''`, semua nama objek berkualifikasi skema, memeriksa peran atau token sendiri di baris awal, `revoke execute ... from public`, lalu `grant execute` hanya ke role yang perlu (`anon` hanya untuk `nir_rapor_publik`). Fungsi tidak mengembalikan baris tabel utuh.
Periksa: grep `security definer` di migration lalu cocokkan dengan `revoke execute`. Pemilik: `nir-database`.

### E. Edge Function dan secret

**K21. Token Superhuman hanya di secret server.** Dibaca lewat `Deno.env.get("SUPERHUMAN_API_TOKEN")` di `supabase/functions/nir-superhuman/` saja. Tidak ada variabel `VITE_SUPERHUMAN*`, tidak ada token di `.env` yang di-commit, tidak ada token di respons, galat, atau log. Agen tidak pernah melihat atau menulis nilainya. Token yang diminta dari pemilik produk berlingkup baca saja.
Periksa: grep `SUPERHUMAN`, `VITE_` di `web/` dan di `dist/` hasil build; grep pola kunci di diff. Pemilik: `nir-integrasi-superhuman`.

**K22. Galat pihak ketiga tidak diteruskan.** Galat API Superhuman dipetakan ke kode tetap (`tidak_berizin`, `tidak_ditemukan`, `batas_laju`, `gagal_jaringan`, `format_berubah`). Badan respons mentah, header, dan URL permintaan tidak dikirim ke klien dan tidak dicatat.
Periksa: blok `catch` dan cabang status non-2xx. Pemilik: `nir-integrasi-superhuman`.

**K23. Pemeriksaan peran Admin Fammi di Edge Function.** JWT diverifikasi (`verify_jwt` aktif), lalu peran dibaca dari tabel `profiles` (`peran = 'AdminFammi'`) seperti `create-user`, bukan dari `user_metadata` atau klaim yang bisa diubah pengguna. Selain Admin Fammi: 403 dengan pesan tetap. CORS disalin inline di `nir-superhuman` (fungsi dideploy lewat editor Dashboard, yang tidak membundel `_shared/`), mengikuti pola `create-user`; daftar origin wajib sama dengan `create-user` (secret `ALLOWED_ORIGIN` yang sama ditambah `http://localhost:<port>`). Disesuaikan di Gerbang 1.
Periksa: kode awal handler; uji statis yang membandingkan blok CORS `nir-superhuman` dengan `create-user`. Pemilik: `nir-integrasi-superhuman`.

**K24. Validasi masukan dan batas ukuran.** Aksi dari daftar tetap. Id dokumen dan folder dicek pola. Host tujuan tetap host API Superhuman; klien tidak bisa mengirim URL bebas. Badan permintaan dibatasi (usulan 64 KB), respons Superhuman dibatasi ukuran dan jumlah baris (usulan 10 MB dan 5.000 baris per tabel), batas waktu per panggilan, ulang saat 429 dengan jumlah maksimum. Keluaran ke klien hanya kolom yang dibutuhkan importer (baris, struktur kolom, formula); data anggota workspace, email penyunting, dan izin dokumen dibuang.
Periksa: kode Edge Function dan ujinya. Pemilik: `nir-integrasi-superhuman`.

### F. Sanitasi keluaran

**K25. Teks data dirender sebagai teks.** Semua teks dari Superhuman, template, master tindak lanjut, dan template WhatsApp dirender lewat React escaping. Tidak ada `dangerouslySetInnerHTML`, `innerHTML`, `insertAdjacentHTML`, `document.write`, atau `srcdoc` berisi data di `web/src/pages/nir/` dan `web/src/pages/admin/screens/nir/`. Pola `innerHTML` di `4_kode/*.html` bundle tidak dipindahkan. Teks tidak diperlakukan sebagai Markdown atau HTML.
Periksa: grep pola tersebut. Pemilik: `nir-ui-rapor`, `nir-pdf-qr`, `nir-cms`.

**K26. Atribut dari data divalidasi.** Nilai yang masuk `style`, `href`, `src`, atau nama kelas CSS (misalnya warna kategori dari template) dicek pola sebelum dipakai (warna: `^#[0-9A-Fa-f]{6}$`). `href` hanya dibangun dari awalan tetap (`/r/`, `https://wa.me/?text=`). Bila PDF dibuat dari string HTML, semua nilai di-escape di satu fungsi yang diuji.
Periksa: komponen dan template PDF. Pemilik: `nir-ui-rapor`, `nir-pdf-qr`, `nir-cms`.

**K27. Placeholder WhatsApp aman.** Placeholder hanya `[NAMA_SISWA]` dan `[LINK_LAPORAN]` (tanpa `[USERNAME]`/`[PASSWORD]`, karena orang tua tidak punya akun). Penggantian memakai fungsi pengganti (`replaceAll(p, () => nilai)`) supaya pola `$&`/`$'` di nilai tidak ditafsirkan. Seluruh pesan di-`encodeURIComponent` satu kali setelah penggantian, lalu ditempel ke awalan tetap `https://wa.me/?text=` tanpa nomor. Pesan tanpa `[LINK_LAPORAN]` tidak bisa dikirim. Panjang template dibatasi di UI dan di check constraint (usulan 2.000 karakter). Template disimpan di `nir_template_wa`, bukan localStorage.
Periksa: fungsi pembentuk pesan dan ujinya (nama berisi `&`, `#`, `$&`, baris baru, emoji). Pemilik: `nir-ui-rapor`, `nir-database`.

**K28. Nama berkas aman.** Nama PDF dan entri ZIP dibersihkan dari `/`, `\`, `..`, karakter kendali, dan karakter terlarang Windows, dipotong panjangnya, dan dibuat unik bila kembar. PDF dan ZIP dibuat di browser dari data yang memang boleh dibaca akun itu, tidak diunggah ke Storage.
Periksa: fungsi nama berkas dan ujinya. Pemilik: `nir-pdf-qr`.

### G. Data asli, log, dan akun

**K29. Data asli hanya di `web/nir-data-lokal/`.** Folder itu tercantum di `web/.gitignore` (baris 33, sudah diperiksa), dan perubahan `.gitignore` itu di-commit lebih dulu daripada berkas `nir` lain. Commit menambahkan berkas per path, bukan `git add -A`.
Periksa: `git check-ignore -v web/nir-data-lokal/`; `git diff origin/master --stat`. Pemilik: orkestrator, `nir-rilis`.

**K30. Tidak ada nama siswa asli di berkas terlacak.** Fixture sintetis. Dokumen `docs/nir/`, definisi agen, CLAUDE.md, memori, nama uji, snapshot, pesan commit, dan PR memakai sebutan samaran (misalnya "siswa contoh 1, kelas X-9"). Satu uji membandingkan semua berkas terlacak di `web/src/pages/nir/` dan `docs/nir/` dengan daftar nama dari bundle, dilewati bila bundle tidak ada, dan pesan gagalnya hanya menyebut jumlah dan nama berkas, bukan nama siswa.
Periksa: uji tersebut dan pemeriksaan fase 5. Pemilik: `nir-mesin`, `nir-analis`, `nir-dokumentasi`.

**K31. Data bundle tidak masuk build produksi.** Pratinjau dev yang memakai data bundle memuatnya lewat impor dinamis yang dijaga `import.meta.env.DEV` atau lewat middleware dev server, tidak pernah impor statis dari `web/src/`. Setelah `npm run build`, pemindaian `dist/` terhadap daftar nama bundle menghasilkan nol (hanya jumlah yang dicetak).
Periksa: grep `nir-data-lokal` di `web/src/`; pemindaian `dist/`. Pemilik: `nir-ui-rapor`, `nir-cms`, `nir-qa`.

**K32. Log tanpa nama siswa dan tanpa token.** Edge Function dan kode browser tidak mencetak nama, nilai, atau token ke `console`; yang dicatat hanya jumlah dan kode. `nir_akses_log` menyimpan jenis kejadian, id internal, HMAC klien (bukan IP mentah), dan waktu; tanpa nama dan tanpa token utuh; dibaca Admin Fammi saja; ditulis lewat fungsi SECURITY DEFINER, bukan insert langsung; ada masa simpan: 90 hari (D8), dan 14 hari untuk ringkasan kegagalan `buka_gagal` dan `gagal_tanpa_ip` (D8a).
Periksa: grep `console.` di berkas `nir`; definisi tabel log. Pemilik: semua agen pengembang, `nir-database`.

**K33. PIN wali kelas.** PIN 6 angka dari `crypto.getRandomValues` (pola `create-user`), tidak disimpan di tabel `nir_*`, tidak dicatat di log, dan hanya muncul sekali di Excel yang dibuat di browser saat terbit atau reset. Layar CMS memberi peringatan bahwa berkas itu rahasia. Reset PIN tersedia per akun. Halaman login tidak membedakan "username tidak ada" dari "PIN salah".
Periksa: layar akun di CMS dan pemanggilan `create-user`. Pemilik: `nir-cms`.

### H. Dependensi

**K34. Lisensi dan kerentanan.** Dependensi runtime baru, langsung maupun transitif, hanya berlisensi permisif: MIT, BSD, ISC, Apache-2.0, Zlib, atau 0BSD (Zlib dan 0BSD ditambahkan 17 Desember 2026 untuk `pako` dan `tslib` yang ditarik `pdf-lib`); font OFL-1.1. Pustaka berlisensi ganda dipakai dengan lisensi permisifnya (contoh `jszip`: MIT). Tidak ada GPL atau AGPL murni. Daftar dependensi baru dan lisensinya, termasuk transitif, dicatat di dokumen modul (`docs/nir/arsitektur.md` bagian 11). `npm audit --omit=dev` tanpa temuan high atau critical dari dependensi baru.
Periksa: `package.json` diff, `npm ls <paket> --all` untuk dependensi transitif, kolom `license` tiap paket, `npm audit --omit=dev`. Pemilik: orkestrator, `nir-rilis`.

## 6. Temuan awal (sebelum ada kode modul)

| Tingkat | Berkas | Masalah | Perbaikan |
|---|---|---|---|
| sedang | `docs/nir-new-intelligence-report-plan.md` (3 baris di bagian 8), `.claude/agents/nir-analis.md`, `.claude/agents/nir-pdf-qr.md`, `.claude/agents/nir-qa.md` | Memuat nama siswa asli dari bundle sebagai contoh. Berkas ini belum terlacak tapi akan di-commit bersama branch | Ganti dengan sebutan samaran sebelum commit pertama (K30) |
| berat bila dipakai | `web/nir-data-lokal/4_kode/hitung_rapor_karakter.py:133` | Id siswa bundle = `sha1(jenjang|kelas|nama)[:10]`: deterministik, 40 bit, bisa dihitung siapa pun yang tahu nama dan kelas | Jangan impor atau pakai sebagai token (K01, K03) |
| sedang bila dipindah | `web/nir-data-lokal/4_kode/dashboard_template.html:138-163,181,247` | Prototipe memakai `innerHTML`, menyimpan template WhatsApp di localStorage, dan placeholder `[USERNAME]`/`[PASSWORD]` | Jangan dipindah apa adanya (K25, K27) |
| catatan | `web/nir-data-lokal/README.md` bagian "Yang belum ada" | Bundle meminta halaman siswa dibuka dengan login, bertentangan dengan keputusan terkunci "tanpa akun" | Diterima sebagai risiko sisa R1; template WhatsApp bawaan disesuaikan |
| ringan | `bundel-html-fammi5modul.zip` di akar repo | Tidak terkait `nir`, belum terlacak dan tidak di-ignore | Commit per path (K29) |
| catatan | `web/.gitignore` | Baris `nir-data-lokal/` ada di working tree tapi belum di-commit | Commit lebih dulu (K29) |

Yang sudah diperiksa dan aman per hari ini: `web/index.html` tidak memuat analytics atau skrip pihak ketiga; `web/public/.htaccess` belum punya aturan `/r/`; Edge Function `create-user` memeriksa `profiles.peran = 'AdminFammi'` dan membuat PIN dengan `crypto.getRandomValues`.

## 7. Risiko sisa dan hal yang butuh keputusan pemilik produk

- **R1. Tautan tanpa login (diterima, keputusan 16 Des 2026).** Siapa pun yang memegang PDF, QR, atau pesan WhatsApp terusan melihat rapor satu siswa itu untuk semua periode terbit selama tautan aktif. Mitigasinya K04, K07, dan K09 sampai K12. Ganti tautan oleh wali kelas atau Admin Fammi adalah jalur pemulihan.
- **R2. PIN 6 angka.** Sejuta kemungkinan per akun. Batas laju bawaan Supabase Auth per IP memperlambat penebakan dari satu sumber, tapi tidak menahan penyerang dengan banyak IP. Pilihan bila dinilai perlu: CAPTCHA Supabase Auth di form login, atau PIN lebih panjang. Perlu keputusan pemilik produk; tidak wajib untuk lulus.
- **R3. Token di path URL.** Token di `/r/<token>` tercatat di log akses Hostinger dan Vercel. Alternatif yang menutup jalur ini adalah fragmen (`/r/#<token>`), yang tidak dikirim ke server, tidak ikut Referer, dan tidak diambil pratinjau WhatsApp. Ini mengubah bentuk tautan yang sudah terkunci, jadi diajukan ke pemilik produk di Gerbang 1, bukan diwajibkan.
- **R4. Tautan tiruan.** Penipu bisa mengirim tautan mirip `fammi.id/r/...`. Di luar kendali kode. K12 (halaman asli tidak pernah meminta data) membantu orang tua mengenali halaman palsu.

## 8. Jadwal pemeriksaan

| Fase | Kontrol yang diperiksa `nir-keamanan` |
|---|---|
| 2 (migration) | K01, K03 sampai K08, K13 sampai K20, K27 (constraint), K32 (tabel log) |
| 2 (Edge Function, diperiksa ulang di 5) | K21 sampai K24 |
| 5 (akhir) | seluruh K01 sampai K34, ditambah pemindaian secret di diff dan `dist/`, pemindaian nama siswa di berkas terlacak, dan `npm audit --omit=dev` |
