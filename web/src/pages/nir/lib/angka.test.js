import test from "node:test";
import assert from "node:assert/strict";
import { bacaNilai, bulat, bulatGeser, persenTampil, rata, samaNilai } from "./angka.js";
import { bacaJson } from "./__uji__/bantu.js";

const vektor = bacaJson("vektor-uji.json");

test("baca_nilai: semua vektor (kasus 15, 16)", () => {
  for (const v of vektor.baca_nilai.vektor) {
    const skala = v.template ? bacaJson(v.template).skala : undefined;
    const hasil = bacaNilai(v.teks, v.format, skala);
    if (typeof v.harapan === "string" && v.harapan.startsWith("galat:")) {
      assert.equal(hasil.galat, v.harapan.slice(6), `${v.format} ${JSON.stringify(v.teks)}`);
    } else if (v.harapan == null) {
      assert.equal(hasil.nilai, null, `${v.format} ${JSON.stringify(v.teks)}`);
    } else {
      assert.ok(Math.abs(hasil.nilai - v.harapan) < 1e-9, `${v.format} ${JSON.stringify(v.teks)} -> ${hasil.nilai}`);
    }
  }
});

test("baca_nilai: angka dan larik dari API", () => {
  assert.equal(bacaNilai(0.7857142857142857, "otomatis").nilai, 0.7857142857142857);
  assert.equal(bacaNilai(75, "otomatis").nilai, 0.75);
  assert.equal(bacaNilai(1, "otomatis").nilai, 1);
  assert.equal(bacaNilai(28.5, "persen_0_100").nilai, 0.285);
  assert.equal(bacaNilai(["0,75"], "otomatis").nilai, 0.75);
  assert.equal(bacaNilai([], "otomatis").nilai, null);
  assert.equal(bacaNilai(null, "otomatis").nilai, null);
  assert.equal(bacaNilai(["1", "2"], "otomatis").galat, "nilai_tak_terbaca");
  assert.equal(bacaNilai(true, "otomatis").galat, "nilai_tak_terbaca");
  assert.equal(bacaNilai({ a: 1 }, "otomatis").galat, "nilai_tak_terbaca");
  assert.equal(bacaNilai(Number.NaN, "otomatis").galat, "nilai_tak_terbaca");
  assert.equal(bacaNilai("1.2.3", "otomatis").galat, "nilai_tak_terbaca");
});

test("pembulatan: semua vektor (kasus 6, 7)", () => {
  for (const v of vektor.pembulatan.vektor) {
    assert.equal(bulatGeser(v.nilai, 2, v.desimal), v.harapan, `${v.nilai} desimal ${v.desimal}`);
  }
});

test("pembulatan: half-up aman dari galat float", () => {
  assert.equal(bulat(87.5), 88);
  assert.equal(bulat(79.76), 80);
  assert.equal(bulat(62.5), 63);
  assert.equal(bulat(28.499999999999996), 29, "derau float dibersihkan dulu");
  assert.equal(persenTampil(0.797619), 80);
  assert.equal(persenTampil(0.285), 29);
  assert.equal(persenTampil(0.575), 58);
  assert.equal(persenTampil(null), null);
  assert.equal(bulat(81.625, 2), 81.63);
  assert.equal(bulat(0), 0);
  assert.equal(bulat(100), 100);
  assert.equal(bulat(1.005, 2), 1.01);
});

test("seri dengan toleransi dan rata-rata", () => {
  assert.ok(samaNilai((0.2 + 0.2 + 0.2) / 3, 0.2));
  assert.ok(!samaNilai(0.2, 0.2001));
  assert.ok(samaNilai(null, null));
  assert.ok(!samaNilai(null, 0));
  assert.equal(rata([]), null);
  assert.equal(rata([1, 0.5]), 0.75);
});
