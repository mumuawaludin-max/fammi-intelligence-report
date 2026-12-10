import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as konten from "./pranikahKonten.js";

// Semua string di modul konten, termasuk isi fungsi templat.
function semuaTeks(nilai, hasil = []) {
  if (typeof nilai === "string") hasil.push(nilai);
  else if (typeof nilai === "function") hasil.push(nilai(2026));
  else if (Array.isArray(nilai)) nilai.forEach((v) => semuaTeks(v, hasil));
  else if (nilai && typeof nilai === "object") Object.values(nilai).forEach((v) => semuaTeks(v, hasil));
  return hasil;
}

test("enam aspek mengeja PROTEK", () => {
  assert.equal(konten.ASPEK.map((a) => a.huruf).join(""), "PROTEK");
  for (const a of konten.ASPEK) assert.ok(a.label && a.manfaat, a.huruf);
});

test("teks halaman tanpa tanda pisah panjang dan tanpa kata klise CLAUDE.md", () => {
  const dilarang = [
    "sangat penting", "perlu dicatat", "pada dasarnya", "sesungguhnya", "tentu saja", "dengan demikian",
    "merupakan", "terdapat", "komprehensif", "holistik", "seamless",
  ];
  for (const t of semuaTeks(konten)) {
    assert.ok(!/[—–]/.test(t), `tanda pisah panjang: ${t}`);
    for (const k of dilarang) assert.ok(!t.toLowerCase().includes(k), `"${k}" di: ${t}`);
  }
});

test("angka di pratinjau laporan selalu berpenanda contoh", () => {
  assert.match(konten.CONTOH_LAPORAN.penanda, /contoh/i);
  assert.deepEqual(Object.keys(konten.CONTOH_LAPORAN.aspek).sort(), konten.ASPEK.map((a) => a.kunci).sort());
});

test("cara kerja tiga langkah dan cuplikan ponsel berpenanda contoh", () => {
  assert.equal(konten.CARA.langkah.length, 3);
  assert.match(konten.PENANDA_CONTOH, /contoh/i);
  const alur = readFileSync(new URL("./AlurCara.jsx", import.meta.url), "utf8");
  assert.ok(alur.includes("{PENANDA_CONTOH}"), "layar ponsel wajib menampilkan penanda contoh");
  assert.ok(konten.ASPEK.some((a) => a.huruf === konten.LAYAR.arti.huruf));
  assert.equal(konten.LAYAR.isi.total, konten.ASPEK.length * 7);
});

test("setiap tautan navigasi menunjuk bagian yang ada di halaman", () => {
  const jsx = readFileSync(new URL("./PranikahPage.jsx", import.meta.url), "utf8");
  for (const n of [...konten.NAV, { id: "ikut" }]) {
    assert.ok(jsx.includes(`id="${n.id}"`), `bagian #${n.id} tidak ada`);
  }
});

test("tanpa tautan formulir, tombol daftar membuka email tim Fammi", () => {
  if (konten.TAUTAN_DAFTAR) return;
  assert.match(konten.MAILTO, /^mailto:[^?]+@[^?]+\?subject=/);
});
