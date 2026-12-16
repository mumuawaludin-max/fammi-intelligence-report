import test from "node:test";
import assert from "node:assert/strict";
import { normalisasiFormula, sidikDaftar, sidikFormula, sidikKolomTemplate } from "./sidik.js";
import { bacaJson } from "./__uji__/bantu.js";

test("sidik formula: spasi diabaikan, null untuk formula kosong", async () => {
  const a = await sidikFormula("Average(thisRow.[A], thisRow.[B])");
  const b = await sidikFormula("Average( thisRow.[A],\n  thisRow.[B] )");
  assert.equal(a, b);
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.equal(await sidikFormula(""), null);
  assert.equal(await sidikFormula(null), null);
  assert.equal(normalisasiFormula(" a \t b\n"), "ab");
});

test("sidik daftar: deterministik dan tidak bergantung urutan masukan", async () => {
  const daftar = [
    { id: "c-b", rumus: "If(x=0, 0, y)" },
    { id: "c-a", rumus: "Average(p, q)" },
    { id: "c-c", rumus: null },
  ];
  const s1 = await sidikDaftar(daftar);
  const s2 = await sidikDaftar([...daftar].reverse());
  const s3 = await sidikDaftar(daftar.map((x) => ({ ...x, rumus: x.rumus && ` ${x.rumus} ` })));
  assert.equal(s1, s2);
  assert.equal(s1, s3);
  const s4 = await sidikDaftar([{ ...daftar[0], rumus: "If(x=0, 1, y)" }, daftar[1], daftar[2]]);
  assert.notEqual(s1, s4);
});

test("sidikKolomTemplate: hanya peran bernilai yang punya id", async () => {
  const t = bacaJson("template-telkom.json");
  const idNilai = t.sumber.kolom.nilai_akhir.id;
  const hasil = await sidikKolomTemplate(t, { [idNilai]: "Average(a, b)" });
  assert.equal(hasil.nilai_akhir.id, idNilai);
  assert.equal(hasil.nilai_akhir.sha256, await sidikFormula("Average(a,b)"));
  assert.equal(hasil["karakter.K1"].sha256, null);
  assert.equal("nama" in hasil, false);
  assert.equal(Object.keys(hasil).length, 1 + 4 + 16);
  const a = await sidikKolomTemplate(bacaJson("template-variasi-a.json"), {});
  assert.deepEqual(a, {}, "template tanpa id kolom (jalur CSV) tidak punya sidik");
});
