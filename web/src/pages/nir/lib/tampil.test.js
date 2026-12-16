import test from "node:test";
import assert from "node:assert/strict";
import { formatPersen, isiLabel, kalimatBeritaBaik, namaBerkasAman, namaBerkasDariPola, namaEntriUnik, pesanWhatsApp } from "./tampil.js";
import { bangunDataset } from "./dataset.js";
import { templateTampil } from "./template.js";
import { BATAS_PESAN_WA } from "./kontrak.js";
import { bacaJson, sumberDariMasukan } from "./__uji__/bantu.js";

const FIXTURE = ["telkom-sintetis", "variasi-a", "variasi-b"];

for (const nama of FIXTURE) {
  test(`fungsi tampil fixture ${nama} (analisis 5.3)`, () => {
    const h = bacaJson(`${nama}.hasil.json`);
    const template = bacaJson(h.masukan.template);
    const tt = templateTampil(template);
    const ds = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);
    for (const v of h.tampil.formatPersen) {
      assert.equal(formatPersen(v.masukan, template.aturan.pembulatan, v.desimal), v.harapan);
      if (v.kelas_kunci) assert.equal(ds.kelas.find((k) => k.kelas_kunci === v.kelas_kunci).rata_rata_persen, v.masukan);
    }
    for (const v of h.tampil.kalimatBeritaBaik) {
      const s = ds.siswa.find((x) => x.kunci_sumber === v.kunci_sumber);
      assert.equal(kalimatBeritaBaik(s, tt), v.harapan, v.kunci_sumber);
    }
    for (const v of h.tampil.namaBerkasPdf) {
      const s = ds.siswa.find((x) => x.kunci_sumber === v.kunci_sumber);
      assert.equal(s.nama, v.nama);
      assert.equal(namaBerkasDariPola(template.tampilan.nama_berkas_pdf, s.nama), v.harapan);
    }
    for (const v of h.tampil.isiLabel) assert.equal(isiLabel(tt.tampilan.label[v.label], v.nilai), v.harapan);
  });
}

test("nama_berkas_pdf: semua vektor (kasus 37, C10)", () => {
  const v = bacaJson("vektor-uji.json").nama_berkas_pdf;
  for (const x of v.vektor) {
    const pola = x.template_teks ?? bacaJson(x.template).tampilan.nama_berkas_pdf;
    assert.equal(namaBerkasDariPola(pola, x.nama, x.cadangan), x.harapan, JSON.stringify(x.nama));
  }
  assert.deepEqual(namaEntriUnik(v.zip_unik.masukan), v.zip_unik.harapan);
});

test("nama berkas aman: tanpa garis miring, tanpa kendali, tetap berakhiran .pdf", () => {
  for (const nama of ["../../etc/passwd", "a\u0000b", "C:\\x", "   ", ".pdf", "Laporan.PDF"]) {
    const hasil = namaBerkasAman(nama);
    assert.ok(/^[A-Za-z0-9 ._-]+\.pdf$/.test(hasil), hasil);
    assert.ok(!hasil.startsWith(".") && !hasil.startsWith(" "), hasil);
  }
  assert.deepEqual(namaEntriUnik(["a.pdf", "A.pdf", "a.pdf"]), ["a.pdf", "A (2).pdf", "a (3).pdf"]);
});

test("pesan WhatsApp: placeholder diganti sekali, tautan dikodekan (C9)", () => {
  const isi = bacaJson("template-telkom.json").tampilan.pesan_wa_bawaan;
  const hasil = pesanWhatsApp(isi, { nama: "Rara [LINK_LAPORAN] Rekaan", tautan: "https://fammi.id/r/AbCdEfGhIjKlMnOpQrStUv" });
  assert.equal(hasil.ok, true);
  assert.ok(hasil.teks.includes("ananda Rara [LINK_LAPORAN] Rekaan,"));
  assert.ok(hasil.teks.includes("https://fammi.id/r/AbCdEfGhIjKlMnOpQrStUv"));
  assert.ok(hasil.url.startsWith("https://wa.me/?text="));
  assert.equal(decodeURIComponent(hasil.url.slice("https://wa.me/?text=".length)), hasil.teks);
  assert.ok(!/\[NAMA_SISWA\]/.test(hasil.teks));
});

test("pesan WhatsApp: placeholder wajib hilang dan pesan terlalu panjang ditolak", () => {
  assert.deepEqual(pesanWhatsApp("Halo [NAMA_SISWA]", { nama: "A", tautan: "B" }).hilang, ["[LINK_LAPORAN]"]);
  assert.equal(pesanWhatsApp("Halo [LINK_LAPORAN]", { nama: "A", tautan: "B" }, ["[LINK_LAPORAN]"]).ok, true);
  assert.equal(pesanWhatsApp("Halo", { nama: "A", tautan: "B" }, []).kode, "placeholder_hilang", "LINK_LAPORAN selalu wajib");
  const panjang = `${"x".repeat(BATAS_PESAN_WA)} [NAMA_SISWA] [LINK_LAPORAN]`;
  assert.equal(pesanWhatsApp(panjang, { nama: "A", tautan: "B" }).kode, "terlalu_panjang");
});

test("isiLabel tidak menafsirkan $ dan membiarkan placeholder tanpa nilai", () => {
  assert.equal(isiLabel("Top {n} Karakter", { n: "$&" }), "Top $& Karakter");
  assert.equal(isiLabel("{x} dari {n}", { x: 1 }), "1 dari {n}");
});

test("formatPersen: kosong untuk null, pemisah titik bila diminta", () => {
  assert.equal(formatPersen(null), "");
  assert.equal(formatPersen(87.5, { pemisah_desimal: "." }, 0), "88%");
  assert.equal(formatPersen(81.625, { pemisah_desimal: "." }, 2), "81.63%");
});
