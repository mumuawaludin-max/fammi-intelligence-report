import test from "node:test";
import assert from "node:assert/strict";
import { bandingAlami, jenjangDariKunci, kunciKelas, urutKelas } from "./kelas.js";
import { bacaJson } from "./__uji__/bantu.js";

const vektor = bacaJson("vektor-uji.json");
const telkom = bacaJson("template-telkom.json");

test("kunci_kelas: semua vektor (kasus 9 sampai 11)", () => {
  for (const v of vektor.kunci_kelas.vektor) {
    assert.equal(kunciKelas(v.teks, bacaJson(v.template).sumber.kelas), v.harapan, v.teks);
  }
});

test("kunci kelas idempoten dan tidak pernah cocok sebagian", () => {
  const aturan = telkom.sumber.kelas;
  for (const teks of ["Kelas X-1", "Kelas XI MIGO 1", "Kelas XII - MISOS - 3 - SMA Telkom Bandung"]) {
    const k = kunciKelas(teks, aturan);
    assert.equal(kunciKelas(k, aturan), k);
  }
  assert.notEqual(kunciKelas("Kelas X-1", aturan), kunciKelas("Kelas X-10", aturan));
  assert.equal(kunciKelas("Kelas XI MIGO 1", aturan), kunciKelas("Kelas XI - MIGEO - 1 - SMA Telkom Bandung", aturan));
  assert.equal(kunciKelas("", aturan), "");
});

test("urutan alami: angka sebagai angka", () => {
  const label = ["Kelas X - 10", "Kelas X - 2", "Kelas X - 1", "Kelas X - 11"];
  assert.deepEqual([...label].sort(bandingAlami), ["Kelas X - 1", "Kelas X - 2", "Kelas X - 10", "Kelas X - 11"]);
});

test("urutan kelas: jenjang eksplisit lalu label alami", () => {
  const daftar = [
    { jenjang: "XII", label: "Kelas XII - MIGEO - 1" },
    { jenjang: "X", label: "Kelas X - 10" },
    { jenjang: "XI", label: "Kelas XI - MISOS - 1" },
    { jenjang: "XI", label: "Kelas XI - MIGEO - 3" },
    { jenjang: "X", label: "Kelas X - 9" },
  ];
  assert.deepEqual(urutKelas(daftar, ["X", "XI", "XII"]).map((k) => k.label), [
    "Kelas X - 9", "Kelas X - 10", "Kelas XI - MIGEO - 3", "Kelas XI - MISOS - 1", "Kelas XII - MIGEO - 1",
  ]);
  const alami = urutKelas([{ jenjang: "10", label: "10A" }, { jenjang: "9", label: "9B" }, { jenjang: "9", label: "9A" }], "alami");
  assert.deepEqual(alami.map((k) => k.label), ["9A", "9B", "10A"]);
});

test("jenjang dari kunci kelas", () => {
  assert.equal(jenjangDariKunci("7A", ["^(?<jenjang>\\d+)"]), "7");
  assert.equal(jenjangDariKunci("ABC", ["^(?<jenjang>\\d+)"]), null);
  assert.equal(jenjangDariKunci("XI|MIGEO|1"), "XI");
});
