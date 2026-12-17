// Uji penggambar PDF dengan pdf-lib dan font Google Sans Flex WOFF sungguhan dari paket (RA6: fontkit
// membaca WOFF dan melakukan subset). Dilewati bila paket font belum terpasang.

import test from "node:test";
import assert from "node:assert/strict";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { susunPdf, susunPdfKelas } from "./gambarPdf.js";
import { FIXTURE, bacaJson, fontPaket, masukanEkstrem, masukanFixture } from "./__uji__/bantuPdf.js";
import { PANJANG_INDIKATOR_AMAN } from "../lib/kontrak.js";

const font = fontPaket();
const lewati = font ? false : "paket @fontsource/google-sans-flex belum terpasang";

// PNG 1x1 ungu, cukup untuk menguji jalur logo.
const PNG_KECIL = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGNQUPkPAAGfAU6pZ5YzAAAAAElFTkSuQmCC"), (c) => c.charCodeAt(0));

async function periksaPdf(pdf, pesan) {
  const doc = await PDFDocument.load(pdf, { updateMetadata: false });
  assert.equal(doc.getPageCount(), 1, pesan);
  const { width, height } = doc.getPage(0).getSize();
  assert.ok(Math.abs(width - 595.28) < 0.1 && Math.abs(height - 841.89) < 0.1, `${pesan}: A4`);
  const teks = new TextDecoder("latin1").decode(pdf);
  assert.ok(teks.startsWith("%PDF-"));
  assert.ok(!/<html|<script/i.test(teks), `${pesan}: tanpa HTML`);
  // Tiga berat font tertanam (FontFile2 di deskriptor font).
  const deskriptor = doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && o.has(PDFName.of("FontFile2")));
  assert.equal(deskriptor.length, 3, `${pesan}: tiga font tertanam`);
  return doc;
}

// Panjang teks indikator yang dijamin aman untuk kalimat biasa: 4 sampai 8 karakter, semua indikator
// sepanjang PANJANG_INDIKATOR_AMAN, data ekstrem di slot lain. Bila angka itu dinaikkan dan uji ini
// gagal, turunkan lagi. Teks di atasnya (sampai BATAS) hanya lolos lewat uji teks terpanjang per template.
for (const [jumlahKarakter, perKarakter] of [[4, 4], [5, 7], [6, 6], [8, 5]]) {
  test(`PDF teks indikator sepanjang batas aman: ${jumlahKarakter} karakter x ${perKarakter} indikator muat`, { skip: lewati }, async () => {
    const kalimat = "Mendengarkan pendapat orang lain sampai selesai sebelum menanggapi dengan bahasa yang santun dan jelas kepada teman sekelas. ";
    const t = bacaJson("template-telkom.json");
    delete t.sidik_formula;
    t.instrumen.karakter = Array.from({ length: jumlahKarakter }, (_, i) => ({
      kode: `K${i + 1}`, nama: "Independent", nama_sumber: "Independent",
      indikator: Array.from({ length: perKarakter }, (_, j) => ({ kode: `K${i + 1}P${j + 1}`, teks: kalimat.repeat(3).slice(0, PANJANG_INDIKATOR_AMAN).trim() })),
    }));
    const { pdf, luber } = await susunPdf(masukanEkstrem(t), { font, logoContoh: true });
    assert.deepEqual(luber, []);
    await periksaPdf(pdf, `batas ${jumlahKarakter} karakter`);
  });
}

for (const f of FIXTURE) {
  test(`PDF fixture ${f.nama}: satu halaman A4, luber kosong, font subset`, { skip: lewati }, async () => {
    const m = masukanFixture(f.nama);
    const { pdf, luber } = await susunPdf(m, { font });
    assert.deepEqual(luber, []);
    assert.ok(pdf.length < 60_000, `ukuran ${pdf.length}`);
    const doc = await periksaPdf(pdf, f.nama);
    assert.equal(doc.getTitle(), `${m.template.tampilan.judul_pdf} ${m.siswa.nama}`);
  });

  test(`PDF uji ekstrem template ${f.nama}: muat satu halaman`, { skip: lewati }, async () => {
    const { pdf, luber } = await susunPdf(masukanEkstrem(bacaJson(f.template)), { font, logoContoh: true });
    assert.deepEqual(luber, [], `${f.nama}: ${luber.join(", ")}`);
    await periksaPdf(pdf, `${f.nama} ekstrem`);
  });
}

test("PDF dengan logo PNG dan dengan byte logo rusak tetap jadi", { skip: lewati }, async () => {
  const m = masukanFixture("telkom-sintetis");
  const a = await susunPdf({ ...m, logo: PNG_KECIL }, { font });
  const doc = await periksaPdf(a.pdf, "logo png");
  const gambar = doc.context.enumerateIndirectObjects().filter(([, o]) => o?.dict?.get?.(PDFName.of("Subtype")) === PDFName.of("Image"));
  assert.equal(gambar.length, 1, "logo tertanam");
  const b = await susunPdf({ ...m, logo: Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 1, 2, 3]) }, { font });
  await periksaPdf(b.pdf, "logo rusak");
  const c = await susunPdf({ ...m, logo: new TextEncoder().encode("<svg></svg>") }, { font });
  await periksaPdf(c.pdf, "logo svg ditolak");
});

test("PDF tanpa tautan tetap jadi dengan kotak QR menyusul", { skip: lewati }, async () => {
  const m = masukanFixture("variasi-a");
  const { pdf, luber } = await susunPdf({ ...m, tautan: null }, { font });
  assert.deepEqual(luber, []);
  await periksaPdf(pdf, "tanpa tautan");
});

test("PDF memuat glif di luar ASCII (apostrof tipografis, huruf beraksen)", { skip: lewati }, async () => {
  const m = masukanFixture("telkom-sintetis");
  const { pdf, luber } = await susunPdf({ ...m, siswa: { nama: "Syifa Nur’aini Élise", data: m.siswa.data } }, { font });
  assert.deepEqual(luber, []);
  await periksaPdf(pdf, "glif");
});

test("PDF dengan tanda tangan wali kelas menanam gambarnya; byte rusak tetap jadi", { skip: lewati }, async () => {
  const m = masukanFixture("telkom-sintetis");
  const a = await susunPdf({ ...m, ttd: PNG_KECIL }, { font });
  const doc = await periksaPdf(a.pdf, "ttd png");
  const gambar = doc.context.enumerateIndirectObjects().filter(([, o]) => o?.dict?.get?.(PDFName.of("Subtype")) === PDFName.of("Image"));
  assert.equal(gambar.length, 1, "ttd tertanam");
  assert.deepEqual(a.luber, []);
  const b = await susunPdf({ ...m, ttd: Uint8Array.from([0xff, 0xd8, 0xff, 1]) }, { font });
  await periksaPdf(b.pdf, "ttd jpeg ditolak");
  const c = await susunPdf({ ...m, ttd: PNG_KECIL, ttdKepsek: PNG_KECIL }, { font });
  const docC = await periksaPdf(c.pdf, "ttd walas dan kepsek");
  const gambarC = docC.context.enumerateIndirectObjects().filter(([, o]) => o?.dict?.get?.(PDFName.of("Subtype")) === PDFName.of("Image"));
  assert.equal(gambarC.length, 2, "dua tanda tangan tertanam");
});

test("PDF kelas versi cetak: satu halaman A4 per siswa, font dan logo ditanam sekali", { skip: lewati }, async () => {
  const m = masukanFixture("telkom-sintetis");
  const daftar = [m, { ...m, siswa: { ...m.siswa, nama: "Siswa Kedua" } }, { ...m, siswa: { ...m.siswa, nama: "Siswa Ketiga" } }];
  let kemajuan = 0;
  const h = await susunPdfKelas(daftar.map((x) => ({ ...x, logo: PNG_KECIL, ttd: PNG_KECIL })), { font, judul: "Laporan X-1", onHalaman: (n) => { kemajuan = n; } });
  const doc = await PDFDocument.load(h.pdf);
  assert.equal(doc.getPageCount(), 3);
  for (const p of doc.getPages()) assert.deepEqual(p.getSize().width.toFixed(1), (210 / 25.4 * 72).toFixed(1));
  assert.equal(kemajuan, 3);
  assert.deepEqual(h.luber, []);
  const deskriptor = doc.context.enumerateIndirectObjects().filter(([, o]) => o instanceof PDFDict && o.has(PDFName.of("FontFile2")));
  assert.equal(deskriptor.length, 3, "tiga berat font, ditanam sekali");
  const gambar = doc.context.enumerateIndirectObjects().filter(([, o]) => o?.dict?.get?.(PDFName.of("Subtype")) === PDFName.of("Image"));
  assert.equal(gambar.length, 2, "logo dan tanda tangan masing-masing ditanam sekali untuk tiga halaman");
});

test("PDF kelas: daftar kosong ditolak, sinyal batal menghentikan", { skip: lewati }, async () => {
  await assert.rejects(() => susunPdfKelas([], { font }), /nir:pdf_kelas_kosong/);
  const ac = new AbortController();
  ac.abort();
  assert.equal(await susunPdfKelas([masukanFixture("telkom-sintetis")], { font, sinyal: ac.signal }), null);
});
