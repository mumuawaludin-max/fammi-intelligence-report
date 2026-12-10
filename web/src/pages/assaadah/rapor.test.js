import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { HALAMAN, HALAMAN_IDS, NADA, NADA_BATANG, cariHalaman, halamanSah, tombolDock } from "./raporMeta.js";
import { lebarBatang, nomorHalaman, periksaLaporan, semuaTeks, tinggiKolom } from "./raporAturan.js";
import { RAPOR_CONTOH } from "./raporContoh.js";

test("sembilan halaman sesuai desain, id unik, kode A1 sampai G1", () => {
  assert.equal(HALAMAN.length, 9);
  assert.equal(new Set(HALAMAN_IDS).size, 9);
  assert.deepEqual(HALAMAN.map((h) => h.kode), ["A1", "B1", "B2", "B3", "C1", "D1", "E1", "F1", "G1"]);
  assert.equal(nomorHalaman(0), "1/9");
  assert.equal(nomorHalaman(8), "9/9");
});

test("dock: tujuh tombol, Karakter memuat tiga halaman", () => {
  const dock = tombolDock();
  assert.equal(dock.length, 7);
  assert.deepEqual(dock.find((t) => t.id === "karakter").halaman, ["karakter-tk", "karakter-sd", "akademik"]);
  assert.deepEqual(dock.flatMap((t) => t.halaman), HALAMAN_IDS);
});

test("id halaman asing jatuh ke halaman pertama", () => {
  for (const asing of ["__proto__", "constructor", "../x", "", null, undefined, 7]) {
    assert.equal(cariHalaman(asing), null);
    assert.equal(halamanSah(asing), "ringkasan");
  }
  assert.equal(halamanSah("keluarga"), "keluarga");
});

test("data contoh lengkap untuk kesembilan halaman dan bertanda contoh", () => {
  assert.deepEqual(periksaLaporan(RAPOR_CONTOH), []);
  assert.equal(RAPOR_CONTOH.contoh, true);
  assert.equal(RAPOR_CONTOH.yayasan.nama, "Yayasan Islam Assa'adah");
});

test("periksaLaporan menangkap bagian yang hilang", () => {
  const rusak = structuredClone(RAPOR_CONTOH);
  delete rusak.halaman.risiko;
  rusak.halaman.unit.panel = [rusak.halaman.unit.panel[0]];
  rusak.halaman.akademik.temuan = { label: "x" };
  const m = periksaLaporan(rusak);
  assert.ok(m.includes("halaman risiko tidak ada"));
  assert.ok(m.includes("halaman unit: panel harus dua"));
  assert.ok(m.includes("halaman akademik: temuan kosong"));
});

test("semua nada di data contoh dikenal", () => {
  const nada = [];
  const jalan = (v, kunci) => {
    if (kunci === "nada" && typeof v === "string") nada.push(v);
    else if (Array.isArray(v)) v.forEach((x) => jalan(x));
    else if (v && typeof v === "object") Object.entries(v).forEach(([k, x]) => jalan(x, k));
  };
  jalan(RAPOR_CONTOH);
  for (const n of nada) assert.ok(NADA_BATANG.includes(n) || NADA.includes(n), `nada tidak dikenal: ${n}`);
});

test("skala tampilan: batang dan kolom", () => {
  assert.equal(lebarBatang(50), 50);
  assert.equal(lebarBatang(13, 26), 50);
  assert.equal(lebarBatang(null), 0);
  assert.equal(lebarBatang(140), 100);
  assert.equal(lebarBatang(5, 0), 0);
  assert.deepEqual(tinggiKolom([{ nilai: null }, { nilai: 0 }, { nilai: 100 }]), [null, 0, 100]);
});

test("teks tanpa em-dash dan tanpa kata terlarang CLAUDE.md", () => {
  const terlarang = ["sangat penting", "perlu dicatat", "pada dasarnya", "sesungguhnya", "tentu saja", "dengan demikian", "merupakan", "terdapat", "komprehensif", "holistik"];
  const sumber = [
    ...semuaTeks(RAPOR_CONTOH),
    readFileSync(new URL("./RaporYayasanAssaadah.jsx", import.meta.url), "utf8"),
    readFileSync(new URL("./RaporHalaman.jsx", import.meta.url), "utf8"),
  ];
  for (const t of sumber) {
    assert.ok(!t.includes("\u2014"), `em-dash di: ${t.slice(0, 60)}`);
    for (const k of terlarang) assert.ok(!t.toLowerCase().includes(k), `kata terlarang "${k}"`);
  }
});
