import test from "node:test";
import assert from "node:assert/strict";
import { siapkanTulis, walasKunci } from "./tulis.js";
import { bangunDataset } from "./dataset.js";
import { cocokkanIdentitas, terapkanKeputusan } from "./identitas.js";
import { bacaJson, bacaKelengkapanFixture, sumberDariMasukan } from "./__uji__/bantu.js";

const h = bacaJson("telkom-sintetis.hasil.json");
const template = bacaJson(h.masukan.template);
const dataset = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);

function hasilKeputusan() {
  let n = 0;
  const cocok = cocokkanIdentitas(dataset.siswa, { ada_periode_terbit: false, murid: [], alias: [] });
  return terapkanKeputusan(cocok, [], () => `m-${++n}`);
}

test("siapkanTulis: lima jenis baris tanpa periode_id, school_id, muat_id", () => {
  let n = 0;
  const tulis = siapkanTulis(dataset, hasilKeputusan(), { kelengkapan: bacaKelengkapanFixture(h.masukan.kelengkapan), buatId: () => `k-${++n}` });
  assert.deepEqual(Object.keys(tulis).sort(), ["alias", "kelas", "murid_baru", "murid_ubah_nama", "periode_admin", "siswa_periode"]);
  const teks = JSON.stringify(tulis);
  for (const k of ["periode_id", "school_id", "muat_id"]) assert.ok(!teks.includes(`"${k}"`), k);

  assert.equal(tulis.kelas.length, dataset.kelas.length);
  assert.equal(tulis.murid_baru.length, dataset.siswa.length);
  assert.equal(tulis.siswa_periode.length, dataset.siswa.length);
  const idKelas = new Set(tulis.kelas.map((k) => k.id));
  for (const sp of tulis.siswa_periode) {
    assert.ok(idKelas.has(sp.kelas_id));
    assert.ok(sp.murid_id.startsWith("m-"));
    for (const k of ["murid_id", "kunci_sumber", "pdf_ditahan", "alasan_tahan"]) assert.equal(k in sp.data, false, k);
    assert.equal(typeof sp.pdf_ditahan, "boolean");
  }
  const x1 = tulis.kelas.find((k) => k.kelas_kunci === "X|1");
  assert.equal(x1.label, "Kelas X - 1");
  assert.equal(x1.wali_kelas_nama, "Ratna Fiktif, S.Pd.");
  assert.equal(x1.walas_kunci, "RATNA FIKTIF");
  assert.equal(x1.ringkasan.rata_rata_persen, 64.88);

  const pa = tulis.periode_admin[0];
  assert.deepEqual(pa.template, template);
  assert.equal(pa.ringkasan.jumlah_siswa, dataset.siswa.length);
  assert.equal("template" in pa.ringkasan, false);
  assert.equal(pa.identitas_keputusan.length, dataset.siswa.length);
});

test("siapkanTulis: id kelas lama dipakai ulang", () => {
  const tulis = siapkanTulis(dataset, hasilKeputusan(), { kelas_lama: { "X|1": "kelas-lama" } });
  assert.equal(tulis.kelas.find((k) => k.kelas_kunci === "X|1").id, "kelas-lama");
});

test("siapkanTulis: menolak bila antrian identitas belum kosong atau siswa tanpa murid", () => {
  assert.throws(() => siapkanTulis(dataset, { sisa_antrian: 1, peta: {} }), /antrian_identitas_belum_kosong/);
  assert.throws(() => siapkanTulis(dataset, { sisa_antrian: 0, peta: {} }), /siswa_tanpa_murid/);
});

test("walas_kunci membuang gelar dan menyamakan huruf", () => {
  assert.equal(walasKunci("Hj. Sri  Contoh, M.Pd."), "HJ. SRI CONTOH");
  assert.equal(walasKunci("budi rekaan, s.pd."), "BUDI REKAAN");
});

test("siapkanTulis: menolak dataset yang masih bergalat validasi", () => {
  const bergalat = { ...dataset, validasi: { galat: [{ kode: "nama_ganda", pesan: "uji" }], peringatan: [] } };
  assert.throws(() => siapkanTulis(bergalat, hasilKeputusan()), /nir:dataset_bergalat/);
});
