# API Superhuman Docs untuk modul `nir`

Ditulis 16 Des 2026 oleh `nir-integrasi-superhuman`. Sumber: halaman resmi https://docs.superhuman.com/developers/apis/v1 (alamat lama https://coda.io/developers/apis/v1 dialihkan ke sana) dan spesifikasi OpenAPI https://coda.io/apis/v1/openapi.json, dibaca 16 Des 2026. Belum ada token sungguhan, jadi semua bentuk respons di bawah berasal dari dokumentasi, bukan dari panggilan nyata. Butir bertanda **[CEK]** wajib dicocokkan saat token pertama dipasang (bagian 5).

Kontrak Edge Function ada di `docs/nir/arsitektur.md` bagian 6. Dokumen ini hanya mencatat sisi API Superhuman yang dipakai fungsi itu.

## 1. Dasar

| Hal | Nilai |
|---|---|
| Host dan path dasar | `https://coda.io/apis/v1` (tertulis di halaman resmi). **[CEK A1]** |
| Autentikasi | header `Authorization: Bearer <token>` |
| Metode yang dipakai | `GET` saja. Modul ini tidak pernah menulis ke Superhuman. |
| Paginasi | respons daftar berisi `items`, `href`, `nextPageToken`, `nextPageLink`. Halaman berikut diminta dengan `pageToken=<nextPageToken>`; parameter lain diabaikan bila `pageToken` dikirim. Tanpa `nextPageToken` berarti halaman terakhir. `limit` di atas maksimum dipotong diam-diam, jadi berhenti hanya berdasarkan `nextPageToken`. |
| Batas laju (bisa berubah tanpa pemberitahuan) | baca data 100 permintaan per 6 detik; daftar dokumen 4 permintaan per 6 detik; tulis 10 per 6 detik (tidak dipakai). Berlaku per pengguna token, lintas dokumen. |
| 429 | badan `{ statusCode: 429, statusMessage: "Too Many Requests", message }`. Header `Retry-After` tidak disebut di spesifikasi. **[CEK A9]** |

Edge Function `nir-superhuman` menanggapi 429 dengan mengikuti `Retry-After` bila ada (maks 10 detik), selain itu jeda 1, 2, 4 detik ditambah jitter 0 sampai 250 ms, paling banyak 3 ulang. 502/503/504 dan galat jaringan diulang sekali setelah 1 detik. Anggaran total 40 detik per aksi, di bawah batas waktu Edge Function Supabase (150 detik paket gratis). Pengalihan HTTP tidak diikuti (`redirect: "manual"`), supaya token tidak pernah terkirim ke host lain.

## 2. Endpoint yang dipakai

| Aksi Edge Function | Endpoint | Parameter yang dikirim |
|---|---|---|
| `daftar-folder` | `GET /folders` | `limit=100`, `pageToken` |
| `daftar-dokumen` | `GET /docs` | `folderId`, `limit=100` (maks 100), `pageToken` |
| `struktur-dokumen` | `GET /docs/{docId}` | (tanpa) |
| | `GET /docs/{docId}/tables` | `limit=100`, `pageToken`. `tableTypes` sengaja tidak dikirim. **[CEK A2]** |
| | `GET /docs/{docId}/tables/{tableId}` per tabel | (tanpa); dipakai untuk `rowCount`, `tableType`, dan tabel induk view. **[CEK A3]** |
| | `GET /docs/{docId}/tables/{tableId}/columns` per tabel | `limit=100` (maks 100), `pageToken`. `visibleOnly` sengaja tidak dikirim, karena kolom `GRAND PERSEN`, `TOTAL Kx PERSEN`, dan `PERSENKxPy` di tabel Approval Individu tersembunyi di tampilan. |
| `tarik-baris` | `GET /docs/{docId}/tables/{tableId}/rows` | `valueFormat=simpleWithArrays`, `limit=<batas, maks 500>`, `pageToken`. `useColumnNames` tidak dikirim (bawaan `false`, kunci `values` = id kolom). `sortBy` tidak dikirim (bawaan: waktu dibuat, naik), sehingga urutan stabil antarhalaman. |
| `sidik-formula` | `GET /docs/{docId}/tables/{tableId}/columns` | seperti di atas; teks `formula` disidik |
| | `GET /docs/{docId}/tables/{acuanId}/rows` per tabel acuan | `valueFormat=simpleWithArrays`, `limit=500`, `pageToken` |

API tidak punya parameter untuk memilih kolom pada daftar baris. Edge Function menerima semua kolom, lalu hanya meneruskan `kolom_ids` yang diminta (K24). `kolom_ids` wajib di `tarik-baris` (1 sampai 80 id): permintaan tanpa daftar kolom ditolak `masukan_salah` sebelum API dipanggil, jadi tidak ada jalur yang mengembalikan seluruh kolom tabel (kolom catatan, kolom orang, dan sejenisnya). Tabel Setup ditarik dengan id kolom dari `template.sumber.tabel_setup.<jenis>.kolom` (`kolomUntukTarikSetup`).

Bentuk id menurut contoh di spesifikasi: dokumen `AbCDeFGH`, folder `fl-1Ab234`, tabel `grid-pqRst-U` (view berawalan `table-`), kolom `c-tuVwxYz`. Semuanya lolos pola di arsitektur 6.3 (`ID_DOKUMEN`, `ID_FOLDER`, `ID_TABEL`, `ID_KOLOM`). Id dari arsip dokumen X (mis. `grid-eelVGU_scS`, `c-r_YN5PnyH-`, `c--448obli_M`) juga lolos.

## 3. Contoh bentuk respons (dipangkas)

Isi rekaan; kunci mengikuti skema OpenAPI. Kunci yang tidak dipakai fungsi ditandai `...`.

`GET /folders`

```json
{ "items": [ { "id": "fl-1Ab234", "type": "folder", "name": "Rapor Karakter", "browserLink": "...", "workspace": { "id": "ws-...", "type": "workspace" } } ],
  "href": "...", "nextPageToken": "eyJsaW1pd..." }
```

`GET /docs?folderId=fl-1Ab234`

```json
{ "items": [ { "id": "AbCDeFGH", "type": "doc", "name": "Penilaian Karakter (X)", "owner": "...", "ownerName": "...",
               "createdAt": "2026-07-01T01:00:00.000Z", "updatedAt": "2026-11-30T08:00:00.000Z",
               "folderId": "fl-1Ab234", "workspaceId": "ws-...", "browserLink": "...", "...": "..." } ] }
```

`GET /docs/{docId}/tables`, lalu `GET /docs/{docId}/tables/{tableId}`

```json
{ "items": [ { "id": "grid-pqRst-U", "type": "table", "tableType": "table", "name": "Approval Individu", "parent": { "id": "canvas-...", "type": "page" } } ] }

{ "id": "table-AbC123", "type": "table", "tableType": "view", "name": "Data Siswa untuk Guru", "rowCount": 386,
  "parentTable": { "id": "grid-pqRst-U", "type": "table" }, "displayColumn": { "id": "c-..." }, "...": "..." }
```

`tableType` bernilai `table`, `view`, atau `database`. Nama kunci `parentTable` untuk view tidak tercantum di daftar kunci wajib skema Table. **[CEK A3]**

`GET /docs/{docId}/tables/{tableId}/columns`

```json
{ "items": [
  { "id": "c-tuVwxYz", "type": "column", "name": "Nama", "format": { "type": "text", "isArray": false }, "display": true },
  { "id": "c-q_W8hsYm", "type": "column", "name": "GRAND PERSEN", "format": { "type": "percent" },
    "calculated": true, "formula": "Average(thisRow.[TOTAL K1 PERSEN], ...)" } ],
  "nextPageToken": "..." }
```

`format.type` salah satu dari `text, person, lookup, number, percent, currency, date, dateTime, time, duration, email, link, slider, scale, image, imageReference, attachments, button, checkbox, select, packObject, reaction, canvas, other`. `calculated` dan `formula` hanya ada pada kolom berformula. **[CEK A8]** untuk bentuk teks formula.

`GET /docs/{docId}/tables/{tableId}/rows?valueFormat=simpleWithArrays`

```json
{ "items": [ { "id": "i-tuVwxYz", "type": "row", "name": "...", "index": 1, "createdAt": "...", "updatedAt": "...", "browserLink": "...",
               "values": { "c-tuVwxYz": "NAMA SISWA", "c-q_W8hsYm": 0.7857142857142857, "c-CiRNVlkP": "1,0", "c-Kelas": "Kelas X-1" } } ],
  "nextPageToken": "...", "nextSyncToken": "..." }
```

`valueFormat` bernilai `simple` (bawaan), `simpleWithArrays`, atau `rich`. Dengan `simpleWithArrays`, sel bernilai ganda (lookup, select ganda) dikirim sebagai larik.

## 4. Yang dilakukan Edge Function terhadap respons

- Hanya kunci kontrak arsitektur 6.3 yang keluar. `owner`, `ownerName`, `browserLink`, `href`, `workspace`, `parent` halaman, ikon, dan metadata lain dibuang.
- Nilai sel lewat `nilaiSederhana()`: primitif apa adanya, larik menjadi larik teks/angka, objek menjadi teks lewat `keTeks()` (daun teks dan angka digabung spasi, tanpa kunci `@...`, `url`, `href`, `email`, `id`). Implementasi kembarnya ada di `web/src/pages/nir/lib/superhuman/sidik.js`, dengan vektor bersama `sidik.vektor.json` yang diuji di Node dan Deno.
- Sidik formula: sha256 dari teks formula setelah semua spasi dihapus. Sidik tabel acuan: sha256 dari `JSON.stringify` larik baris (urutan API), tiap baris larik `keTeks(nilai)` menurut `kolom_ids`.
- Batas ukuran: 10 MB per respons API, dan 10 MB per daftar (satu tabel, satu folder, satu dokumen) yang dijumlahkan lintas halaman di `semuaHalaman`. Lewat dari itu `terlalu_besar` (413). Untuk tabel acuan di `sidik-formula`, tiap baris dipangkas ke `kolom_ids` sebelum disimpan (`pangkasBarisAcuan`), jadi kolom lain tidak menumpuk di memori. `tarik-baris` hanya satu halaman per panggilan; paginasinya di adaptor browser.
- Pemeriksaan peran: fungsi memakai `SUPABASE_ANON_KEY` ditambah JWT pemanggil, lalu membaca `profiles.peran` milik pemanggil lewat RLS (pola `create-user`). Service role key sengaja TIDAK dipakai (keputusan orkestrator 16 Des 2026): fungsi ini tidak menulis ke database, dan RLS `profiles` sudah membatasi pembacaan ke baris sendiri. Selain `AdminFammi` ditolak `bukan_admin` (403).
- Galat API dipetakan ke kode tetap: 401/403 `tidak_berizin`, 404/410 `tidak_ditemukan`, 429 setelah ulang `batas_laju`, 5xx atau batas waktu `gagal_jaringan`, 3xx, 400, bukan JSON, atau bentuk tak terduga `format_berubah`.

## 5. Asumsi yang wajib dicek dengan token sungguhan

Cara mengecek: pasang secret, buka CMS layar Integrasi Superhuman, jalankan Uji koneksi, lalu struktur dokumen kelas X. Bandingkan dengan arsip `web/nir-data-lokal/6_arsip_superhuman/struktur_tabel_dan_formula/catalog.json` (53 tabel, 3.980 kolom di dokumen X).

| No | Asumsi | Akibat bila salah | Tempat mengubah |
|---|---|---|---|
| A1 | Host API `https://coda.io/apis/v1`. Contoh `href` di spesifikasi sudah memakai `https://docs.superhuman.com/apis/v1/...`. | Bila host lama mengalihkan, semua aksi `format_berubah` (pengalihan tidak diikuti). | konstanta `API_DASAR` di `index.ts` |
| A2 | `GET /tables` tanpa `tableTypes` mengembalikan tabel dan view. | View tidak terdaftar; pemetaan lewat `view_setara` gagal, tabel utama tetap jalan. | `aksiStrukturDokumen` |
| A3 | `rowCount`, `tableType`, dan `parentTable` hanya ada di detail tabel; nama kunci induk view adalah `parentTable`. | `induk_id` selalu null (hanya label layar). Bila daftar tabel sudah memuat `rowCount`, satu panggilan per tabel bisa dihemat. | `aksiStrukturDokumen` |
| A4 | API tidak membedakan teks biasa dan teks kaya pada kolom `text`; `teks_kaya` hanya `true` untuk `canvas`. Kolom Kelas (teks kaya di arsip MCP) dengan `simpleWithArrays` dikirim sebagai teks biasa. | Bila dikirim sebagai objek, `keTeks` sudah meratakannya. Bila dikirim sebagai Markdown, kunci kelas bisa memuat tanda `*` atau `_`; tambahkan pembersih di adaptor. | `petakanKolom`, `nilaiBaris` |
| A5 | Kolom persen dikirim sebagai pecahan (`0.7857...`) dan sebagian kolom indikator sebagai teks berkoma (`"1,0"`), seperti temuan analisis dari jalur MCP. | Mesin membaca keduanya lewat `format_nilai: "otomatis"`; bentuk lain (mis. `"78,57%"`) juga terbaca. Bentuk di luar itu muncul sebagai `nilai_tak_terbaca`. | tidak perlu, kecuali bentuk baru |
| A6 | Maksimum `limit` daftar baris tidak tercantum; fungsi meminta 500. | API memotong diam-diam; jumlah halaman bertambah, hasil tetap lengkap. | tidak perlu |
| A7 | `nextPageToken` paling panjang 512 karakter dan hanya berisi `A-Z a-z 0-9 _ = + / . -`. | Halaman kedua ditolak `masukan_salah` di klien dan fungsi. | `POLA.TOKEN_HALAMAN` di `index.ts` dan `klien.js` (diuji sama) |
| A8 | Teks formula REST berbeda dari arsip MCP (`ref{columns/...}` vs `thisRow.[...]`). | Sidik template Telkom selalu `berubah` di jalur API sampai wizard menangkap ulang lewat `sidik-formula` (arsitektur 6.3). Ini memang diharapkan. | wizard CMS |
| A9 | 429 tidak selalu membawa `Retry-After`. | Tidak ada; fungsi memakai jeda 1, 2, 4 detik. | tidak perlu |
| A10 | Token baca saja bisa memanggil `GET /folders` tanpa `workspaceId`. | Uji koneksi gagal `tidak_berizin` atau daftar kosong walau dokumen bisa dibaca. Pilihan: tambah secret id workspace, atau biarkan admin menempel id folder. | `aksiDaftarFolder` |
| A11 | Struktur dokumen X (53 tabel) selesai dalam anggaran 40 detik: sekitar 160 permintaan dengan 4 paralel, di bawah batas baca 100 per 6 detik. | `gagal_jaringan` atau `batas_laju` di layar struktur. Pilihan: tambah parameter opsional untuk membatasi tabel yang dibaca kolomnya. | `aksiStrukturDokumen`, `BATAS.PARALEL` |
| A12 | Folder berisi kurang dari 400 dokumen (batas daftar dokumen 4 permintaan per 6 detik). | `batas_laju` pada `daftar-dokumen`. | tidak perlu untuk satu sekolah |
| A13 | Kunci `values` pada baris memakai id kolom bila `useColumnNames` tidak dikirim. | Semua nilai `null`; galat muncul sebagai `kolom_tidak_ada` atau nilai kosong di validasi mesin. | `aksiTarikBaris` |

## 6. Pemasangan

1. Pemilik produk membuat token API di pengaturan akun Superhuman, dibatasi baca saja dan sebaiknya hanya untuk folder rapor sekolah. Nilai token tidak pernah ditempel di chat, repo, atau kode browser.
2. Supabase Dashboard > Project Settings > Edge Functions > Secrets: tambah `SUPERHUMAN_API_TOKEN`. `ALLOWED_ORIGIN` sudah ada (dipakai `create-user`).
3. Supabase Dashboard > Edge Functions > Deploy a new function > Via Editor: nama `nir-superhuman`, tempel isi `supabase/functions/nir-superhuman/index.ts`, biarkan "Verify JWT" aktif, Deploy. Berkas `index.test.ts` tidak ikut ditempel.
4. Masuk CMS sebagai Admin Fammi, layar Integrasi Superhuman, Uji koneksi. Tanpa secret, layar menampilkan "secret SUPERHUMAN_API_TOKEN belum dipasang".
5. Cocokkan asumsi bagian 5, lalu tangkap ulang sidik formula template Telkom lewat wizard.

Uji lokal tanpa token (tidak memanggil Superhuman):

```
cd web && node --test src/pages/nir/lib/superhuman/superhuman.test.js
deno check supabase/functions/nir-superhuman/index.ts
deno test --allow-read --allow-env supabase/functions/nir-superhuman/index.test.ts
```

Rekaman `web/src/pages/nir/lib/superhuman/__rekaman__/fungsi-nir-superhuman.json` (keluaran fungsi, dipakai uji adaptor) ditulis ulang dengan `NIR_TULIS_REKAMAN=1` plus `--allow-write` pada perintah `deno test` di atas.
