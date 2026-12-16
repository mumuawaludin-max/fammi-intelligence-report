import test from "node:test";
import assert from "node:assert/strict";
import { uraiJalur } from "./jalurSvg.js";
import { IKON_MATERIAL } from "../bersama/ikonMaterial.js";

const bulat = (seg) => seg.map((s) => s.map((v) => (typeof v === "number" ? Math.round(v * 1000) / 1000 : v)));

test("uraiJalur: perintah relatif, H, V, dan Z jadi segmen absolut", () => {
  assert.deepEqual(bulat(uraiJalur("M1 2h3v4H0V1zm5 5l1 1")), [
    ["M", 1, 2], ["L", 4, 2], ["L", 4, 6], ["L", 0, 6], ["L", 0, 1], ["Z"], ["M", 6, 7], ["L", 7, 8],
  ]);
});

test("uraiJalur: koordinat implisit setelah M menjadi L, angka rapat dibaca benar", () => {
  assert.deepEqual(bulat(uraiJalur("M0 0 1 1-2.5.5")), [["M", 0, 0], ["L", 1, 1], ["L", -2.5, 0.5]]);
});

test("uraiJalur: S dan T memantulkan titik kontrol, Q jadi kubik", () => {
  const s = uraiJalur("M0 0C0 1 1 1 1 0S2 -1 2 0");
  assert.deepEqual(bulat(s)[2], ["C", 1, -1, 2, -1, 2, 0]);
  const q = uraiJalur("M0 0Q1 1 2 0");
  assert.deepEqual(bulat(q)[1], ["C", 0.667, 0.667, 1.333, 0.667, 2, 0]);
});

test("uraiJalur: busur setengah lingkaran berakhir tepat di tujuan dan melewati puncak", () => {
  const seg = uraiJalur("M0 0A1 1 0 0 1 2 0");
  const akhir = seg[seg.length - 1];
  assert.deepEqual([akhir[5], akhir[6]], [2, 0]);
  assert.equal(seg.length, 3); // M + dua kubik 90 derajat
  // sapu=1 di sistem y ke bawah: busur lewat y = -1.
  assert.ok(Math.abs(seg[1][6] - -1) < 1e-9 && Math.abs(seg[1][5] - 1) < 1e-9);
});

test("uraiJalur: bendera busur yang ditulis rapat", () => {
  const a = uraiJalur("M0 0a1 1 0 0 1 2 0");
  const b = uraiJalur("M0 0a1 1 0 012 0");
  assert.deepEqual(bulat(a), bulat(b));
});

test("uraiJalur: semua ikon Material terurai tanpa galat dan berada di kotak 24", () => {
  for (const [nama, ikon] of Object.entries(IKON_MATERIAL)) {
    const seg = uraiJalur(ikon.d);
    assert.ok(seg.length > 2, nama);
    for (const s of seg) {
      for (const v of s.slice(1)) assert.ok(Number.isFinite(v) && v >= -1 && v <= 25, `${nama}: ${v}`);
    }
  }
});

test("uraiJalur menolak path rusak", () => {
  assert.throws(() => uraiJalur("1 2"), /nir:path_tidak_sah/);
  assert.throws(() => uraiJalur("M0"), /nir:path_tidak_sah/);
  assert.throws(() => uraiJalur("M0 0X1 1"), /nir:path_tidak_sah/);
});
