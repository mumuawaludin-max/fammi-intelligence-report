import test from "node:test";
import assert from "node:assert/strict";
import { bacaCsv, pecahCsv, sumberDokumenCsv } from "./csv.js";
import { bacaTeks } from "./__uji__/bantu.js";

test("BOM dibuang dan CRLF sama dengan LF (kasus 18)", () => {
  const lf = bacaCsv("﻿Nama,Kelas\nRara,X-1\n");
  const crlf = bacaCsv("Nama,Kelas\r\nRara,X-1\r\n");
  assert.deepEqual(lf.judul, ["Nama", "Kelas"]);
  assert.deepEqual(lf.baris, crlf.baris);
  assert.deepEqual(lf.baris, [{ Nama: "Rara", Kelas: "X-1" }]);
});

test("field berkutip: koma, baris baru, dan kutip ganda (kasus 19)", () => {
  const { baris } = bacaCsv('Nama,Nilai,Catatan\nRara,"0,75","baris satu\nbaris ""dua"""\n');
  assert.deepEqual(baris, [{ Nama: "Rara", Nilai: "0,75", Catatan: 'baris satu\nbaris "dua"' }]);
});

test("baris kosong dan baris koma saja dilewati, nomor baris tetap (kasus 17)", () => {
  const { baris, nomor } = bacaCsv("Nama,Kelas\nA,X-1\n,\n\nB,X-2\n");
  assert.deepEqual(baris.map((b) => b.Nama), ["A", "B"]);
  assert.deepEqual(nomor, [2, 5]);
});

test("baris tanpa akhir baris baru dan sel kurang", () => {
  assert.deepEqual(pecahCsv("a,b\n1"), [["a", "b"], ["1"]]);
  assert.deepEqual(bacaCsv("a,b\n1").baris, [{ a: "1", b: "" }]);
  assert.deepEqual(bacaCsv("").baris, []);
});

test("fixture Telkom: X.csv ber-BOM LF, XI.csv CRLF dengan baris kosong", () => {
  const x = bacaCsv(bacaTeks("telkom-sintetis-X.csv"));
  const xi = bacaCsv(bacaTeks("telkom-sintetis-XI.csv"));
  assert.equal(x.judul[0], "Nama");
  assert.equal(x.baris.length, 10);
  assert.equal(xi.baris.length, 4);
  const dok = sumberDokumenCsv(bacaTeks("telkom-sintetis-X.csv"), "telkom-sintetis-X.csv");
  assert.equal(dok.kunci_kolom, "judul");
  assert.ok(dok.kolom.some((k) => k.judul === "GRAND PERSEN"));
});

test("jumlah sel per baris, judul ganda, dan pemisah titik koma dilaporkan", () => {
  const c = bacaCsv("Nama,Kelas,Nilai\nA,X-1,1\nB,X-1\nC,X-1,1,0\n");
  assert.equal(c.jumlah_judul, 3);
  assert.deepEqual(c.jumlah_sel, [3, 2, 4]);
  assert.deepEqual(c.judul_ganda, []);
  assert.equal(c.pemisah_terduga, null);
  assert.deepEqual(bacaCsv("Nama,Nilai,Nilai\nA,1,2\n").judul_ganda, ["Nilai"]);
  assert.equal(bacaCsv("Nama;Kelas;Nilai\nA;X-1;0,75\n").pemisah_terduga, ";");
  const dok = sumberDokumenCsv("Nama,Kelas\nA,X-1\n", "X.csv");
  assert.deepEqual([dok.jumlah_sel, dok.jumlah_judul], [[2], 2]);
});
