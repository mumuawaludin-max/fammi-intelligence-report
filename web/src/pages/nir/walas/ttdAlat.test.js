import test from "node:test";
import assert from "node:assert/strict";
import { beriBantalan, kecerahanLatar, kotakIsi, latarJadiBening, periksaBerkasTtd, sudahBening, TTD_MAKS_DATA_URL, TTD_PIKSEL, ukuranPas, RASIO_TTD } from "./ttdAlat.js";
import { bytesTtd } from "../pdf/index.js";

/** Citra RGBA kertas abu terang dengan satu garis tinta biru tua di baris `yTinta`. */
function citraKertas(lebar, tinggi, { kertas = 236, yTinta = 5, x0 = 3, x1 = 12 } = {}) {
  const d = new Uint8ClampedArray(lebar * tinggi * 4);
  for (let i = 0; i < d.length; i += 4) d.set([kertas, kertas - 3, kertas - 10, 255], i);
  for (let x = x0; x <= x1; x++) d.set([29, 42, 107, 255], (yTinta * lebar + x) * 4);
  return d;
}

test("periksaBerkasTtd: hanya PNG, JPG, WEBP sampai 5 MB", () => {
  assert.equal(periksaBerkasTtd({ type: "image/png", size: 1000 }), null);
  assert.equal(periksaBerkasTtd({ type: "image/jpeg", size: 5 * 1024 * 1024 }), null);
  assert.equal(periksaBerkasTtd({ type: "image/svg+xml", size: 10 }), "jenis");
  assert.equal(periksaBerkasTtd({ type: "application/pdf", size: 10 }), "jenis");
  assert.equal(periksaBerkasTtd({ type: "image/png", size: 5 * 1024 * 1024 + 1 }), "besar_berkas");
  assert.equal(periksaBerkasTtd(null), "jenis");
});

test("sudahBening: PNG berlatar bening tidak dibersihkan ulang", () => {
  assert.equal(sudahBening(citraKertas(16, 10)), false, "foto kertas");
  const bening = citraKertas(16, 10);
  for (let i = 3; i < bening.length; i += 4) bening[i] = 0;
  for (let x = 3; x <= 12; x++) bening[(5 * 16 + x) * 4 + 3] = 255;
  assert.equal(sudahBening(bening), true);
  assert.deepEqual(kotakIsi(bening, 16, 10), { x: 3, y: 5, w: 10, h: 1 }, "tinta utuh tanpa dibersihkan");
});

test("latarJadiBening: kertas abu jadi bening, tinta tetap pekat", () => {
  const d = citraKertas(16, 10);
  assert.ok(Math.abs(kecerahanLatar(d) - 233) <= 2);
  latarJadiBening(d);
  assert.equal(d[3], 0, "kertas bening");
  assert.equal(d[(5 * 16 + 6) * 4 + 3], 255, "tinta pekat");
  assert.deepEqual(kotakIsi(d, 16, 10), { x: 3, y: 5, w: 10, h: 1 });
});

test("kotakIsi: gambar kosong berarti null", () => {
  const d = citraKertas(8, 8, { x0: 9, x1: 8 });
  latarJadiBening(d);
  assert.equal(kotakIsi(d, 8, 8), null);
});

test("beriBantalan dan ukuranPas tetap di dalam batas, tidak memperbesar", () => {
  assert.deepEqual(beriBantalan({ x: 1, y: 1, w: 5, h: 5 }, 8, 8, 3), { x: 0, y: 0, w: 8, h: 8 });
  assert.deepEqual(ukuranPas(100, 50, TTD_PIKSEL.lebar, TTD_PIKSEL.tinggi), { lebar: 100, tinggi: 50 });
  assert.deepEqual(ukuranPas(3000, 300, TTD_PIKSEL.lebar, TTD_PIKSEL.tinggi), { lebar: 660, tinggi: 66 });
  assert.deepEqual(ukuranPas(300, 1200, TTD_PIKSEL.lebar, TTD_PIKSEL.tinggi), { lebar: 60, tinggi: 240 });
  assert.equal(TTD_PIKSEL.lebar, Math.round(TTD_PIKSEL.tinggi * RASIO_TTD));
});

test("batas data URL sama dengan check constraint nir_ttd_walas", async () => {
  const fs = await import("node:fs");
  const sql = fs.readFileSync(new URL("../../../../../supabase/migrations/20261217110000_nir_ttd_walas.sql", import.meta.url), "utf8");
  assert.match(sql, new RegExp(`length\\(gambar\\) between 100 and ${TTD_MAKS_DATA_URL}\\b`));
});

test("bytesTtd: hanya data URL PNG yang diubah jadi byte", () => {
  const b = bytesTtd("data:image/png;base64,iVBORw0KGgo=");
  assert.deepEqual([...b.slice(0, 4)], [0x89, 0x50, 0x4e, 0x47]);
  assert.equal(bytesTtd("data:image/svg+xml;base64,PHN2Zy8+"), null);
  assert.equal(bytesTtd("data:image/png;base64,%%%"), null);
  assert.equal(bytesTtd(null), null);
});
