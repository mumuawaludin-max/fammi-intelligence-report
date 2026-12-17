import test from "node:test";
import assert from "node:assert/strict";
import { bacaKelengkapan, bacaMasterTindakLanjut, kunciBelumDisetujui, petaMasterTindakLanjut, tandaiMasterDisetujui } from "./sumber.js";
import { adaIsu } from "./isu.js";
import { bangunDataset } from "./dataset.js";
import { bacaJson, bacaKelengkapanFixture, sumberDariMasukan } from "./__uji__/bantu.js";

const vektor = bacaJson("vektor-uji.json");
const telkom = bacaJson("template-telkom.json");

test("master_tindak_lanjut: awalan tahap, baris kosong, indikator tak dikenal (kasus 31, 32)", () => {
  const v = vektor.master_tindak_lanjut;
  const hasil = bacaMasterTindakLanjut(v.baris_sheet, bacaJson(v.template));
  assert.deepEqual(hasil.baris, v.harapan.baris);
  for (const p of v.harapan.galat_wajib_ada) assert.ok(adaIsu(hasil.galat, p), p);
});

test("master tindak lanjut fixture Telkom: 64 baris (16 indikator x 4 rubrik) tanpa galat, tanpa awalan", () => {
  const { baris, galat } = bacaMasterTindakLanjut(bacaJson("telkom-sintetis.tindak-lanjut.json"), telkom);
  assert.deepEqual(galat, []);
  assert.equal(baris.length, 64);
  for (const b of baris) {
    assert.equal(b.tahap.length, telkom.tindak_lanjut.jumlah_tahap);
    for (const t of b.tahap) assert.ok(!/^Tahap/i.test(t) && t === t.trim(), t);
  }
});

test("master ganda dan kategori tak dikenal bergalat", () => {
  const baris = bacaJson("telkom-sintetis.tindak-lanjut.json").slice(0, 1);
  const ganda = bacaMasterTindakLanjut([baris[0], baris[0]], telkom);
  assert.equal(ganda.baris.length, 1);
  assert.ok(adaIsu(ganda.galat, "master_ganda:3"));
  const kat = bacaMasterTindakLanjut([{ ...baris[0], Rubrik: "SANGAT JARANG" }], telkom);
  assert.ok(adaIsu(kat.galat, "kategori_master_tak_dikenal:2"));
});

test("kelengkapan_xlsx: bentuk tunggal dan galat tidak seragam (kasus 14, 38)", () => {
  for (const v of vektor.kelengkapan_xlsx.vektor) {
    const hasil = bacaKelengkapan(v.baris_sheet, bacaJson(vektor.kelengkapan_xlsx.template));
    if (v.harapan.periode) assert.deepEqual(hasil.kelengkapan.periode, v.harapan.periode, v.judul);
    if (v.harapan.kelas_dari_berkas) {
      assert.deepEqual(hasil.kelengkapan.kelas, bacaKelengkapanFixture(v.harapan.kelas_dari_berkas).kelas, v.judul);
    }
    if (v.harapan.galat) assert.deepEqual(hasil.galat, v.harapan.galat, v.judul);
    for (const p of v.harapan.galat_wajib_ada ?? []) assert.ok(adaIsu(hasil.galat, p), `${v.judul}: ${p}`);
  }
});

test("kelengkapan_xlsx: dua wali kelas lewat satu sel atau kolom kedua, lebih dari dua ditolak", () => {
  const template = bacaJson(vektor.kelengkapan_xlsx.template);
  const kol = template.sumber.kelengkapan.kolom;
  const dasar = vektor.kelengkapan_xlsx.vektor.find((v) => v.harapan.kelas_dari_berkas).baris_sheet;
  const satuSel = dasar.map((b, i) => (i === 0 ? { ...b, [kol.wali_kelas]: "WALI PERTAMA, S.Pd\nwali kedua, S.Pd." } : b));
  const h1 = bacaKelengkapan(satuSel, template);
  assert.equal(h1.kelengkapan.kelas[0].wali_kelas, "Wali Pertama, S.Pd; Wali Kedua, S.Pd.");
  const t2 = { ...template, sumber: { ...template.sumber, kelengkapan: { ...template.sumber.kelengkapan, kolom: { ...kol, wali_kelas_2: "Wali Kelas 2" } } } };
  const duaKolom = dasar.map((b, i) => (i === 0 ? { ...b, "Wali Kelas 2": "Wali Kedua, S.Pd" } : b));
  assert.equal(bacaKelengkapan(duaKolom, t2).kelengkapan.kelas[0].wali_kelas.split("; ").length, 2);
  const tiga = dasar.map((b, i) => (i === 0 ? { ...b, [kol.wali_kelas]: "A; B; C" } : b));
  assert.ok(adaIsu(bacaKelengkapan(tiga, template).galat, "kelengkapan_wali_kelas_lebih_dari_dua"));
});

for (const nama of ["telkom-sintetis", "variasi-a", "variasi-b"]) {
  test(`teks tindak lanjut dan penghalang terbit: ${nama} (kasus 33, A4, A5)`, () => {
    const h = bacaJson(`${nama}.hasil.json`);
    const template = bacaJson(h.masukan.template);
    const mentah = bacaJson(h.masukan.tindak_lanjut);
    // Sheet xlsx fixture tidak membawa status; fixture ini sengaja diperlakukan sebagai master disetujui.
    const baris = template.sumber.tindak_lanjut?.jalur === "xlsx" ? tandaiMasterDisetujui(bacaMasterTindakLanjut(mentah, template).baris) : mentah;
    const peta = petaMasterTindakLanjut(baris);
    for (const t of h.tampil.teks_tindak_lanjut) {
      if (t.status === "disetujui") assert.deepEqual(peta[t.kunci], t.tahap, t.kunci);
      else assert.equal(peta[t.kunci], undefined, `${t.kunci} belum disetujui tidak pernah tampil`);
    }
    const dataset = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);
    const belum = kunciBelumDisetujui(dataset.periode.kunci_tindak_lanjut_terpakai, peta);
    assert.deepEqual(belum, h.terbit.kunci_belum_disetujui);
    assert.equal(belum.length === 0, h.terbit.boleh_terbit);
  });
}

test("peta master: versi disetujui terakhir menang (A5)", () => {
  const peta = petaMasterTindakLanjut([
    { indikator: "A1", kategori: "x", status: "disetujui", tahap: ["lama"] },
    { indikator: "A1", kategori: "x", status: "menunggu_persetujuan", tahap: ["draf"] },
    { indikator: "A1", kategori: "x", status: "disetujui", tahap: ["baru"] },
  ]);
  assert.deepEqual(peta, { "A1|x": ["baru"] });
});

test("peta master tertutup bila ragu: baris tanpa status tidak pernah lolos (aturan 6)", () => {
  const telkom = bacaJson("template-telkom.json");
  const { baris } = bacaMasterTindakLanjut(bacaJson("telkom-sintetis.tindak-lanjut.json"), telkom);
  assert.ok(baris.length > 0);
  assert.ok(baris.every((b) => !("status" in b)), "hasil baca sheet tidak membawa status");
  assert.deepEqual(petaMasterTindakLanjut(baris), {});
  assert.deepEqual(petaMasterTindakLanjut([
    { indikator: "A1", kategori: "x", tahap: ["tanpa status"] },
    { indikator: "A2", kategori: "x", status: "", tahap: ["status kosong"] },
    { indikator: "A3", kategori: "x", status: "Disetujui", tahap: ["huruf besar"] },
    { indikator: "A4", kategori: "x", status: "ditolak", tahap: ["ditolak"] },
    null,
  ]), {});
  const ditandai = tandaiMasterDisetujui([...baris.slice(0, 2), { indikator: "Z", kategori: "x", status: "menunggu_persetujuan", tahap: ["draf"] }]);
  assert.deepEqual(Object.keys(petaMasterTindakLanjut(ditandai)).sort(), baris.slice(0, 2).map((b) => `${b.indikator}|${b.kategori}`).sort());
  assert.equal(ditandai[2].status, "menunggu_persetujuan", "status yang sudah ada tidak ditimpa");
  assert.ok(baris.every((b) => !("status" in b)), "masukan tidak diubah");
});

test("master tindak lanjut: saringan Kelas melewati baris template lain tanpa galat", () => {
  const baris = bacaJson("telkom-sintetis.tindak-lanjut.json");
  const lain = baris.slice(0, 5).map((b) => ({ ...b, Kelas: "KB", Indikator: "Indikator sekolah lain yang tidak ada di instrumen." }));
  const t = structuredClone(telkom);
  t.sumber.tindak_lanjut.saring = { kolom: "Kelas", nilai: String(baris[0].Kelas) };
  const hasil = bacaMasterTindakLanjut([...lain, ...baris], t);
  assert.deepEqual(hasil.galat, []);
  assert.equal(hasil.baris.length, 64);
  // Tanpa saringan, baris lain itu bergalat.
  assert.equal(bacaMasterTindakLanjut([...lain, ...baris], telkom).galat.length, 5);
  // Huruf besar kecil dan spasi tepi pada nilai saringan diabaikan.
  t.sumber.tindak_lanjut.saring = { kolom: "Kelas", nilai: [` ${String(baris[0].Kelas).toLowerCase()} `] };
  assert.equal(bacaMasterTindakLanjut([...lain, ...baris], t).baris.length, 64);
});
