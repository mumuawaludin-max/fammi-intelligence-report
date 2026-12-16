import { test } from "node:test";
import assert from "node:assert/strict";
import {
  bacaRute, urlRute, formatHarga, teksIsbn, saringBuku, judulSeriLain, slugDariJudul, labelBagian, warnaSeri,
} from "./bukuAlat.js";

test("rute: katalog, detail, dan baca", () => {
  assert.deepEqual(bacaRute("/buku"), { halaman: "katalog" });
  assert.deepEqual(bacaRute("/buku/"), { halaman: "katalog" });
  assert.deepEqual(bacaRute("/buku/pubertas-adalah-fase"), { halaman: "detail", slug: "pubertas-adalah-fase", baca: false });
  assert.deepEqual(bacaRute("/buku/pubertas-adalah-fase/baca"), { halaman: "detail", slug: "pubertas-adalah-fase", baca: true });
  assert.deepEqual(bacaRute("/buku/<script>"), { halaman: "katalog" });
  assert.equal(bacaRute("/profil"), null);
  assert.equal(urlRute({ halaman: "detail", slug: "a-b", baca: true }), "/buku/a-b/baca");
  assert.equal(urlRute({ halaman: "katalog" }), "/buku");
});

test("harga: kosong menyusul, nol gratis, angka berformat rupiah", () => {
  assert.equal(formatHarga(null), "Harga menyusul");
  assert.equal(formatHarga(0), "Gratis");
  assert.equal(formatHarga(25000), "Rp25.000");
});

test("isbn: nomor kalau ada, status kalau belum", () => {
  assert.deepEqual(teksIsbn({ isbn: "978-623-00-0000-0" }), { teks: "978-623-00-0000-0", ada: true });
  assert.deepEqual(teksIsbn({ isbn: null, status_isbn: "Dalam proses pengajuan ISBN" }), { teks: "Dalam proses pengajuan ISBN", ada: false });
});

const SERI = { bullying: { kode: "bullying", nama: "Seri Bullying", warna: "merah" } };
const DAFTAR = [
  { slug: "a", judul: "Jangan Berasumsi", seri_kode: "bullying", bagian: 1, sinopsis: "empat jenis perundungan" },
  { slug: "b", judul: "Jangan Telat Sadari", seri_kode: "bullying", bagian: 2, sinopsis: "tanda anak" },
  { slug: "c", judul: "Pubertas adalah Fase", seri_kode: "pubertas", bagian: 1, sinopsis: "perubahan fisik" },
];

test("saring: per seri dan kata kunci lintas kolom", () => {
  assert.equal(saringBuku(DAFTAR, { seri: "bullying" }).length, 2);
  assert.deepEqual(saringBuku(DAFTAR, { cari: "PERUNDUNGAN jenis" }).map((b) => b.slug), ["a"]);
  assert.deepEqual(saringBuku(DAFTAR, { cari: "seri bullying" }, SERI).map((b) => b.slug), ["a", "b"]);
  assert.equal(saringBuku(DAFTAR, { cari: "tidak ada" }).length, 0);
});

test("seri lain: tanpa dirinya sendiri", () => {
  assert.deepEqual(judulSeriLain(DAFTAR, DAFTAR[0]).map((b) => b.slug), ["b"]);
  assert.deepEqual(judulSeriLain(DAFTAR, { slug: "x" }), []);
});

test("slug dan label", () => {
  assert.equal(slugDariJudul("Jangan Berasumsi: Ini Pentingnya Pahami Bullying"), "jangan-berasumsi-ini-pentingnya-pahami-bullying");
  assert.equal(slugDariJudul("  Jadi Pendidik, Pendamping!  "), "jadi-pendidik-pendamping");
  assert.equal(labelBagian({ bagian: 2 }, SERI.bullying), "Seri Bullying · Bagian 2");
  assert.equal(warnaSeri({ warna: "hijau" }), "ungu");
});

test("simpan offline: nama cache service worker sama dengan bukuOffline.js", async () => {
  const { readFileSync } = await import("node:fs");
  const ambil = (berkas, nama) => {
    const isi = readFileSync(new URL(berkas, import.meta.url), "utf8");
    return isi.match(new RegExp(`${nama} = "([^"]+)"`))?.[1];
  };
  const diHalaman = ambil("./bukuOffline.js", "CACHE_APLIKASI");
  assert.ok(diHalaman);
  assert.equal(ambil("../../../public/buku-sw.js", "CACHE_APLIKASI"), diHalaman);
});

test("simpan offline: tidak ada lagi unduhan berkas langsung", async () => {
  const { readFileSync } = await import("node:fs");
  for (const berkas of ["./BukuPage.jsx", "./PembacaPdf.jsx"]) {
    const isi = readFileSync(new URL(berkas, import.meta.url), "utf8");
    assert.doesNotMatch(isi, /\sdownload[=\s{]/, `${berkas} masih memakai atribut download`);
  }
});

test("pembaca: hanya mode Buku dan Memanjang, render halaman di worker penggambar", async () => {
  const { readFileSync } = await import("node:fs");
  const pembaca = readFileSync(new URL("./PembacaPdf.jsx", import.meta.url), "utf8");
  assert.match(pembaca, /const MODE = \[\["buku", BookOpen\], \["memanjang", Rows\]\];/);
  assert.match(pembaca, /GlobalWorkerOptions\.rendererSrc = URL_RENDERER/);
  // Simpan offline ikut menyimpan worker penggambar, supaya buku tersimpan tetap terbaca tanpa internet.
  const offline = readFileSync(new URL("./bukuOffline.js", import.meta.url), "utf8");
  assert.match(offline, /URL_WORKER, URL_RENDERER/);
});

test("CMS: unggahan tidak pernah menimpa, berkas lama dibuang sesudah baris tersimpan", async () => {
  const { readFileSync } = await import("node:fs");
  const cms = readFileSync(new URL("../admin/screens/katalogBuku/FormBuku.jsx", import.meta.url), "utf8");
  // Path unik per unggahan; menimpa path yang sama membuat CDN dan salinan offline menyajikan berkas lama.
  assert.doesNotMatch(cms, /upsert: true/);
  assert.match(cms, /pathBaru\('pdf', slug, 'pdf'\)/);
  // Hapus berkas lama terjadi sesudah insert/update baris, bukan sebelum.
  const simpanBaris = cms.indexOf("await supabase.from('buku').update(baris)");
  const buangLama = cms.indexOf("remove(digantikan)");
  assert.ok(simpanBaris > 0 && buangLama > simpanBaris);
});

test("pratinjau Draf tidak masuk salinan katalog offline", async () => {
  const { readFileSync } = await import("node:fs");
  const data = readFileSync(new URL("./bukuData.js", import.meta.url), "utf8");
  const pratinjau = data.indexOf("if (pratinjau) {");
  const simpan = data.indexOf("simpanSalinanKatalog(b.data");
  assert.ok(pratinjau > 0 && simpan > pratinjau, "salinan offline wajib disimpan sesudah cabang pratinjau keluar");
});

test("hosting: rute publik di .htaccess (Hostinger, fammi.id) sama dengan vercel.json", async () => {
  const { readFileSync } = await import("node:fs");
  const vercel = JSON.parse(readFileSync(new URL("../../../vercel.json", import.meta.url), "utf8"));
  const htaccess = readFileSync(new URL("../../../public/.htaccess", import.meta.url), "utf8");
  // Akar rute yang di-rewrite ke index.html di Vercel, mis. "/buku/:path*" -> "buku".
  // Rapor /r/:token punya aturan satu segmen sendiri, dijaga scripts/nir/rute.test.js.
  const akarVercel = [...new Set(vercel.rewrites
    .filter((r) => r.destination === "/index.html" && !r.source.startsWith("/r/"))
    .map((r) => r.source.split("/")[1]))].sort();
  const aturan = htaccess.match(/^\s*RewriteRule \^\(([^)]+)\)\(\/\.\*\)\?\$ \/index\.html/m);
  assert.ok(aturan, ".htaccess wajib punya RewriteRule rute publik ke /index.html");
  assert.deepEqual(aturan[1].split("|").sort(), akarVercel);
  assert.match(htaccess, /RewriteCond %\{REQUEST_FILENAME\} !-f/, "berkas sungguhan (buku-sw.js, buku-bawaan/) tidak boleh ikut di-rewrite");
  // Contoh path yang wajib cocok dan yang wajib lolos apa adanya.
  const re = new RegExp(`^(${aturan[1]})(/.*)?$`);
  for (const p of ["buku", "buku/", "buku/pubertas-adalah-fase", "buku/pubertas-adalah-fase/baca", "profil"]) assert.ok(re.test(p), p);
  for (const p of ["buku-sw.js", "buku-bawaan/pdf/a.pdf", "bukuan", "assets/index.js"]) assert.ok(!re.test(p), p);
  assert.match(htaccess, /FilesMatch "\^buku-sw\\.js\$"[\s\S]*?no-cache/, "service worker tidak boleh di-cache setahun");
  // Worker pdf.js berakhiran .mjs; tanpa AddType, Hostinger menyajikannya text/plain dan penampil gagal.
  assert.match(htaccess, /AddType text\/javascript \.mjs/, ".mjs wajib bertipe JavaScript di Hostinger");
});
