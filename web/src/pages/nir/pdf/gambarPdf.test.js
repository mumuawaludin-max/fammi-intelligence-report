// Uji penggambar PDF dengan pdf-lib dan font Google Sans Flex WOFF sungguhan dari paket (RA6: fontkit
// membaca WOFF dan melakukan subset). Dilewati bila paket font belum terpasang.

import test from "node:test";
import assert from "node:assert/strict";
import { PDFDict, PDFDocument, PDFName } from "pdf-lib";
import { susunPdf } from "./gambarPdf.js";
import { FIXTURE, bacaJson, fontPaket, masukanEkstrem, masukanFixture } from "./__uji__/bantuPdf.js";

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
});
