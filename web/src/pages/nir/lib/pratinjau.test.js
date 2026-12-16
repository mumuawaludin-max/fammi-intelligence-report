import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { bentukRaporPublik, dataPublik } from "./pratinjau.js";
import { bangunDataset } from "./dataset.js";
import { bacaMasterTindakLanjut, tandaiMasterDisetujui } from "./sumber.js";
import { KUNCI_DATA_PUBLIK, KUNCI_INDIKATOR_PUBLIK, KUNCI_KARAKTER_PUBLIK } from "./kontrak.js";
import { bacaJson, bacaKelengkapanFixture, sumberDariMasukan } from "./__uji__/bantu.js";

const h = bacaJson("telkom-sintetis.hasil.json");
const template = bacaJson(h.masukan.template);
const dataset = bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi);
const master = tandaiMasterDisetujui(bacaMasterTindakLanjut(bacaJson(h.masukan.tindak_lanjut), template).baris);
const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";

test("dataPublik: hanya kunci allowlist, tanpa badge, no, dan pecahan mentah", () => {
  for (const s of dataset.siswa) {
    const d = dataPublik(s);
    assert.deepEqual(Object.keys(d), KUNCI_DATA_PUBLIK);
    for (const k of d.karakter) assert.deepEqual(Object.keys(k), KUNCI_KARAKTER_PUBLIK);
    for (const i of d.indikator) assert.deepEqual(Object.keys(i), KUNCI_INDIKATOR_PUBLIK);
    for (const k of ["no", "badge", "badge_terbaik", "perlu_perhatian_pdf", "nilai_akhir", "kunci_sumber", "murid_id"]) assert.equal(k in d, false, k);
  }
});

test("bentukRaporPublik meniru nir_rapor_publik", () => {
  const s = dataset.siswa.find((x) => x.tindak_lanjut.length > 0);
  const r = bentukRaporPublik(dataset, s.kunci_sumber, master, { token: TOKEN, kelengkapan: bacaKelengkapanFixture(h.masukan.kelengkapan) });
  assert.equal(r.ok, true);
  assert.equal(r.versi, 1);
  assert.equal(r.murid.nama, s.nama);
  assert.equal(r.periode.length, 1);
  const p = r.periode[0];
  assert.equal(p.label, "November 2026");
  assert.equal(p.kelas.wali_kelas, dataset.kelas.find((k) => k.kelas_kunci === s.kelas_kunci).wali_kelas);
  assert.equal(p.sekolah.nama, "SMA Telkom Bandung");
  assert.equal("pesan_wa_bawaan" in p.template, false);
  assert.equal("sumber" in p.template, false);
  assert.deepEqual(Object.keys(p.tindak_lanjut).sort(), s.tindak_lanjut.map((t) => `${t.indikator}|${t.kategori}`).sort());
  for (const tahap of Object.values(p.tindak_lanjut)) assert.equal(tahap.length, template.tindak_lanjut.jumlah_tahap);
  const teks = JSON.stringify(r);
  for (const k of ["\"badge\"", "kunci_sumber", "murid_id", "\"no\""]) assert.ok(!teks.includes(k), k);
});

test("bentukRaporPublik: token salah bentuk dan siswa tidak ada memberi jawaban yang sama", () => {
  const s = dataset.siswa[0];
  assert.deepEqual(bentukRaporPublik(dataset, s.kunci_sumber, master, { token: "pendek" }), { ok: false, kode: "tidak_berlaku" });
  assert.deepEqual(bentukRaporPublik(dataset, "X|1|TIDAK ADA", master, { token: TOKEN }), { ok: false, kode: "tidak_berlaku" });
});

test("bentukRaporPublik: periode lain ditambahkan setelah periode ini", () => {
  const s = dataset.siswa[0];
  const lama = { id: "p-lama", label: "Oktober 2026" };
  const r = bentukRaporPublik(dataset, s.kunci_sumber, {}, { token: TOKEN, periodeLain: [lama] });
  assert.deepEqual(r.periode.map((p) => p.id), ["pratinjau", "p-lama"]);
  assert.deepEqual(r.periode[0].tindak_lanjut, {});
});

test("pratinjau.js tidak mengimpor fixture (dipakai CMS produksi)", () => {
  const isi = fs.readFileSync(path.join(import.meta.dirname, "pratinjau.js"), "utf8");
  assert.ok(!/__fixtures__|__uji__/.test(isi));
});
