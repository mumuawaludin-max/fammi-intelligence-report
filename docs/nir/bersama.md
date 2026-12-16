# NIR: modul bersama (`web/src/pages/nir/bersama/`)

Ringkasan API untuk agen nir-ui-rapor, nir-pdf-qr, dan nir-cms. Pemilik folder: nir-ui-rapor. Ekspor di bawah dianggap stabil; mengubah nama atau bentuknya wajib lewat orkestrator karena dipakai lintas agen. Rujukan: `docs/nir/arsitektur.md` bagian 8.4, 9, 11.

## Berkas

| Berkas | Isi |
|---|---|
| `tautan.js` | tautan rapor, token, saringan logo (K02, K10, K26) |
| `ikonMaterial.js` | data path ikon Material Filled untuk React dan pdf-lib |
| `LICENSE-material-design-icons.txt` | teks Apache 2.0, wajib ikut bila data ikon disalin |
| `Ikon.jsx` | komponen SVG inline dari `ikonMaterial.js` |
| `warna.js` | palet `--nir-*` dalam hex dan pemetaan kode warna kategori |
| `../nirTokens.module.css` | class `.scope` dengan custom property `--nir-*` |
| `font.js` | dihapus 2026-12-17: font modul ikut token global Google Sans Flex |
| `supabaseTiruan.js` | Supabase tiruan di memori untuk pratinjau dev dan uji |
| `semaiTiruan.js` | mengisi tiruan lewat alur CMS yang sama dengan produksi |
| `Ui.jsx` | komponen dasar rapor dan dashboard: `Kartu`, `IkonKotak`, `BarPersen`, `LabelKategori`, `LabelStatus`, `Lencana`, `Pemilih`, `KeadaanPesan`, `Kerangka`, `Tombol` (rincian di bawah) |
| `ui.module.css` | gaya komponen `Ui.jsx`; hanya `var(--nir-*)`, keadaan lewat atribut `data-nada`, `data-tebal`, `data-jenis`, `data-gaya` |
| `bundleDev.js` | dev saja. `muatBundleDev(template)` memuat bundle lokal lewat `/__nir-bundle/` dan memilih berkas menurut nama sheet template; `LABEL_BUNDLE` label netral bundle |
| `masterPratinjau.js` | dev dan uji. `saringMasterPratinjau({ dataset, master })` membuang master yang belum disetujui sebelum ditanam; `catatanMasterDibuang(hasil, nama)` kalimat bilah pratinjau; `statusMaster(m)` |
| `SemaiPreview.js` | dev saja. `siapkanPratinjau(sumber)` membangun Supabase tiruan berisi periode terbit per sumber (cache per sumber); `penandaSumber(sumber)` penanda Data contoh atau Data asli lokal; `SUMBER_PRATINJAU` daftar `&data=` |
| `BilahPreview.jsx` | dev saja. Bilah kontrol pratinjau: judul, penanda sumber, pilihan parameter URL, catatan |
| `preview.module.css` | gaya `BilahPreview.jsx` (`.bilah`, `.penanda`, `.penandaAsli`, `.pilih`, `.catatan`, `.memuat`) |

## tautan.js

- `ASAL_RAPOR`, `POLA_TOKEN`: diekspor ulang dari `lib/kontrak.js`.
- `ASAL_SUPABASE`: `VITE_SUPABASE_URL` tanpa garis miring akhir; cadangan sama dengan `lib/supabase.js`.
- `JALUR_LOGO = "/storage/v1/object/public/school-logos/"`.
- `ATRIBUT_TAUTAN_KELUAR`: `{ target: "_blank", rel: "noopener noreferrer" }` (beku). Sebarkan ke setiap `<a>` ke luar; uji K10 memindai seluruh `pages/nir/`.
- `tokenSah(token) -> boolean`.
- `tautanRapor(token) -> "https://fammi.id/r/<token>"`. Melempar `Error("nir:token_tidak_sah")` bila token tidak cocok `POLA_TOKEN`. Ini nilai yang dimasukkan ke QR dan pesan WA; asal tetap fammi.id di semua lingkungan.
- `tokenDariPath(pathname) -> string | null`: hanya `/r/<token>` atau `/r/<token>/`.
- `logoAman(url, asalSupabase = ASAL_SUPABASE) -> string | null`: https, awalan `<asal>/storage/v1/object/public/school-logos/`, sisa `[A-Za-z0-9._/-]{1,200}` tanpa `..`, tanpa query, hash, atau userinfo. Padanan saringan di `nir_mulai_draf`.

## ikonMaterial.js dan Ikon.jsx

- `KOTAK_IKON = 24` (viewBox `0 0 24 24`).
- `LISENSI_IKON`: catatan lisensi singkat.
- `IKON_MATERIAL`: `Record<nama, { d, aturanIsi? }>` beku. `aturanIsi: "evenodd"` hanya pada `ballot` dan `fact_check`; ikon lain memakai aturan bawaan (nonzero).
- `NAMA_IKON`: daftar nama (sama dengan berkas SVG di bundle; uji membandingkan path bila bundle ada).
- `dataIkon(nama)`: melempar `nir:ikon_tidak_dikenal <nama>`.
- `<Ikon nama ukuran=18 warna="currentColor" judul className />`: tanpa `judul` jadi `aria-hidden`, dengan `judul` jadi `role="img"`.

Catatan untuk nir-pdf-qr: `page.drawSvgPath(d, { x, y, scale: ukuran / KOTAK_IKON, color })`. pdf-lib tidak punya opsi fill-rule; ikon ber-`aturanIsi: "evenodd"` perlu dicek visual atau digambar dengan operator isi evenodd sendiri.

## warna.js dan nirTokens.module.css

- `PALET_NIR`: nama token ke hex. Custom property-nya `--nir-<nama>`. Uji memastikan CSS dan JS sama persis dan tidak ada hex lain di CSS.
  Token: `ungu #521FAC`, `ungu-sedang`, `ungu-pudar`, `ungu-muda #EEEAFF`, `ungu-tinta`, `ungu-gelap`, `latar`, `latar-lembut`, `putih`, `hijau #4EB826`, `hijau-tua`, `hijau-muda #DCF4CA`, `merah #CB494B`, `merah-muda`, `oranye #E08A00` (Belum Lengkap), `oranye-tua`, `abu #EAEAEA`, `abu-lembut`, `abu-teks #999999`, `tinta`, `tinta-2`.
- `WARNA_KATEGORI = ["hijau", "merah", "ungu", "abu"]`, sama dengan `WARNA` di `lib/template.js`.
- `kodeWarna(w)`: kode di luar daftar jadi `"abu"`.
- `varNir(nama)` -> `var(--nir-<nama>)`; `heksNir(nama)` -> hex. Keduanya melempar untuk nama di luar palet.
- `tokenKategori(w)` -> `{ isi, latar, teks }` nama token.
- `warnaKategori(w)` -> `{ isi, latar, teks }` berupa `var()` untuk React.
- `heksKategori(w)` -> `{ isi, latar, teks }` berupa hex untuk PDF.
- CSS: bungkus akar tampilan dengan `className={tokens.scope}` (impor `../nirTokens.module.css`). `.scope` juga memasang `--nir-font`, radius `--nir-radius-kecil|--nir-radius|--nir-radius-besar|--nir-radius-pil`, `--nir-bayangan`, `--nir-fokus`, judul bobot 500, dan gerak dikurangi.

## font.js

Impor efek samping `import "../bersama/font.js"` di akar tampilan (rapor, walas, pratinjau). Tampilan web memakai bobot 400, 500, dan 600; PDF memuat berkas woff sendiri lewat `pdf/fontPdf.js`. Berkas CSS `@fontsource/archivo` dimuat lewat `import.meta.glob` eager (`exhaustive: true`), bukan impor biasa: selama paket belum terpasang hasil glob kosong, Vite tidak gagal resolve, dan halaman memakai tumpukan cadangan di `--nir-font`. `JUMLAH_BOBOT_FONT` memberi tahu berapa bobot yang termuat (0 bila paket belum ada). Font sengaja tidak diimpor dari CSS module supaya token tetap bisa dipakai sebelum paket terpasang.

## supabaseTiruan.js

```js
import { buatSupabaseTiruan } from "../bersama/supabaseTiruan.js";
const klien = buatSupabaseTiruan({
  pengguna,      // null = anon; { id, peran?, school_id?, username?, nama?, cakupan? }
  tabel,         // isi awal per tabel, ditanam apa adanya
  fungsi,        // { "nir-superhuman": handler | klienLain } untuk functions.invoke
  jeda,          // ms per operasi; Infinity = tidak pernah selesai (keadaan memuat)
  paksaPublik,   // 'tidak_berlaku' | 'batas_laju' untuk nir_rapor_publik
  klien,         // kunci klien pembatas laju; 'tanpa-ip' = ember bersama
  buatId, buatToken, buatPin, sekarang,
});
```

Permukaan yang ditiru:

- `from(tabel)`: `select(kolom, { count, head })` dengan alias `a:b`, jalur json `data->x`, embed `tabel(kolom)` dan `tabel!inner(...)` mengikuti FK; `insert`, `upsert` (opsi `onConflict`, `ignoreDuplicates`), `update`, `delete`, masing-masing dengan `.select()`; saringan `eq neq gt gte lt lte like ilike is in contains match not filter`; `order(kolom, { ascending, nullsFirst })`, `limit`, `range`, `single`, `maybeSingle`. Hasil `{ data, error, count, status, statusText }`, galat tidak dilempar.
- `rpc(nama, args)`: semua fungsi publik di `20261216120000_nir_fungsi.sql`: `nir_rapor_publik`, `nir_ganti_token`, `nir_saya`, `nir_mulai_draf`, `nir_simpan_draf_batch`, `nir_tutup_draf`, `nir_periksa_terbit`, `nir_ikat_walas`, `nir_terbitkan`, `nir_tarik_terbit`, `nir_atur_murid_aktif`, `nir_setujui_tindak_lanjut`, `nir_tolak_tindak_lanjut`, `nir_tindak_lanjut_tinjauan`. Nama argumen wajib persis; selisih memberi `PGRST202`. Fungsi internal (`nir_penghalang_terbit`, `nir_token_baru`, dst) memberi `42501`.
- `functions.invoke(nama, { body })`: penangan dari opsi `fungsi`. Penangan berupa fungsi `(body, { pengguna, profil }) => badan | { status, badan }`, atau objek klien yang punya `functions.invoke` (mis. hasil `buatTiruanSuperhuman` di `lib/superhuman/tiruan.js`) yang diteruskan apa adanya. Status non-2xx dikembalikan sebagai `FunctionsHttpError` dengan `error.context` berupa `Response`, sama dengan supabase-js. `create-user` bawaan: hanya AdminFammi (401 tanpa sesi, 403 peran lain), mode `users`, satu akun, `reset_users`, `reset_user_id`, `delete_user_id(s)`; membuat baris `profiles` dan mengembalikan PIN enam digit.
- `auth`: `getSession`, `getUser`, `onAuthStateChange`, `signOut`.
- `tiruan` (khusus dev dan uji): `sebagai(pengguna)` (profil dibuat bila belum ada), `pengguna()`, `tanam(tabel, baris)` (melewati grant, RLS, trigger, CHECK), `baca(tabel)` (salinan tanpa RLS), `db` (isi langsung), `riwayat` (daftar panggilan from/rpc/invoke), `aturPaksaPublik`, `aturJeda`, `aturKlien`.

Yang ditegakkan:

- Galat Postgres berbentuk `{ message, code, details, hint }`. Fungsi dan trigger memakai `code: "P0001"`, `message: "nir:<kode>"`, `details` teks (json teks untuk `jumlah_tidak_cocok` dan `terhalang`, nama kolom untuk `kelengkapan_tidak_sah`, `konteks|kelas|murid` untuk `kunci_berubah`, username dipisah koma untuk `akun_tidak_sah`). Kode lain: `42501` (grant atau policy), `23505`, `23514`, `23503`, `23502`, `22P02` (uuid), `22007` (tanggal), `42703` (kolom tidak ada), `PGRST116` (single), `PGRST202`, `PGRST205`.
- Grant kolom K17 untuk `authenticated` persis bagian 3 `20261216110000_nir_rls.sql`: `select("*")` di `nir_murid`, `nir_periode`, `nir_kelas`, `nir_siswa_periode`, `nir_tindak_lanjut` ditolak; tulis daftar kolom. Anon tidak punya grant tabel.
- RLS: Admin Fammi (`profiles.peran = 'AdminFammi'`) semua; wali kelas lewat padanan `nir_kelas_saya`, `nir_periode_saya`, `nir_murid_saya`, `nir_template_saya` (periode terbit, `walas_profile_id`, sekolah sama, modul `nir` aktif); `nir_template_wa` hanya baris sendiri dan sisip butuh minimal satu kelas.
- Trigger: template terkunci dan transisi status, periode terbit terkunci (kecuali `pdf_ditahan`/`alasan_tahan` dan `walas_profile_id` saat terbit), token dibangkitkan saat sisip murid, tindak lanjut (`tahap_tidak_sah`, `status_tidak_sah`, `tindak_lanjut_terkunci`), `diperbarui_pada`.
- Waktu tetap selama satu transaksi (seperti `now()`), jadi pembatas laju tidak bergeser di tengah panggilan.

Tidak ditiru: `nir_rahasia` dan HMAC klien (kunci klien dari opsi), pembersihan log 90 hari di luar panggilan publik, Storage.

## semaiTiruan.js

```js
import { semaiTiruan, ADMIN_TIRUAN, slugUsername } from "../bersama/semaiTiruan.js";
const { periode_id, murid, walas, periksa } = await semaiTiruan(klien, {
  school_id, sekolah: { nama?, kode_akun?, logo_url? },
  template, dataset, kelengkapan, master,   // master: [{ indikator, kategori, tahap, status?, school_id? }]
  kode: "2026-11", tanggal_acuan: "2026-11-30", terbit: true, ukuranBatch: 200,
});
// murid: { [kunci_sumber]: { murid_id, token } }
// walas: [{ kelas_id, label, username, profile_id, pin }]
```

Menanam `schools`, `school_modules` (nir aktif), template aktif, `nir_sekolah`, dan master tindak lanjut, lalu sebagai `ADMIN_TIRUAN` menjalankan `nir_mulai_draf` -> `cocokkanIdentitas`/`terapkanKeputusan` (antrian otomatis memakai usulan teratas) -> `siapkanTulis` -> `nir_simpan_draf_batch` per jenis -> `nir_tutup_draf` -> `nir_periksa_terbit` -> `create-user` -> `nir_ikat_walas` -> `nir_terbitkan`. Username wali kelas `<kode_akun>.<slug>` (D5). Bisa dipanggil berulang untuk periode berikutnya. Pengguna sebelum semai dipulihkan di akhir.

Tidak ada nama asli di berkas ini; data datang dari pemanggil (fixture sintetis atau bundle lewat `/__nir-bundle/` di dev).

## Ui.jsx

Semua komponen menerima `className` tambahan dan wajib berada di dalam `.scope` (`nirTokens.module.css`).

- `<Kartu as="div">`: kotak putih berbayang, tanpa garis tepi.
- `<IkonKotak nama nada="lembut" ukuran={20} />`: ikon Material di kotak berwarna; `nada`: `ungu | lembut | abu | merah | hijau`.
- `<BarPersen persen warna tebal="sedang" label />`: `persen` dipakai apa adanya sebagai lebar (null = kosong, dibatasi 0..100 hanya supaya tidak keluar kotak); `warna` berupa `var(--nir-*)` dari pemanggil (warna kategori atau ambang template); `tebal`: `kecil | sedang | besar`; tanpa `label` bar `aria-hidden`.
- `<LabelKategori tingkat />`: label tingkat skala template dengan warna dari kode warna tingkat (`warnaKategori`, kode tak dikenal jadi abu).
- `<LabelStatus warna>teks</LabelStatus>`: label bebas berwarna kategori (mis. Tercapai).
- `<Lencana jenis>teks</Lencana>`: `terbaik | perlu_perhatian | belum_lengkap`; teks dari label template.
- `<Pemilih id judul ikon pilihan nilai onGanti keterangan />`: select bawaan bertajuk untuk periode atau kelas; nonaktif bila pilihan kurang dari dua.
- `<KeadaanPesan ikon nada judul aksi peran="status">isi</KeadaanPesan>`: keadaan kosong, galat, atau tautan tidak berlaku.
- `<Kerangka lebar tinggi />`: blok memuat berdenyut, `aria-hidden`.
- `<Tombol gaya="biasa" ikon ikonSaja>`: `gaya`: `biasa | isi | garis | bahaya | tahan`; `ikonSaja` menyembunyikan teks secara visual tapi tetap dibaca pembaca layar.

## Pratinjau dev (`bundleDev.js`, `SemaiPreview.js`, `masterPratinjau.js`, `BilahPreview.jsx`)

Hanya diimpor berkas `*Preview`, yang didaftarkan `main.jsx` di blok `import.meta.env.DEV`; tidak masuk build produksi.

- `muatBundleDev(template) -> Promise<null | { csv, kelengkapanBaris, masterBaris, berkas, label }>`: semua `*.csv` bundle menjadi dokumen ekspor; `*.xlsx` dipilih menurut `template.sumber.kelengkapan.sheet` dan `template.sumber.tindak_lanjut.sheet` (tepat satu berkas per sheet, selain itu null). Tidak ada nama berkas atau nama sekolah di kode; isi bundle hanya hidup di memori halaman. Dipakai juga `NirCmsPreview.jsx`.
- `siapkanPratinjau(sumber) -> Promise<{ sumber, adaBundle, catatan, klien, school_id, dataset, template, periode: [{ periode_id, kode, murid, walas }] }>`: `sumber` salah satu `SUMBER_PRATINJAU` (`telkom`, `variasi-a`, `variasi-b`, `bundle`; selain itu jatuh ke `telkom`, bundle yang tidak ada juga jatuh ke `telkom` dengan catatan). Isi dibentuk lewat `semaiTiruan`.
- Gerbang persetujuan di pratinjau: `siapkanPratinjau` memanggil `saringMasterPratinjau` per periode. Master berstatus selain `disetujui` tidak ditanam (status tidak pernah diubah; baris tanpa status, yaitu master sheet fixture dan bundle, mengikuti bawaan `semaiTiruan`, disetujui). Kunci siswa yang hanya punya master belum disetujui dilepas dari `tindak_lanjut` siswa supaya periode terbit hanya dengan master disetujui; indikatornya tetap di `perlu_perhatian` dan angka tidak dihitung ulang. Kunci tanpa master sama sekali tidak dilepas, jadi terbit tetap ditolak seperti di produksi. `catatanMasterDibuang` menulis kalimat di bilah pratinjau (variasi B: satu baris master sengaja tidak ikut).
- `penandaSumber(sumber) -> { asli, label }`: hanya bundle yang benar-benar termuat bertanda "Data asli lokal"; lainnya "Data contoh".
- `<BilahPreview judul pilihan catatan />`: `pilihan` = `[{ nama, label, nilai, opsi: [{ nilai, label }], hapus? }]`; mengganti pilihan menulis parameter URL lalu memuat ulang.

## Pengisi nilai kosong

Sel angka tanpa nilai (persen indikator Belum Dinilai di rapor, statistik ringkasan yang belum ada, sel lencana kosong di tabel desktop) memakai simbol en-dash `–` sebagai pengisi visual, bukan prosa. Pemeriksa tulisan CMS (`periksaTulisan` di `admin/screens/nir/alat.js`, kode `em_dash`) hanya berlaku untuk teks yang ditulis admin di template dan master tindak lanjut, tidak untuk simbol pengisi di komponen. Bila maksudnya status, pakai label template, bukan simbol: siswa tanpa nilai akhir tampil `nilai_belum_dinilai` di dashboard, dan baris lencana kosong disembunyikan di tata letak kartu.

## Uji

- `bersama/tautan.test.js`
- `bersama/supabaseTiruan.test.js` (termasuk kesetaraan `nir_rapor_publik` dengan `bentukRaporPublik` untuk telkom-sintetis dan variasi A, penghalang variasi B)
- `bersama/bersama.test.js` (palet CSS = JS, ikon = SVG bundle bila ada, K10, larangan `dangerouslySetInnerHTML`, larangan storage di `rapor/`, font hanya lewat `font.js`)
- `bersama/masterPratinjau.test.js` (saringan tidak menaikkan status; telkom-sintetis, variasi A, dan variasi B terbit di tiruan hanya dengan master disetujui; teks master yang belum disetujui tidak ada di `nir_rapor_publik` mana pun; `SemaiPreview.js` tidak menulis `status: "disetujui"`)
