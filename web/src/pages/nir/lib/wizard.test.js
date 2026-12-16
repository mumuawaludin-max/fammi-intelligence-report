import test from "node:test";
import assert from "node:assert/strict";
import { datasetEkstrem, instrumenDariSetup, TOKEN_EKSTREM, usulkanPemetaan } from "./wizard.js";
import { adaIsu } from "./isu.js";
import { BATAS, POLA_TOKEN } from "./kontrak.js";
import { daftarIndikator, peranKolom } from "./template.js";
import { bacaJson } from "./__uji__/bantu.js";

const salin = (o) => JSON.parse(JSON.stringify(o));
const telkom = bacaJson("template-telkom.json");

const TABEL_SETUP = {
  karakter: { id: "grid-k", kolom: { nama: "c-nama", kode: "c-kode" } },
  rubrik: { id: "grid-r", kolom: { kode: "c-ki", teks: "c-teks", kode_karakter: "c-kk" } },
};

function setupDari(template) {
  return {
    karakter: template.instrumen.karakter.map((k) => ({ "c-nama": k.nama_sumber ?? k.nama, "c-kode": k.kode })),
    rubrik: template.instrumen.karakter.flatMap((k) => k.indikator.map((i) => ({ "c-ki": i.kode, "c-teks": i.teks, "c-kk": k.kode }))),
  };
}

test("instrumenDariSetup: urutan baris dipertahankan, nama dari sumber", () => {
  const { instrumen, galat } = instrumenDariSetup(setupDari(telkom), TABEL_SETUP);
  assert.deepEqual(galat, []);
  assert.deepEqual(instrumen.karakter.map((k) => k.kode), telkom.instrumen.karakter.map((k) => k.kode));
  assert.deepEqual(daftarIndikator({ instrumen }).map((i) => i.kode), daftarIndikator(telkom).map((i) => i.kode));
  assert.equal(instrumen.karakter[0].nama_sumber, instrumen.karakter[0].nama);
});

test("instrumenDariSetup: rubrik boleh merujuk nama karakter (kolom relasi)", () => {
  const setup = setupDari(telkom);
  setup.rubrik = setup.rubrik.map((r) => ({ ...r, "c-kk": telkom.instrumen.karakter.find((k) => k.kode === r["c-kk"]).nama_sumber }));
  assert.deepEqual(instrumenDariSetup(setup, TABEL_SETUP).galat, []);
});

test("instrumenDariSetup: kode ganda, indikator yatim, karakter tanpa indikator, batas", () => {
  const setup = setupDari(telkom);
  setup.rubrik.push({ "c-ki": "K1P1", "c-teks": "Ganda.", "c-kk": "K1" });
  setup.rubrik.push({ "c-ki": "Z1", "c-teks": "Yatim.", "c-kk": "K99" });
  setup.karakter.push({ "c-nama": "Tanpa Indikator", "c-kode": "K5" });
  setup.rubrik.push({ "c-ki": "", "c-teks": "Tanpa kode.", "c-kk": "K1" });
  setup.rubrik.push({});
  const { galat } = instrumenDariSetup(setup, TABEL_SETUP);
  assert.ok(adaIsu(galat, "kode_ganda:K1P1"));
  assert.ok(adaIsu(galat, "indikator_tanpa_karakter:Z1"));
  assert.ok(adaIsu(galat, "karakter_tanpa_indikator:K5"));
  assert.ok(adaIsu(galat, "kode_kosong"));

  const banyak = setupDari(telkom);
  for (let i = 8; i <= BATAS.indikator_per_karakter.maks; i++) banyak.rubrik.push({ "c-ki": `K4P${i}`, "c-teks": "Contoh.", "c-kk": "K4" });
  assert.deepEqual(instrumenDariSetup(banyak, TABEL_SETUP).galat, [], "tepat di batas lolos");
  banyak.rubrik.push({ "c-ki": "K4PX", "c-teks": "Contoh.", "c-kk": "K4" });
  assert.ok(adaIsu(instrumenDariSetup(banyak, TABEL_SETUP).galat, "batas_indikator_per_karakter"));
});

/** Struktur dokumen sintetis dari template: urutan kolom diacak dan ada kolom pengecoh. */
function strukturDari(template, ubahJudul = (j) => j, ubahId = (id) => id) {
  const kolom = peranKolom(template).map(({ spek }) => ({ id: ubahId(spek.id), nama: ubahJudul(spek.judul) })).reverse();
  kolom.push({ id: "c-catatan", nama: "Catatan AI" }, { id: "c-pengecoh", nama: "PERSENK1P1 LAMA (2)" });
  return { tabel: [
    { id: "grid-lain", nama: "Setup", jenis: "tabel", kolom: [{ id: "c-x", nama: "Data" }] },
    { id: "grid-siswa", nama: "Approval Individu", jenis: "tabel", kolom },
  ] };
}

test("usulkanPemetaan: id template lama didahulukan", () => {
  const baru = salin(telkom);
  baru.sumber.tabel_siswa = null;
  for (const { spek } of peranKolom(baru)) spek.judul = `${spek.judul} (judul baru)`;
  const lama = salin(telkom);
  lama.sumber.tabel_siswa = { id: "grid-siswa" };
  const hasil = usulkanPemetaan(strukturDari(telkom), baru, { template_lama: lama });
  assert.equal(hasil.tabel_siswa.id, "grid-siswa");
  assert.deepEqual(hasil.belum, []);
  assert.equal(hasil.kolom.nama.id, telkom.sumber.kolom.nama.id);
  assert.equal(hasil.kolom.indikator.K4P7.dasar, "id_lama");
});

test("usulkanPemetaan: judul persis tanpa id, tabel siswa dipilih dari kecocokan judul", () => {
  const t = salin(telkom);
  t.sumber.tabel_siswa = null;
  const hasil = usulkanPemetaan(strukturDari(telkom, (j) => j, (id) => `${id}-baru`), t);
  assert.equal(hasil.tabel_siswa.id, "grid-siswa");
  assert.deepEqual(hasil.belum, []);
  assert.equal(hasil.kolom.indikator.K1P1.judul, "PERSENK1P1");
  assert.equal(hasil.kolom.indikator.K1P1.dasar, "judul_persis");
  const id = [hasil.kolom.nama, hasil.kolom.kelas, hasil.kolom.nilai_akhir, ...Object.values(hasil.kolom.karakter), ...Object.values(hasil.kolom.indikator)].map((u) => u.id);
  assert.equal(new Set(id).size, id.length, "satu kolom tidak dipakai dua kali");
});

test("usulkanPemetaan: judul mirip tidak pernah menukar nomor indikator", () => {
  const t = salin(telkom);
  t.sumber.tabel_siswa = null;
  const hasil = usulkanPemetaan(strukturDari(telkom, (j) => j.replace("PERSEN", "PERSEN "), (id) => `${id}-baru`), t);
  assert.equal(hasil.kolom.indikator.K1P2.judul, "PERSEN K1P2");
  assert.equal(hasil.kolom.indikator.K1P2.dasar, "judul_persis", "spasi diabaikan normalisasi");
  const mirip = usulkanPemetaan(strukturDari(telkom, (j) => (j === "GRAND PERSEN" ? "GRAND PRESEN" : j), (id) => `${id}-baru`), t);
  assert.equal(mirip.kolom.nilai_akhir.dasar, "judul_mirip");
  for (const [kode, u] of Object.entries(mirip.kolom.indikator)) assert.ok(u.judul.endsWith(kode), `${kode} -> ${u.judul}`);
});

test("usulkanPemetaan: template baru tanpa judul acuan memakai judul bawaan dan kode", () => {
  const struktur = strukturDari(telkom);
  const t = salin(telkom);
  t.sumber.tabel_siswa = null;
  t.sumber.kolom = {}; // template baru dari wizard: belum ada id maupun judul kolom
  const hasil = usulkanPemetaan(struktur, t);
  assert.equal(hasil.tabel_siswa.id, "grid-siswa");
  assert.deepEqual(hasil.belum, []);
  assert.equal(hasil.kolom.indikator.K1P1.dasar, "judul_bawaan");
  assert.equal(hasil.kolom.indikator.K1P1.judul, "PERSENK1P1", "kolom pengecoh berangka lain tidak dipilih");
  for (const [kode, u] of Object.entries(hasil.kolom.indikator)) assert.ok(u.judul.endsWith(kode), `${kode} -> ${u.judul}`);
  for (const [kode, u] of Object.entries(hasil.kolom.karakter)) assert.ok(u.judul.includes(kode), `${kode} -> ${u.judul}`);
  const id = [hasil.kolom.nama, hasil.kolom.kelas, hasil.kolom.nilai_akhir, ...Object.values(hasil.kolom.karakter), ...Object.values(hasil.kolom.indikator)].map((u) => u.id);
  assert.equal(new Set(id).size, id.length, "satu kolom tidak dipakai dua kali");
});

test("usulkanPemetaan: kolom tanpa padanan masuk belum", () => {
  const t = salin(telkom);
  t.sumber.tabel_siswa = null;
  const struktur = strukturDari(telkom, (j) => j, (id) => `${id}-baru`);
  struktur.tabel[1].kolom = struktur.tabel[1].kolom.filter((k) => k.nama !== "PERSENK4P7");
  const hasil = usulkanPemetaan(struktur, t);
  assert.deepEqual(hasil.belum, ["indikator.K4P7"]);
  assert.equal(hasil.kolom.indikator.K4P7, null);
  assert.deepEqual(usulkanPemetaan({ tabel: [] }, t).tabel_siswa, null);
});

for (const nama of ["template-telkom.json", "template-variasi-a.json", "template-variasi-b.json"]) {
  test(`datasetEkstrem ${nama}: teks terpanjang di semua slot`, () => {
    const template = bacaJson(nama);
    const e = datasetEkstrem(template);
    const { dataset } = e;
    assert.deepEqual(dataset.validasi.galat, []);
    assert.equal(dataset.siswa.length, 1);
    assert.equal(dataset.kelas.length, 1);
    const s = dataset.siswa[0];
    assert.equal(s.nama.length, BATAS.panjang_nama_siswa);
    assert.equal(dataset.kelas[0].kelas_label.length, BATAS.panjang_label_kelas);
    assert.equal(dataset.kelas[0].wali_kelas.length, BATAS.panjang_nama_orang_ekstrem);
    assert.equal(dataset.periode.sekolah_nama.length, BATAS.panjang_nama_sekolah);
    assert.equal(e.kelengkapan.periode.tempat.length, BATAS.panjang_tempat);
    assert.equal(e.kelengkapan.periode.tanggal.length, BATAS.panjang_tanggal);
    assert.equal(s.top_karakter.length, Math.min(template.aturan.top_n, template.instrumen.karakter.length));
    assert.equal(s.perlu_perhatian_pdf.length, template.aturan.maks_perlu_perhatian_pdf);
    const terpanjang = Math.max(...daftarIndikator(template).map((i) => i.teks.length));
    const bb = daftarIndikator(template).find((i) => i.kode === s.berita_baik);
    assert.equal(bb.teks.length, terpanjang, "Berita Baik memakai indikator terpanjang");
    assert.equal(s.pdf_ditahan, false);
    const kunciTl = Object.keys(e.tindakLanjut);
    assert.equal(kunciTl.length, s.tindak_lanjut.length);
    for (const tahap of Object.values(e.tindakLanjut)) {
      assert.equal(tahap.length, template.tindak_lanjut.jumlah_tahap);
      for (const t of tahap) assert.equal(t.length, BATAS.panjang_tahap);
    }
    assert.ok(POLA_TOKEN.test(e.token));
    assert.equal(e.tautan, `https://fammi.id/r/${TOKEN_EKSTREM}`);
    assert.deepEqual(dataset.periode.template, template);
    assert.deepEqual(datasetEkstrem(template).dataset, dataset, "deterministik");
  });
}

test("datasetEkstrem memakai pembentuk tautan resmi bila diberikan", () => {
  const e = datasetEkstrem(telkom, { tautanRapor: (t) => `https://contoh.test/r/${t}` });
  assert.equal(e.tautan, `https://contoh.test/r/${TOKEN_EKSTREM}`);
});
