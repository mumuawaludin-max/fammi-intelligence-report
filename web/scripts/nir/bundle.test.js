// Uji angka bundle asli SMA Telkom Bandung (docs/nir/angka-kunci.md). Membaca web/nir-data-lokal/
// (gitignored) dan dilewati bila folder itu tidak ada. Pesan gagal tidak pernah memuat nama siswa,
// wali kelas, atau kepala sekolah: siswa disebut lewat label S1..S5 atau kelas dan nomor urut.

import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as XLSX from "xlsx";
import { adaBundle, DIR_BUNDLE, muatBundle } from "./bundle.js";
import { bangunDataset } from "../../src/pages/nir/lib/dataset.js";
import { sumberDokumenCsv } from "../../src/pages/nir/lib/csv.js";
import { adaIsu } from "../../src/pages/nir/lib/isu.js";
import { kunciBelumDisetujui, petaMasterTindakLanjut, tandaiMasterDisetujui } from "../../src/pages/nir/lib/sumber.js";
import { templateTampil } from "../../src/pages/nir/lib/template.js";
import { kalimatBeritaBaik, namaBerkasDariPola, namaEntriUnik } from "../../src/pages/nir/lib/tampil.js";
import { selisih } from "../../src/pages/nir/lib/__uji__/bantu.js";

XLSX.set_fs(fs);

const BERKAS = {
  laporan: path.join(DIR_BUNDLE, "3_data_siap_pakai", "laporan_karakter.json"),
  rekap: path.join(DIR_BUNDLE, "3_data_siap_pakai", "Rekap Rapor Karakter.xlsx"),
  siswaUji: path.join(DIR_BUNDLE, "uji", "angka-kunci-siswa.json"),
  arsip: (j) => path.join(DIR_BUNDLE, "6_arsip_superhuman", "data_mentah", j, "approval_individu_clean.json"),
};
const ada = adaBundle() && [BERKAS.laporan, BERKAS.rekap, BERKAS.siswaUji].every((b) => fs.existsSync(b));
const LEWATI = !ada && "bundle web/nir-data-lokal/ tidak ada; uji angka asli dilewati";
const JENJANG = ["X", "XI", "XII"];

/** Kunci yang nilainya nama orang: pesan selisih hanya menyebut jalurnya. */
const KUNCI_NAMA = /\.(nama|nama_asli|nama_sumber|wali_kelas|kepala_sekolah|kunci_sumber)(\.|\[|$)/;
function samarkan(pesan) {
  const jalur = pesan.split(": ")[0];
  return KUNCI_NAMA.test(jalur) ? `${jalur}: berbeda` : pesan;
}

let cache = null;
function siapkan() {
  if (cache) return cache;
  const { template, sumber, master, galatKelengkapan } = muatBundle();
  const dataset = bangunDataset(sumber, template, { sekolah_nama: "SMA Telkom Bandung" });
  // Sheet master bundle belum pernah melewati gerbang persetujuan; uji cakupan memperlakukannya
  // sebagai disetujui secara eksplisit.
  const peta = petaMasterTindakLanjut(tandaiMasterDisetujui(master.baris));
  const tt = templateTampil(template);
  const kelasPerKunci = new Map(dataset.kelas.map((k) => [k.kelas_kunci, k]));
  cache = { template, sumber, master, galatKelengkapan, dataset, peta, tt, kelasPerKunci };
  return cache;
}

const hitung = (daftar, syarat) => daftar.filter(syarat).length;
// Angka kunci paket hanya mengenal tindak lanjut penguatan (kategori perlu perhatian). Sejak
// 2026-12-17 template memakai tindak_lanjut.untuk = "semua": indikator lain yang sudah dinilai
// mendapat praktik baik. Uji angka paket membaca bagian penguatannya saja.
const kategoriPP = (template) => new Set(template.skala.tingkat.filter((t) => t.perlu_perhatian).map((t) => t.kode));
const penguatan = (siswa, template) => siswa.tindak_lanjut.filter((t) => kategoriPP(template).has(t.kategori));
const perJenjang = (siswa, syarat) => JENJANG.map((j) => hitung(siswa, (s) => s.jenjang === j && syarat(s)));

test("A: total sekolah", { skip: LEWATI }, () => {
  const { dataset, galatKelengkapan, template } = siapkan();
  const s = dataset.siswa;
  assert.equal(s.length, 1099, "A1");
  assert.equal(dataset.kelas.length, 31, "A2");
  assert.deepEqual(perJenjang(s, () => true), [386, 360, 353], "A3");
  assert.deepEqual(JENJANG.map((j) => hitung(dataset.kelas, (k) => k.jenjang === j)), [11, 10, 10], "A4");
  assert.equal(hitung(s, (x) => x.badge_terbaik), 516, "A5");
  assert.deepEqual(perJenjang(s, (x) => x.badge_terbaik), [163, 271, 82], "A5 per jenjang");
  assert.equal(hitung(s, (x) => x.badge_perlu_perhatian), 109, "A6");
  assert.deepEqual(perJenjang(s, (x) => x.badge_perlu_perhatian), [45, 35, 29], "A6 per jenjang");
  assert.equal(hitung(s, (x) => x.penilaian_belum_lengkap), 7, "A7");
  assert.deepEqual(perJenjang(s, (x) => x.penilaian_belum_lengkap), [6, 1, 0], "A7 per jenjang");
  const ditahan = s.filter((x) => x.pdf_ditahan);
  assert.equal(ditahan.length, 1, "A8");
  assert.equal(ditahan[0].alasan_tahan, "proporsi_dinilai", "A8 alasan");
  assert.equal(dataset.validasi.peringatan.filter((p) => p.kode === "tahan_pdf_otomatis").length, 1, "A8 peringatan");
  assert.equal(dataset.periode.jumlah_pdf, 1098, "A9");
  assert.deepEqual(dataset.validasi.galat, [], "A10");
  assert.equal(adaIsu(dataset.validasi.galat, "kelas_tanpa_kelengkapan"), false, "A11");
  assert.equal(adaIsu(dataset.validasi.peringatan, "kelas_tanpa_siswa"), false, "A11 kelas kosong");

  const harapanUrutan = [];
  for (const j of JENJANG) {
    if (j === "X") for (let n = 1; n <= 11; n++) harapanUrutan.push(`X|${n}`);
    else for (const [p, n] of [["MIGEO", 3], ["MISOS", 4], ["SOSHUM", 3]]) for (let i = 1; i <= n; i++) harapanUrutan.push(`${j}|${p}|${i}`);
  }
  assert.deepEqual(dataset.kelas.map((k) => k.kelas_kunci), harapanUrutan, "A12");
  assert.deepEqual(dataset.kelas.map((k) => k.urutan), harapanUrutan.map((_, i) => i + 1), "A12 nomor urut");

  assert.equal(hitung(s, (x) => x.nilai_tercapai === true), 990, "A13 true");
  assert.equal(hitung(s, (x) => x.nilai_tercapai === false), 109, "A13 false");
  assert.ok(s.every((x) => (x.nilai_tercapai === false) === x.badge_perlu_perhatian), "A13 false tepat pada Perlu Perhatian");

  const kombinasi = {};
  for (const x of s) kombinasi[x.badge.join("+")] = (kombinasi[x.badge.join("+")] ?? 0) + 1;
  assert.deepEqual(kombinasi, { terbaik: 516, perlu_perhatian: 108, "perlu_perhatian+belum_lengkap": 1, belum_lengkap: 6, "": 468 }, "A14");

  const kodeInstrumen = template.instrumen.karakter.map((k) => k.kode);
  assert.ok(s.every((x) => x.urutan_karakter.length === 4), "A15 empat kode");
  assert.ok(s.every((x) => x.top_karakter.every((k, i) => x.urutan_karakter[i] === k)), "A15 awalan sama dengan top");
  assert.equal(hitung(s, (x) => x.urutan_karakter.join() !== kodeInstrumen.join()), 602, "A15 beda dari urutan instrumen");

  assert.equal(hitung(s, (x) => x.nilai_akhir_persen == null), 0, "A16");
  assert.equal(adaIsu(dataset.validasi.peringatan, "siswa_tanpa_nilai"), false, "A16 peringatan");

  assert.deepEqual(galatKelengkapan, [], "A17 galat kelengkapan");
  assert.equal(dataset.periode.label, "", "A17 label kosong");
  assert.equal(dataset.periode.tempat, "Bandung", "A17 tempat");
  assert.ok(dataset.periode.tanggal && dataset.periode.kepala_sekolah, "A17 isian periode");
});

test("B: tindak lanjut", { skip: LEWATI }, () => {
  const { dataset, master, peta, template } = siapkan();
  const s = dataset.siswa;
  const semua = s.flatMap((x) => penguatan(x, template).map((t) => ({ ...t, jenjang: x.jenjang })));
  assert.equal(semua.length, 680, "B1");
  const pp = kategoriPP(template);
  assert.equal(
    Object.entries(dataset.periode.tindak_lanjut_per_kategori).filter(([k]) => pp.has(k)).reduce((n, [, v]) => n + v, 0),
    680,
    "B1 periode",
  );
  // Praktik baik: setiap indikator lain yang sudah dinilai punya tindak lanjut berkategori sama.
  for (const x of s) {
    const dinilai = x.indikator.filter((i) => !i.belum_dinilai && i.nilai != null);
    assert.deepEqual(new Set(x.tindak_lanjut.map((t) => t.indikator)), new Set(dinilai.map((i) => i.kode)), `B1a ${x.kunci_sumber}`);
    assert.deepEqual(x.tindak_lanjut.slice(0, x.perlu_perhatian.length).map((t) => t.indikator), x.perlu_perhatian, `B1a urutan ${x.kunci_sumber}`);
  }
  assert.equal(dataset.periode.jumlah_tindak_lanjut, s.reduce((n, x) => n + x.tindak_lanjut.length, 0), "B1 periode semua");
  assert.deepEqual({ kadang: hitung(semua, (t) => t.kategori === "kadang"), belum: hitung(semua, (t) => t.kategori === "belum") }, { kadang: 633, belum: 47 }, "B2");
  assert.equal(hitung(s, (x) => penguatan(x, template).length > 0), 255, "B3");
  assert.deepEqual(perJenjang(s, (x) => penguatan(x, template).length > 0), [108, 46, 101], "B3 per jenjang");
  assert.deepEqual(JENJANG.map((j) => hitung(semua, (t) => t.jenjang === j)), [288, 221, 171], "B4");
  assert.ok(s.every((x) => x.tindak_lanjut.every((t) => peta[`${t.indikator}|${t.kategori}`]?.length === template.tindak_lanjut.jumlah_tahap)), "B5");
  assert.equal(dataset.periode.kunci_tindak_lanjut_terpakai.filter((k) => pp.has(k.split("|")[1])).length, 23, "B6");
  assert.deepEqual(kunciBelumDisetujui(dataset.periode.kunci_tindak_lanjut_terpakai, peta), [], "B6a");
  const sebagian = { ...peta };
  delete sebagian[dataset.periode.kunci_tindak_lanjut_terpakai[0]];
  assert.deepEqual(kunciBelumDisetujui(dataset.periode.kunci_tindak_lanjut_terpakai, sebagian), [dataset.periode.kunci_tindak_lanjut_terpakai[0]], "B6a diblokir");
  assert.equal(master.baris.length, 64, "B7");
  assert.deepEqual(master.galat, [], "B7 galat");
  assert.deepEqual(petaMasterTindakLanjut(master.baris), {}, "B7 sheet tanpa status tidak pernah dianggap disetujui");
  assert.ok(master.baris.every((b) => b.tahap.every((t) => !/^Tahap\s*\d+\s*:/i.test(t) && t === t.trim())), "B8");
  assert.ok(semua.every((t) => Object.keys(t).sort().join() === "indikator,jenjang,kategori"), "B9");
});

test("C: empat kelas", { skip: LEWATI }, () => {
  const { dataset, kelasPerKunci, template } = siapkan();
  const harapan = {
    "X|1": { total: 36, rata: 83.62, terbaik: 1, max: 99, pp: 12, bl: 0 },
    "X|9": { total: 36, rata: 95.6, terbaik: 30, max: 100, pp: 1, bl: 6, ditahan: 1, pdf: 35 },
    "XI|SOSHUM|2": { total: 36, rata: 72.41, terbaik: 1, max: 99, pp: 31, bl: 0 },
    "XII|MISOS|3": { total: 36, rata: 76.93, terbaik: 13, max: 80, pp: 23, bl: 0 },
  };
  for (const [kunci, h] of Object.entries(harapan)) {
    const k = kelasPerKunci.get(kunci);
    assert.equal(k.total_siswa, h.total, `${kunci} siswa`);
    assert.equal(k.rata_rata_persen, h.rata, `${kunci} rata-rata`);
    assert.equal(Math.ceil(k.total_siswa / template.aturan.per_halaman_dashboard), 2, `${kunci} halaman`);
    assert.equal(k.jumlah_terbaik, h.terbaik, `${kunci} terbaik`);
    assert.equal(k.persen_tertinggi, h.max, `${kunci} persen tertinggi`);
    assert.equal(k.jumlah_perlu_perhatian, h.pp, `${kunci} perlu perhatian`);
    assert.equal(k.jumlah_belum_lengkap, h.bl, `${kunci} belum lengkap`);
    if (h.ditahan) assert.equal(k.jumlah_pdf_ditahan, h.ditahan, `${kunci} ditahan`);
    if (h.pdf) assert.equal(k.jumlah_pdf, h.pdf, `${kunci} PDF`);
  }
  const terbaikC4 = dataset.siswa.filter((s) => s.kelas_kunci === "XII|MISOS|3" && s.badge_terbaik);
  assert.ok(terbaikC4.every((s) => Math.abs(s.nilai_akhir - 0.7976) < 0.0001 && s.nilai_akhir_persen === 80 && !s.badge_perlu_perhatian), "C4 79,76% tampil 80");
});

test("D: lima siswa contoh dan nama per kelas (angka-kunci-siswa.json)", { skip: LEWATI }, () => {
  const { dataset, peta, tt, template, kelasPerKunci } = siapkan();
  const uji = JSON.parse(fs.readFileSync(BERKAS.siswaUji, "utf8"));
  for (const h of uji.siswa) {
    const s = dataset.siswa.find((x) => x.kunci_sumber === h.kunci_sumber);
    assert.ok(s, `${h.label}: siswa tidak ditemukan`);
    const { label, kunci_sumber: _k, peran_uji: _p, tampil, ...harapan } = h;
    const beda = selisih(harapan, { ...s, tindak_lanjut: penguatan(s, template) }, label).map(samarkan);
    assert.deepEqual(beda, [], label);
    if (!tampil) continue;
    if (tampil.berita_baik_kalimat) assert.equal(kalimatBeritaBaik(s, tt), tampil.berita_baik_kalimat, `${label} kalimat Berita Baik`);
    if (tampil.kelas_label) assert.equal(kelasPerKunci.get(s.kelas_kunci).kelas_label, tampil.kelas_label, `${label} label kelas`);
    if (tampil.nama_berkas_pdf) assert.ok(namaBerkasDariPola(template.tampilan.nama_berkas_pdf, s.nama) === tampil.nama_berkas_pdf, `${label} nama berkas PDF berbeda`);
    if (tampil.jumlah_tahap_tindak_lanjut) {
      assert.deepEqual(penguatan(s, template).map((t) => peta[`${t.indikator}|${t.kategori}`]?.length ?? 0), tampil.jumlah_tahap_tindak_lanjut, `${label} tahap`);
    }
    if (tampil.perlu_perhatian_kosong_kalimat) {
      assert.equal(s.perlu_perhatian.length, 0, `${label} perlu perhatian kosong`);
      assert.equal(tt.tampilan.label.perlu_perhatian_kosong, tampil.perlu_perhatian_kosong_kalimat, `${label} kalimat kosong`);
    }
  }
  const sama = (a, b) => a.length === b.length && [...a].sort().join("\n") === [...b].sort().join("\n");
  for (const [kunci, h] of Object.entries(uji.kelas_contoh_nama)) {
    const anggota = dataset.siswa.filter((s) => s.kelas_kunci === kunci);
    const kumpulan = {
      terbaik_kunci: anggota.filter((s) => s.badge_terbaik).map((s) => s.kunci_sumber),
      perlu_perhatian_kunci: anggota.filter((s) => s.badge_perlu_perhatian).map((s) => s.kunci_sumber),
      belum_lengkap_kunci: anggota.filter((s) => s.penilaian_belum_lengkap).map((s) => s.kunci_sumber),
    };
    for (const [jenis, daftar] of Object.entries(h)) {
      if (!Array.isArray(daftar)) continue;
      assert.ok(sama(kumpulan[jenis], daftar), `${kunci} ${jenis}: ${kumpulan[jenis].length} vs ${daftar.length} siswa, atau isinya berbeda`);
    }
  }
});

test("laporan_karakter.json: seluruh field per siswa kecuali id", { skip: LEWATI }, () => {
  const { dataset, peta, template, kelasPerKunci } = siapkan();
  const laporan = JSON.parse(fs.readFileSync(BERKAS.laporan, "utf8"));
  assert.equal(laporan.siswa.length, dataset.siswa.length);
  const kelasPerLabel = new Map(dataset.kelas.map((k) => [k.kelas_label, k]));
  const tingkatPerLabel = new Map(template.skala.tingkat.map((t) => [t.label, t.kode]));
  const namaKarakter = new Map(template.instrumen.karakter.map((k) => [k.kode, k.nama]));
  const beda = [];
  const dipakai = new Set();

  laporan.siswa.forEach((l, i) => {
    const jalur = `siswa[${i}] ${l.kelas} no ${l.no}`;
    const k = kelasPerLabel.get(l.kelas);
    const s = k && dataset.siswa.find((x) => x.kelas_kunci === k.kelas_kunci && x.no === l.no);
    if (!s) {
      beda.push(`${jalur}: tidak ditemukan`);
      return;
    }
    dipakai.add(s.kunci_sumber);
    const p = dataset.periode;
    const keluaran = {
      jenjang: s.jenjang,
      kelas: k.kelas_label,
      sekolah: p.sekolah_nama,
      nama: s.nama,
      nama_asli: String(s.nama_sumber).replace(/\s+/g, " ").trim(),
      wali_kelas: k.wali_kelas,
      kepala_sekolah: p.kepala_sekolah,
      tempat: p.tempat,
      tanggal: p.tanggal,
      nilai_akhir: s.nilai_akhir,
      nilai_akhir_persen: s.nilai_akhir_persen,
      karakter: s.karakter.map((x) => ({ kode: x.kode, nama: namaKarakter.get(x.kode), nilai: x.nilai, persen: x.persen, jumlah_indikator: x.jumlah_indikator, tercapai: x.tercapai })),
      top3_karakter: s.top_karakter,
      karakter_tercapai: s.karakter_tercapai,
      total_karakter: s.total_karakter,
      indikator: s.indikator.map((x) => ({ ...x })),
      indikator_tercapai: s.indikator_tercapai,
      total_indikator: s.total_indikator,
      jumlah_perlu_perhatian: s.jumlah_perlu_perhatian,
      perlu_perhatian_top3: s.perlu_perhatian_pdf,
      berita_baik: s.berita_baik,
      indikator_belum_dinilai: s.indikator_belum_dinilai,
      penilaian_belum_lengkap: s.penilaian_belum_lengkap,
      pdf_ditahan: s.pdf_ditahan,
      tindak_lanjut: Object.fromEntries(s.tindak_lanjut.map((t) => [t.indikator, peta[`${t.indikator}|${t.kategori}`]])),
      badge_terbaik: s.badge_terbaik,
      badge_perlu_perhatian: s.badge_perlu_perhatian,
      no: s.no,
    };
    const { id: _id, ...harapan } = l;
    // Kategori di laporan Python berupa label tingkat; dataset menyimpan kode tingkat.
    harapan.indikator = l.indikator.map((x) => ({ ...x, kategori: tingkatPerLabel.get(x.kategori) ?? `label tak dikenal ${x.kategori}` }));
    const kunciHarapan = Object.keys(harapan).sort().join();
    if (kunciHarapan !== Object.keys(keluaran).sort().join()) beda.push(`${jalur}: kunci laporan berubah`);
    beda.push(...selisih(harapan, keluaran, jalur).map(samarkan));
  });
  assert.equal(dipakai.size, dataset.siswa.length, "setiap siswa dataset dipakai tepat sekali");
  assert.deepEqual(beda.slice(0, 20), [], `${beda.length} selisih`);

  // Ringkasan kelas. Rata-rata tampil Python memakai round() (half-even) dan mesin half-up;
  // keduanya boleh berbeda paling banyak 0,01, dan untuk bundle ini memang tidak berbeda (E5).
  let bedaRata = 0;
  for (const lk of laporan.kelas) {
    const k = kelasPerLabel.get(lk.kelas);
    assert.ok(k, `kelas ${lk.kelas}`);
    const { rata_rata_persen, ...sisa } = lk;
    const keluaran = { jenjang: k.jenjang, kelas: k.kelas_label, wali_kelas: k.wali_kelas, total_siswa: k.total_siswa, rata_rata: k.rata_rata, jumlah_terbaik: k.jumlah_terbaik, jumlah_perlu_perhatian: k.jumlah_perlu_perhatian, jumlah_belum_lengkap: k.jumlah_belum_lengkap };
    assert.deepEqual(selisih(sisa, keluaran, lk.kelas).map(samarkan), [], lk.kelas);
    assert.ok(Math.abs(rata_rata_persen - k.rata_rata_persen) <= 0.01 + 1e-9, `${lk.kelas} rata-rata tampil`);
    if (rata_rata_persen !== k.rata_rata_persen) bedaRata++;
  }
  assert.equal(laporan.kelas.length, kelasPerKunci.size);
  assert.equal(bedaRata, 0, "E5");
});

test("E: asersi tambahan", { skip: LEWATI }, () => {
  const { dataset, template, kelasPerKunci } = siapkan();
  const s = dataset.siswa;
  const rata = (a) => a.reduce((x, y) => x + y, 0) / a.length;
  assert.equal(hitung(s, (x) => Math.abs(x.nilai_akhir - rata(x.karakter.map((k) => k.nilai))) <= 0.0001), 1099, "E1");
  let e2 = 0;
  for (const x of s) for (const k of x.karakter) {
    if (Math.abs(k.nilai - rata(x.indikator.filter((i) => i.karakter === k.kode).map((i) => i.nilai))) <= 0.0001) e2++;
  }
  assert.equal(e2, 4396, "E2");
  const nilaiSah = new Set([1, 0.75, 0.5, 0.25, 0]);
  assert.ok(s.every((x) => x.indikator.every((i) => nilaiSah.has(i.nilai))), "E3");
  assert.equal(adaIsu(dataset.validasi.galat, "nama_ganda"), false, "E7");
  assert.equal(new Set(s.map((x) => x.kunci_sumber)).size, 1099, "E8");

  // E9: nama berkas PDF lewat daftar putih sama dengan kolom rekap Python, tanpa kembar per kelas.
  const wb = XLSX.readFile(BERKAS.rekap);
  const rekap = XLSX.utils.sheet_to_json(wb.Sheets.Siswa, { defval: null, raw: false });
  const kelasPerLabel = new Map(dataset.kelas.map((k) => [k.kelas_label, k]));
  let samaNama = 0;
  for (const r of rekap) {
    const k = kelasPerLabel.get(r.Kelas);
    const x = k && s.find((y) => y.kelas_kunci === k.kelas_kunci && y.no === Number(r.No));
    if (x && namaBerkasDariPola(template.tampilan.nama_berkas_pdf, x.nama) === r["Nama File PDF"]) samaNama++;
  }
  assert.equal(samaNama, 1099, "E9");
  for (const k of kelasPerKunci.values()) {
    const nama = s.filter((x) => x.kelas_kunci === k.kelas_kunci).map((x) => namaBerkasDariPola(template.tampilan.nama_berkas_pdf, x.nama));
    assert.deepEqual(namaEntriUnik(nama), nama, `E9 kembar di ${k.kelas_kunci}`);
  }
});

test("E4: persen dari arsip API presisi penuh sama dengan dari CSV", { skip: LEWATI || (!JENJANG.every((j) => fs.existsSync(BERKAS.arsip(j))) && "arsip API tidak ada") }, () => {
  const { dataset, template, sumber } = siapkan();
  const dokumen = JENJANG.map((j) => {
    const baris = JSON.parse(fs.readFileSync(BERKAS.arsip(j), "utf8"));
    const judul = Object.keys(baris[0]);
    const csv = [judul, ...baris.map((b) => judul.map((k) => b[k]))]
      .map((r) => r.map((v) => {
        const t = v == null ? "" : typeof v === "object" ? JSON.stringify(v) : String(v);
        return /[",\n\r]/.test(t) ? `"${t.replaceAll('"', '""')}"` : t;
      }).join(","))
      .join("\n");
    return sumberDokumenCsv(csv, `${j}.csv`);
  });
  const arsip = bangunDataset({ jalur: "csv", dokumen, kelengkapan: sumber.kelengkapan }, template, { sekolah_nama: "SMA Telkom Bandung" });
  assert.deepEqual(arsip.validasi.galat, [], "arsip terbaca tanpa galat");
  let beda = 0;
  for (const a of arsip.siswa) {
    const c = dataset.siswa.find((x) => x.kunci_sumber === a.kunci_sumber);
    if (!c) {
      beda++;
      continue;
    }
    if (a.nilai_akhir_persen !== c.nilai_akhir_persen) beda++;
    a.karakter.forEach((k, i) => { if (k.persen !== c.karakter[i].persen) beda++; });
  }
  assert.equal(arsip.siswa.length, dataset.siswa.length);
  assert.equal(beda, 0, "E4");
});
