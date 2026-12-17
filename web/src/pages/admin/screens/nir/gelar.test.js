import test from "node:test";
import assert from "node:assert/strict";
import { buangGelar, gabungSimpanan, kembalikanGelar } from "./gelar.js";

const nama = {
  kepala: "Dr. Budi Rekaan, M.Si.",
  kelas: [
    { kunci: "X-1", label: "X-1", wali_kelas: "Ratna Fiktif, S.Pd." },
    { kunci: "X-2", label: "X-2", wali_kelas: "Hj. Sri Contoh, S.S.; Joko Sintetis, M.Pd." },
    { kunci: "X-3", label: "X-3", wali_kelas: "Hartono" },
  ],
};

test("buangGelar lalu kembalikanGelar memulihkan nama asli", () => {
  const b = buangGelar(nama);
  assert.equal(b.kepala, "Budi Rekaan");
  assert.deepEqual(b.kelas.map((k) => k.wali_kelas), ["Ratna Fiktif", "Sri Contoh; Joko Sintetis", "Hartono"]);
  const k = kembalikanGelar(b, b.simpanan);
  assert.equal(k.kepala, nama.kepala);
  assert.deepEqual(k.kelas.map((x) => x.wali_kelas), nama.kelas.map((x) => x.wali_kelas));
});

test("kembalikanGelar tidak menimpa nama yang disunting sesudah gelar dibuang", () => {
  const b = buangGelar(nama);
  const sunting = { kepala: "Siti Rekaan", kelas: b.kelas.map((k, i) => (i === 0 ? { ...k, wali_kelas: "Wali Pengganti, S.Pd." } : k)) };
  const k = kembalikanGelar(sunting, b.simpanan);
  assert.equal(k.kepala, "Siti Rekaan");
  assert.equal(k.kelas[0].wali_kelas, "Wali Pengganti, S.Pd.");
  assert.equal(k.kelas[1].wali_kelas, nama.kelas[1].wali_kelas);
});

test("tanpa simpanan nama tetap; kelas baru dari sheet ikut tersimpan", () => {
  const b = buangGelar(nama);
  assert.deepEqual(kembalikanGelar(b, null).kelas.map((x) => x.wali_kelas), b.kelas.map((x) => x.wali_kelas));
  const sheet = buangGelar({ kepala: "", kelas: [{ kunci: "XI-1", label: "XI-1", wali_kelas: "Dewi Contoh, S.Pd." }] });
  const s = gabungSimpanan(b.simpanan, sheet.simpanan);
  assert.equal(s.kepala, nama.kepala);
  assert.equal(kembalikanGelar({ kepala: "Budi Rekaan", kelas: sheet.kelas }, s).kelas[0].wali_kelas, "Dewi Contoh, S.Pd.");
});
