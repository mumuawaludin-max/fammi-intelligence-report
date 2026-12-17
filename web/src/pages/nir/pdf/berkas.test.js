import test from "node:test";
import assert from "node:assert/strict";
import { BATAS_DASAR_NAMA, namaBerkasCetak, namaBerkasPdf, namaBerkasZip, namaEntriUnik, rapikanNamaBerkas, saringSiswaZip } from "./berkas.js";
import { FIXTURE, TOKEN_UJI, bacaJson } from "./__uji__/bantuPdf.js";
import { templateTampil } from "../lib/template.js";

const POLA_AMAN = /^[A-Za-z0-9 ._-]+$/;

test("namaBerkasPdf mengikuti vektor C10", () => {
  // Vektor berbasis berkas template; vektor template_teks menguji namaBerkasAman langsung (tampil.test.js).
  const v = bacaJson("vektor-uji.json").nama_berkas_pdf.vektor.filter((k) => k.template);
  assert.ok(v.length >= 5);
  for (const k of v) {
    const t = templateTampil(bacaJson(k.template));
    assert.equal(namaBerkasPdf(t, { nama: k.nama }), k.harapan, k.nama);
  }
});

for (const f of FIXTURE) {
  test(`namaBerkasPdf cocok dengan harapan fixture ${f.nama}`, () => {
    const h = bacaJson(`${f.nama}.hasil.json`);
    const t = templateTampil(bacaJson(f.template));
    assert.ok(h.tampil.namaBerkasPdf.length > 0);
    for (const v of h.tampil.namaBerkasPdf) {
      const nama = namaBerkasPdf(t, { nama: v.nama, kelas_label: "X - 1", periode_label: h.periode.label });
      assert.equal(nama, v.harapan, v.kunci_sumber);
      assert.match(nama, POLA_AMAN);
      assert.ok(nama.endsWith(".pdf"));
    }
  });
}

test("namaBerkasPdf memakai pola template, bukan teks tetap", () => {
  const a = templateTampil(bacaJson("template-variasi-a.json"));
  assert.equal(namaBerkasPdf(a, { nama: "Cahya" }), "Laporan Sikap Cahya.pdf");
  const pola = { tampilan: { judul_pdf: "Rapor", nama_berkas_pdf: "{nama} {kelas} {periode}.pdf" } };
  assert.equal(namaBerkasPdf(pola, { nama: "Budi", kelas_label: "X - 1", periode_label: "Desember 2026" }), "Budi X - 1 Desember 2026.pdf");
});

test("namaBerkasPdf membuang karakter di luar daftar putih", () => {
  const t = { tampilan: { judul_pdf: "Laporan Karakter", nama_berkas_pdf: "Laporan Karakter {nama}.pdf" } };
  for (const nama of ["../../etc/passwd", "A<script>B", "C:\\x\\y", "Nama\u0000Jahat", "Siti \u201cNur\u201d / 2", "Ñandú Ölçer"]) {
    const hasil = namaBerkasPdf(t, { nama });
    assert.match(hasil, POLA_AMAN, nama);
    assert.ok(!/[\\/]/.test(hasil) && !hasil.startsWith("."), nama);
  }
  // Nama yang habis setelah disaring tetap menghasilkan nama berkas sah.
  assert.match(namaBerkasPdf({ tampilan: { judul_pdf: "Laporan", nama_berkas_pdf: "{nama}.pdf" } }, { nama: "\u2603\u2603" }), POLA_AMAN);
});

test("namaBerkasZip memakai judul, kelas, dan periode lewat daftar putih", () => {
  const t = templateTampil(bacaJson("template-telkom.json"));
  assert.equal(namaBerkasZip(t, { kelas_label: "X - 9", periode_label: "Desember 2026" }), "Laporan Karakter X - 9 Desember 2026.zip");
  assert.match(namaBerkasZip(t, { kelas_label: "X/9:<>", periode_label: "" }), /^[A-Za-z0-9 ._-]+\.zip$/);
});

test("namaEntriUnik memberi akhiran untuk nama kembar tanpa membedakan huruf besar", () => {
  assert.deepEqual(namaEntriUnik(["A.pdf", "a.pdf", "A.pdf", "B.pdf"]), ["A.pdf", "a (2).pdf", "A (3).pdf", "B.pdf"]);
});

test("saringSiswaZip melewati pdf_ditahan, siswa tanpa token sah, dan token nonaktif, urutan tetap", () => {
  const daftar = [
    { nama: "A", token: TOKEN_UJI },
    { nama: "B", token: TOKEN_UJI, pdf_ditahan: true },
    { nama: "C", token: null },
    { nama: "D", token: "pendek" },
    { nama: "E", token: TOKEN_UJI.replace("A", "B") },
    { nama: "F", token: TOKEN_UJI, aktif: false },
    { nama: "G", token: TOKEN_UJI, aktif: true },
  ];
  const { masuk, dilewati } = saringSiswaZip(daftar);
  assert.deepEqual(masuk.map((s) => s.nama), ["A", "E", "G"]);
  assert.deepEqual(dilewati.map((d) => [d.siswa.nama, d.alasan]), [["B", "pdf_ditahan"], ["C", "tanpa_tautan"], ["D", "tanpa_tautan"], ["F", "tanpa_tautan"]]);
  assert.deepEqual(saringSiswaZip(null), { masuk: [], dilewati: [] });
});

test("saringSiswaZip pada fixture: jumlah masuk = siswa tidak ditahan", () => {
  for (const f of FIXTURE) {
    const h = bacaJson(`${f.nama}.hasil.json`);
    const daftar = h.siswa.map((s) => ({ nama: s.nama, data: s, token: TOKEN_UJI, pdf_ditahan: s.pdf_ditahan }));
    const { masuk, dilewati } = saringSiswaZip(daftar);
    const ditahan = h.siswa.filter((s) => s.pdf_ditahan).length;
    assert.equal(masuk.length, h.siswa.length - ditahan, f.nama);
    assert.equal(dilewati.length, ditahan, f.nama);
    assert.ok(dilewati.every((d) => d.alasan === "pdf_ditahan"));
  }
});

test("namaBerkasPdf memotong dasar nama ke BATAS_DASAR_NAMA (K28)", () => {
  // Batas kolom: nama 120 (nir_murid), label kelas 80, label periode 60.
  const t = { tampilan: { judul_pdf: "Laporan Karakter", nama_berkas_pdf: "Laporan Karakter {nama} {kelas} {periode}.pdf" } };
  const hasil = namaBerkasPdf(t, { nama: "W".repeat(120), kelas_label: "K".repeat(80), periode_label: "P".repeat(60) });
  assert.match(hasil, POLA_AMAN);
  assert.ok(hasil.endsWith(".pdf"));
  assert.equal(hasil.length, BATAS_DASAR_NAMA + 4);
  assert.ok(hasil.startsWith("Laporan Karakter WWW"));
  // Potongan yang berakhir di spasi atau titik dirapikan, ekstensi tetap tunggal.
  const ujung = namaBerkasPdf({ tampilan: { nama_berkas_pdf: "{nama}.pdf" } }, { nama: `${"A".repeat(119)} B` });
  assert.equal(ujung, `${"A".repeat(119)}.pdf`);
  const titik = namaBerkasPdf({ tampilan: { nama_berkas_pdf: "{nama}.pdf" } }, { nama: `${"A".repeat(118)}..B` });
  assert.equal(titik, `${"A".repeat(118)}.pdf`);
  // Dengan akhiran unik ZIP tetap jauh di bawah 255.
  const [, kedua] = namaEntriUnik([hasil, hasil]);
  assert.ok(kedua.length < 140 && kedua.endsWith(" (2).pdf"));
});

test("namaBerkasZip memotong dasar nama dan berakhiran .zip (K28)", () => {
  const t = { tampilan: { judul_pdf: "J".repeat(150) } };
  const z = namaBerkasZip(t, { kelas_label: "K".repeat(80), periode_label: "P".repeat(60) });
  assert.equal(z, `${"J".repeat(BATAS_DASAR_NAMA)}.zip`);
});

test("nama perangkat Windows diberi awalan, nama biasa tidak berubah (K28)", () => {
  const t = { tampilan: { judul_pdf: "Laporan", nama_berkas_pdf: "{nama}.pdf" } };
  for (const nama of ["Con", "CON", "nul", "Aux", "PRN", "com1", "LPT9", "Con.Budi", "Nul ", "CON .x"]) {
    const hasil = namaBerkasPdf(t, { nama });
    assert.ok(hasil.startsWith("_"), `${nama} -> ${hasil}`);
    assert.match(hasil, POLA_AMAN);
  }
  for (const nama of ["Cony", "Connie", "Nulla", "COM10", "Budi Con", "Auxilia"]) {
    assert.equal(namaBerkasPdf(t, { nama }), `${nama}.pdf`, nama);
  }
  assert.equal(namaBerkasPdf({ tampilan: { nama_berkas_pdf: "Laporan Karakter {nama}.pdf" } }, { nama: "Con" }), "Laporan Karakter Con.pdf");
  assert.equal(namaBerkasZip({ tampilan: { judul_pdf: "Aux" } }, {}), "_Aux.zip");
});

test("rapikanNamaBerkas idempoten dan tidak pernah kosong", () => {
  for (const n of ["Laporan Karakter Budi.pdf", "_Con.pdf", `${"X".repeat(200)}.pdf`, ".pdf", "  .pdf"]) {
    const sekali = rapikanNamaBerkas(n, ".pdf");
    assert.equal(rapikanNamaBerkas(sekali, ".pdf"), sekali, n);
    assert.ok(sekali.length > 4 && sekali.length <= BATAS_DASAR_NAMA + 4, n);
  }
});

test("namaBerkasCetak: dasar sama dengan ZIP, berakhiran Cetak.pdf, lewat daftar putih", () => {
  const t = { tampilan: { judul_pdf: "Laporan Karakter" } };
  assert.equal(namaBerkasCetak(t, { kelas_label: "X - 9", periode_label: "Desember 2026" }), "Laporan Karakter X - 9 Desember 2026 Cetak.pdf");
  assert.match(namaBerkasCetak(t, { kelas_label: "X/9:<>" }), /^[A-Za-z0-9 ._-]+\.pdf$/);
  assert.ok(namaBerkasCetak(t, { kelas_label: "W".repeat(400) }).length <= 124);
});
