import test from "node:test";
import assert from "node:assert/strict";
import { ASAL_RAPOR } from "../bersama/tautan.js";
import { TOKEN_EKSTREM } from "../lib/wizard.js";
import { KOREKSI_QR, isiQr, jalurQr, matriksQr, persegiQr } from "./qr.js";
import { TOKEN_UJI } from "./__uji__/bantuPdf.js";

test("isi QR adalah tautan rapor dari ASAL_RAPOR, bukan teks tetap", () => {
  assert.equal(isiQr(TOKEN_UJI), `${ASAL_RAPOR}/r/${TOKEN_UJI}`);
  assert.equal(isiQr(TOKEN_UJI), `https://fammi.id/r/${TOKEN_UJI}`);
  assert.throws(() => isiQr("pendek"));
  assert.throws(() => isiQr(null));
  assert.throws(() => isiQr(`${TOKEN_UJI.slice(0, 21)}/`));
});

test("matriks QR tautan rapor: versi 3 (29 x 29), deterministik", () => {
  const m = matriksQr(isiQr(TOKEN_UJI));
  assert.equal(m.length, 29);
  assert.ok(m.every((b) => b.length === 29 && b.every((x) => typeof x === "boolean")));
  assert.deepEqual(matriksQr(isiQr(TOKEN_UJI)), m);
  assert.notDeepEqual(matriksQr(isiQr(TOKEN_EKSTREM)), m);
});

test("matriks QR punya tiga pola pencari di sudut", () => {
  const m = matriksQr(isiQr(TOKEN_UJI));
  const n = m.length;
  const pola = [
    [1, 1, 1, 1, 1, 1, 1],
    [1, 0, 0, 0, 0, 0, 1],
    [1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1],
    [1, 0, 1, 1, 1, 0, 1],
    [1, 0, 0, 0, 0, 0, 1],
    [1, 1, 1, 1, 1, 1, 1],
  ];
  for (const [r0, c0] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    for (let r = 0; r < 7; r++) for (let c = 0; c < 7; c++) assert.equal(m[r0 + r][c0 + c], pola[r][c] === 1, `${r0},${c0}`);
  }
});

test("informasi format QR menyatakan koreksi galat M", () => {
  assert.equal(KOREKSI_QR, "M");
  const m = matriksQr(isiQr(TOKEN_UJI));
  // Bit format 14 dan 13 (modul (8,0) dan (8,1)) = tingkat koreksi XOR topeng 10: M (00) -> 1, 0.
  assert.equal(m[8][0], true);
  assert.equal(m[8][1], false);
});

test("persegiQr dan jalurQr menutup tepat modul gelap", () => {
  const m = matriksQr(isiQr(TOKEN_UJI));
  const tutup = m.map((b) => b.map(() => false));
  for (const p of persegiQr(m)) {
    assert.ok(p.w >= 1);
    for (let x = p.x; x < p.x + p.w; x++) {
      assert.equal(tutup[p.y][x], false, "tumpang tindih");
      tutup[p.y][x] = true;
    }
  }
  assert.deepEqual(tutup, m);
  const d = jalurQr(m);
  assert.match(d, /^(M\d+ \d+h\d+v1h-\d+z)+$/);
  assert.equal(d.split("M").length - 1, persegiQr(m).length);
});
