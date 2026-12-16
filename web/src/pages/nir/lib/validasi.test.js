import test from "node:test";
import assert from "node:assert/strict";
import { jenjangDokumen, validasiPenarikan } from "./validasi.js";
import { sumberDokumenCsv } from "./csv.js";
import { adaIsu } from "./isu.js";
import { peranKolom } from "./template.js";
import { bacaJson, bacaTeks, sumberDariMasukan } from "./__uji__/bantu.js";

const telkom = bacaJson("template-telkom.json");
const salin = (o) => JSON.parse(JSON.stringify(o));

/** Dokumen jalur API sintetis: semua kolom template ada, sidik sama dengan template. */
function dokumenApi(template, petunjuk = "Penilaian Karakter (X)") {
  const kolom = peranKolom(template).map(({ spek }) => ({ id: spek.id, judul: spek.judul }));
  const sf = template.sidik_formula;
  const sidikKolom = {};
  for (const h of Object.values(sf.kolom)) sidikKolom[h.id] = h.sha256;
  return {
    petunjuk_jenjang: petunjuk,
    kunci_kolom: "id",
    kolom,
    baris: [],
    sidik: { kolom: sidikKolom, tabel_acuan: sf.tabel_acuan.map((a) => ({ tabel_id: a.tabel_id, sha256: a.sha256 ?? "x" })) },
  };
}

function templateBersidikAcuan() {
  const t = salin(telkom);
  t.sidik_formula.tabel_acuan = t.sidik_formula.tabel_acuan.map((a, i) => ({ ...a, sha256: `acuan${i}` }));
  return t;
}

test("jalur CSV: sidik tidak diperiksa dan diberi peringatan", () => {
  const h = bacaJson("telkom-sintetis.hasil.json");
  const v = validasiPenarikan(sumberDariMasukan(h.masukan), telkom);
  assert.deepEqual(v.galat, []);
  assert.ok(adaIsu(v.peringatan, "sidik_tidak_diperiksa"));
  assert.ok(Object.values(v.sidik).every((s) => s === "tidak_diperiksa"));
  assert.ok("nilai_akhir" in v.sidik);
  assert.deepEqual(v.dokumen.map((d) => d.jenjang), ["X", "XI"]);
});

test("jalur API: sidik cocok bila formula dan tabel acuan sama", () => {
  const t = templateBersidikAcuan();
  const dok = dokumenApi(t);
  dok.sidik.tabel_acuan = t.sidik_formula.tabel_acuan.map((a) => ({ tabel_id: a.tabel_id, sha256: a.sha256 }));
  const v = validasiPenarikan({ jalur: "superhuman", dokumen: [dok] }, t);
  assert.deepEqual(v.galat, []);
  assert.equal(adaIsu(v.peringatan, "sidik_berubah"), false);
  assert.ok(Object.values(v.sidik).every((s) => s === "cocok"), JSON.stringify(v.sidik));
});

test("jalur API: formula berubah dan tabel acuan berubah memberi peringatan sidik_berubah", () => {
  const t = templateBersidikAcuan();
  const dok = dokumenApi(t);
  dok.sidik.kolom[t.sidik_formula.kolom["karakter.K2"].id] = "beda";
  dok.sidik.tabel_acuan = t.sidik_formula.tabel_acuan.map((a, i) => ({ tabel_id: a.tabel_id, sha256: i === 0 ? "beda" : a.sha256 }));
  const v = validasiPenarikan({ jalur: "superhuman", dokumen: [dok] }, t);
  assert.equal(v.sidik["karakter.K2"], "berubah");
  assert.equal(v.sidik["karakter.K1"], "cocok");
  assert.equal(v.sidik[`tabel_acuan.${t.sidik_formula.tabel_acuan[0].tabel_id}`], "berubah");
  assert.equal(v.sidik[`tabel_acuan.${t.sidik_formula.tabel_acuan[1].tabel_id}`], "cocok");
  assert.ok(adaIsu(v.peringatan, "sidik_berubah:karakter.K2"));
  assert.deepEqual(v.galat, [], "sidik berubah adalah peringatan, bukan galat");
});

test("sidik tabel acuan yang belum dihitung (null) dianggap berubah", () => {
  const dok = dokumenApi(telkom);
  const v = validasiPenarikan({ jalur: "superhuman", dokumen: [dok] }, telkom);
  for (const a of telkom.sidik_formula.tabel_acuan) assert.equal(v.sidik[`tabel_acuan.${a.tabel_id}`], "berubah");
});

test("kolom hilang memberi galat kolom_tidak_ada per dokumen", () => {
  const dok = dokumenApi(telkom);
  const idHilang = telkom.sumber.kolom.indikator.K4P7.id;
  dok.kolom = dok.kolom.filter((k) => k.id !== idHilang);
  const v = validasiPenarikan({ jalur: "superhuman", dokumen: [dok] }, telkom);
  assert.ok(adaIsu(v.galat, "kolom_tidak_ada"));
  const g = v.galat.find((x) => x.kode === "kolom_tidak_ada");
  assert.equal(g.lokasi.peran, "indikator.K4P7");
  assert.equal(g.lokasi.kolom_id, idHilang);
});

test("jalur CSV memakai judul kolom", () => {
  const csv = bacaTeks("telkom-sintetis-X.csv").replace("PERSENK4P7", "PERSENK4P77");
  const v = validasiPenarikan({ jalur: "csv", dokumen: [sumberDokumenCsv(csv, "telkom-sintetis-X.csv")] }, telkom);
  assert.ok(adaIsu(v.galat, "kolom_tidak_ada"));
  assert.equal(v.galat.find((x) => x.kode === "kolom_tidak_ada").lokasi.kolom, "PERSENK4P7");
});

test("jenjang dokumen: tak terbaca dan ganda", () => {
  assert.equal(jenjangDokumen("Penilaian Karakter (XII)", telkom.sumber.jenjang.pola), "XII");
  const dok = sumberDokumenCsv(bacaTeks("telkom-sintetis-X.csv"), "ekspor.csv");
  const v1 = validasiPenarikan({ jalur: "csv", dokumen: [dok] }, telkom);
  assert.ok(adaIsu(v1.galat, "jenjang_tak_terbaca:ekspor.csv"));
  const a = sumberDokumenCsv(bacaTeks("telkom-sintetis-X.csv"), "X.csv");
  const b = sumberDokumenCsv(bacaTeks("telkom-sintetis-X.csv"), "salinan X.csv");
  const v2 = validasiPenarikan({ jalur: "csv", dokumen: [a, b] }, telkom);
  assert.ok(adaIsu(v2.galat, "jenjang_ganda"));
  assert.ok(adaIsu(validasiPenarikan({ jalur: "csv", dokumen: [] }, telkom).galat, "dokumen_kosong"));
});

test("jalur API tanpa sidik di semua dokumen: berubah (terbit terblokir), bukan tidak_diperiksa", () => {
  const t = templateBersidikAcuan();
  const a = dokumenApi(t, "Penilaian Karakter (X)");
  const b = dokumenApi(t, "Penilaian Karakter (XI)");
  a.sidik = null;
  b.sidik = null;
  const v = validasiPenarikan({ jalur: "superhuman", dokumen: [a, b] }, t);
  assert.ok(Object.values(v.sidik).length > 0);
  assert.ok(Object.values(v.sidik).every((s) => s === "berubah"), JSON.stringify(v.sidik));
  assert.equal(adaIsu(v.peringatan, "sidik_tidak_diperiksa"), false, "pesan jalur CSV tidak boleh muncul");
  assert.ok(adaIsu(v.peringatan, "sidik_tidak_ada:Penilaian Karakter (X)"));
  assert.ok(adaIsu(v.peringatan, "sidik_tidak_ada:Penilaian Karakter (XI)"));
  assert.equal(adaIsu(v.peringatan, "sidik_berubah"), false, "penyebabnya sidik hilang, bukan formula beda");
});

test("jalur API: sebagian dokumen tanpa sidik tetap berubah dengan pesan sidik_tidak_ada", () => {
  const t = templateBersidikAcuan();
  const a = dokumenApi(t, "Penilaian Karakter (X)");
  a.sidik.tabel_acuan = t.sidik_formula.tabel_acuan.map((x) => ({ tabel_id: x.tabel_id, sha256: x.sha256 }));
  const b = dokumenApi(t, "Penilaian Karakter (XI)");
  b.sidik = null;
  const v = validasiPenarikan({ jalur: "superhuman", dokumen: [a, b] }, t);
  assert.ok(Object.values(v.sidik).every((s) => s === "berubah"));
  assert.ok(adaIsu(v.peringatan, "sidik_tidak_ada:Penilaian Karakter (XI)"));
  assert.equal(adaIsu(v.peringatan, "sidik_tidak_ada:Penilaian Karakter (X)"), false);
  assert.equal(adaIsu(v.peringatan, "sidik_berubah"), false);
});
