import test from "node:test";
import assert from "node:assert/strict";
import { unzipSync } from "fflate";
import { buatZip } from "./zip.js";

const enc = new TextEncoder();

test("buatZip: ZIP tanpa kompresi, isi utuh, nama kembar diberi akhiran", async () => {
  const entri = [
    { nama: "Laporan Karakter Budi.pdf", isi: enc.encode("%PDF-1 satu") },
    { nama: "Laporan Karakter Budi.pdf", isi: enc.encode("%PDF-1 dua") },
    { nama: "Laporan Karakter Ani.pdf", isi: new Uint8Array([0, 1, 2, 255]) },
  ];
  const blob = await buatZip(entri);
  assert.equal(blob.type, "application/zip");
  const b = new Uint8Array(await blob.arrayBuffer());
  // Tanda tangan header lokal PK\x03\x04 dan metode simpan 0 (tanpa kompresi) di setiap entri.
  let n = 0;
  for (let i = 0; i + 30 < b.length; i++) {
    if (b[i] === 0x50 && b[i + 1] === 0x4b && b[i + 2] === 3 && b[i + 3] === 4) {
      assert.equal(b[i + 8] | (b[i + 9] << 8), 0);
      n++;
    }
  }
  assert.equal(n, 3);
  const isi = unzipSync(b);
  assert.deepEqual(Object.keys(isi), ["Laporan Karakter Budi.pdf", "Laporan Karakter Budi (2).pdf", "Laporan Karakter Ani.pdf"]);
  assert.equal(new TextDecoder().decode(isi["Laporan Karakter Budi (2).pdf"]), "%PDF-1 dua");
  assert.deepEqual([...isi["Laporan Karakter Ani.pdf"]], [0, 1, 2, 255]);
});

test("buatZip menerima daftar kosong", async () => {
  const blob = await buatZip([]);
  assert.deepEqual(Object.keys(unzipSync(new Uint8Array(await blob.arrayBuffer()))), []);
});

test("buatZip menyaring ulang nama entri: daftar putih, batas panjang, nama perangkat Windows (K28)", async () => {
  const isiPdf = enc.encode("%PDF-1");
  const entri = [
    { nama: "../../Con.pdf", isi: isiPdf },
    { nama: `${"W".repeat(300)}.pdf`, isi: isiPdf },
    { nama: `${"W".repeat(300)}.pdf`, isi: isiPdf },
    { nama: "a\\b:c*.pdf", isi: isiPdf },
  ];
  const nama = Object.keys(unzipSync(new Uint8Array(await (await buatZip(entri)).arrayBuffer())));
  assert.equal(nama.length, 4);
  for (const n of nama) {
    assert.match(n, /^[A-Za-z0-9 ._()-]+\.pdf$/, n);
    assert.ok(n.length <= 130, n);
    assert.ok(!/^(con|prn|aux|nul|com[0-9]|lpt[0-9])(\.| |$)/i.test(n), n);
  }
  assert.equal(nama[0], "_Con.pdf");
  assert.equal(nama[2], `${"W".repeat(120)} (2).pdf`);
});
