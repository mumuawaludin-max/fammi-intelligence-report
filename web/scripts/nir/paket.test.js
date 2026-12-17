// Uji pembaca paket data rapor karakter (seed-paket) dengan paket sintetis kecil: dua rubrik,
// nama fiktif. Paket asli sekolah tidak pernah dipakai di sini.

import test from "node:test";
import assert from "node:assert/strict";
import { bacaCsv } from "../../src/pages/nir/lib/csv.js";
import { validasiTemplate } from "../../src/pages/nir/lib/template.js";
import { bacaMasterTindakLanjut } from "../../src/pages/nir/lib/sumber.js";
import { bacaJson } from "../../src/pages/nir/lib/__uji__/bantu.js";
import { siapkanSeed, susunSeed } from "./seed-sql.mjs";
import { kodeBulanDariLabel } from "./seed-paket.mjs";
import { bandingkanDenganPaket, kelengkapanDariPaket, kunciKelasPaket, periksaAturanPaket, periodeRubrik, slugKode, sumberDariPaket, templateDariPaket } from "./paket.js";

const dasar = bacaJson("template-telkom.json");
const KATEGORI = { "1.0": "Konsisten Muncul", "0.75": "Sering Muncul", "0.5": "Kadang Muncul", "0.25": "Belum Muncul", "0.0": "Belum Dinilai" };

const rubrikA = {
  id: "KB-TKA", nama: "KB dan TK A", kelas: ["KB", "TK A"],
  karakter: [{ kode: "K1", nama: "Jujur", jumlah_indikator: 2 }, { kode: "K2", nama: "Mandiri", jumlah_indikator: 1 }],
  rubrik: { K1P1: "Mengakui kesalahan kecil.", K1P2: "Mengembalikan barang teman.", K2P1: "Merapikan mainan sendiri." },
};
const rubrikB = {
  id: "TKB", nama: "TK B", kelas: ["TK B"],
  karakter: [{ kode: "K1", nama: "Jujur", jumlah_indikator: 1 }, { kode: "K2", nama: "Mandiri", jumlah_indikator: 2 }],
  rubrik: { K1P1: "Berkata jujur saat ditanya.", K2P1: "Memakai sepatu sendiri.", K2P2: "Menyiapkan tas sendiri." },
};
const paket = {
  sekolah: "PAUD Contoh", periode: "November 2026", tempat: "Kota Contoh", tanggal: "23 Desember 2026",
  kepala_sekolah: "Kepala Contoh, S.Pd.", aturan: { ambang_nilai_akhir_persen: 80, ambang_tercapai: 0.75, maks_perlu_perhatian_pdf: 3, kategori: KATEGORI },
  kelompok_rubrik: [rubrikA, rubrikB],
  kelas: [{ kelas: "KB", wali_kelas: "Guru Satu, S.Pd." }, { kelas: "TK A", wali_kelas: "Guru Satu, S.Pd." }, { kelas: "TK B", wali_kelas: "Guru Dua" }],
};

// Baris CSV per kelas: [nama, nilai indikator...]; nilai karakter dan akhir dihitung di sini
// seperti ekspor Superhuman (rata-rata indikator, lalu rata-rata karakter).
function csv(rubrik, kelas, baris) {
  const kodeInd = Object.keys(rubrik.rubrik);
  const judul = ["No", "Nama", "Kelas", "Nilai Akhir (%)", "GRAND PERSEN", ...rubrik.karakter.map((k) => `${k.kode} ${k.nama}`), ...kodeInd, "Badge Terbaik", "Badge Perlu Perhatian", "Belum Dinilai"];
  const isi = baris.map(([nama, ...nilai], i) => {
    const per = rubrik.karakter.map((k) => {
      const v = kodeInd.map((kode, j) => [kode, nilai[j]]).filter(([kode]) => kode.startsWith(`${k.kode}P`)).map(([, v]) => v);
      return v.reduce((a, b) => a + b, 0) / v.length;
    });
    const akhir = per.reduce((a, b) => a + b, 0) / per.length;
    return [i + 1, nama, kelas, Math.round(akhir * 100), akhir, ...per, ...nilai, "", "", ""].join(",");
  });
  return [judul.join(","), ...isi].join("\n");
}
const CSV_A = {
  KB: csv(rubrikA, "KB", [["Anak Satu", 1, 1, 1], ["Anak Dua", 0.5, 0.25, 0.75]]),
  "TK A": csv(rubrikA, "TK A", [["Anak Tiga", 1, 0.75, 1]]),
};
const CSV_B = { "TK B": csv(rubrikB, "TK B", [["Anak Empat", 1, 1, 1], ["Anak Lima", 0.25, 0.5, 0.5]]) };

function judulCsv(csvPerKelas) {
  return Object.fromEntries(Object.entries(csvPerKelas).map(([k, t]) => [k, bacaCsv(t).judul]));
}

function masterCsv(rubrik) {
  const label = ["Belum Muncul", "Kadang Muncul", "Sering Muncul", "Konsisten Muncul"];
  const baris = Object.entries(rubrik.rubrik).flatMap(([kode, teks]) => label.map((kat) =>
    `${kode},x,"${teks}",${kat},Agustus,Langkah satu ${kode}.,Langkah dua ${kode}.,Langkah tiga ${kode}.`));
  return ["Kode Indikator,Karakter,Indikator,Kategori,Bulan di pustaka,Tahap 1,Tahap 2,Tahap 3", ...baris].join("\n");
}

test("paket: --versi-template mengganti versi template tanpa mengubah isi lain", () => {
  const judul = judulCsv(CSV_A);
  const v1 = templateDariPaket({ paket, rubrik: rubrikA, dasar, kodeAkun: "contoh", judulCsv: judul });
  const v2 = templateDariPaket({ paket, rubrik: rubrikA, dasar, kodeAkun: "contoh", judulCsv: judul, versi: 2 });
  assert.equal(v1.versi, 1);
  assert.equal(v2.versi, 2);
  assert.deepEqual({ ...v2, versi: 1 }, v1);
});

function siapkan(rubrik, csvPerKelas) {
  const template = templateDariPaket({ paket, rubrik, dasar, kodeAkun: "contoh", judulCsv: judulCsv(csvPerKelas) });
  const sumber = sumberDariPaket(paket, rubrik, csvPerKelas);
  const master = bacaMasterTindakLanjut(bacaCsv(masterCsv(rubrik)).baris, template);
  return { template, bahan: siapkanSeed({ template, sumber, master, sekolahNama: paket.sekolah, label: periodeRubrik(paket, rubrik, "2026-11").label }) };
}

test("paket: kode, kunci kelas, dan periode per rubrik", () => {
  assert.equal(slugKode("KB-TKA"), "kb-tka");
  assert.equal(kunciKelasPaket("TK A"), "TK|A");
  assert.equal(kodeBulanDariLabel("November 2026"), "2026-11");
  assert.equal(kodeBulanDariLabel("Bulan 2026"), null);
  assert.deepEqual(periodeRubrik(paket, rubrikA, "2026-11"), { kode: "2026-11-kbtka", label: "November 2026 KB dan TK A" });
  assert.deepEqual(periodeRubrik(paket, rubrikB, "2026-11"), { kode: "2026-11-tkb", label: "November 2026 TK B" });
  const kel = kelengkapanDariPaket(paket, rubrikA);
  assert.deepEqual(kel.kelas.map((k) => k.kunci), ["KB", "TK|A"]);
  assert.equal(kelengkapanDariPaket(paket).kelas.length, 3);
});

test("paket: satu template valid per rubrik dengan instrumen dan kolom milik rubrik", () => {
  for (const [rubrik, csvPerKelas] of [[rubrikA, CSV_A], [rubrikB, CSV_B]]) {
    const t = templateDariPaket({ paket, rubrik, dasar, kodeAkun: "contoh", judulCsv: judulCsv(csvPerKelas) });
    assert.deepEqual(validasiTemplate(t).galat, []);
    assert.equal(t.kode, `contoh-${slugKode(rubrik.id)}`);
    assert.equal(t.sidik_formula, undefined);
    assert.deepEqual(t.instrumen.karakter.map((k) => k.indikator.length), rubrik.karakter.map((k) => k.jumlah_indikator));
    assert.equal(t.sumber.kolom.karakter.K1.judul, "K1 Jujur");
    // Urutan jenjang memuat semua kelas sekolah supaya kenaikan TK A ke TK B terbaca urut.
    assert.deepEqual(t.sumber.jenjang.urutan, ["KB", "TK|A", "TK|B"]);
    assert.equal(t.sumber.tindak_lanjut.cocok_indikator, "kode");
  }
});

test("paket: aturan berbeda dari template dasar ditolak, jumlah indikator dicek", () => {
  const lain = { ...paket, aturan: { ...paket.aturan, ambang_tercapai: 0.8 } };
  assert.equal(periksaAturanPaket(lain, dasar).length, 1);
  assert.throws(() => templateDariPaket({ paket: lain, rubrik: rubrikA, dasar, kodeAkun: "contoh", judulCsv: judulCsv(CSV_A) }), /Aturan paket/);
  const salah = { ...rubrikA, karakter: [{ ...rubrikA.karakter[0], jumlah_indikator: 3 }, rubrikA.karakter[1]] };
  assert.throws(() => templateDariPaket({ paket, rubrik: salah, dasar, kodeAkun: "contoh", judulCsv: judulCsv(CSV_A) }), /3/);
});

test("paket: mesin menghitung angka yang sama dengan paket, selisih satu angka tertangkap", () => {
  const { bahan } = siapkan(rubrikA, CSV_A);
  const siswa = bahan.dataset.siswa;
  assert.equal(siswa.length, 3);
  const satu = siswa.find((s) => s.nama_sumber === "Anak Satu");
  assert.equal(satu.nilai_akhir_persen, 100);
  const dua = siswa.find((s) => s.nama_sumber === "Anak Dua");
  assert.equal(dua.nilai_akhir_persen, 56); // ((0,5+0,25)/2 + 0,75)/2 = 0,5625
  // Paket hasil olahan sekolah dengan angka yang sama.
  const harap = siswa.map((s) => ({
    nama: s.nama_sumber, kelas: s.kelas_kunci === "TK|A" ? "TK A" : "KB", kelompok_rubrik: "KB-TKA",
    nilai_akhir_persen: s.nilai_akhir_persen, karakter_tercapai: s.karakter_tercapai, indikator_tercapai: s.indikator_tercapai,
    total_indikator: s.total_indikator, jumlah_perlu_perhatian: s.jumlah_perlu_perhatian, top3_karakter: s.top_karakter,
    perlu_perhatian_top3: (s.perlu_perhatian_pdf ?? []).map((x) => x.kode ?? x), berita_baik: s.berita_baik,
    badge_terbaik: s.badge_terbaik, badge_perlu_perhatian: s.badge_perlu_perhatian, penilaian_belum_lengkap: s.penilaian_belum_lengkap,
  }));
  assert.deepEqual(bandingkanDenganPaket(bahan.dataset, { ...paket, siswa: harap }, rubrikA), { cocok: 3, selisih: {} });
  const ubah = harap.map((h, i) => (i === 1 ? { ...h, nilai_akhir_persen: h.nilai_akhir_persen + 1 } : h));
  assert.deepEqual(bandingkanDenganPaket(bahan.dataset, { ...paket, siswa: ubah }, rubrikA).selisih, { nilai_akhir_persen: 1 });
  assert.deepEqual(bandingkanDenganPaket(bahan.dataset, { ...paket, siswa: harap.slice(1) }, rubrikA).selisih, { tidak_ada_di_paket: 1 });
});

test("seed dua rubrik: kode berakhiran, kelas bawaan gabungan, rubrik kedua tidak mengganti template bawaan", () => {
  const kelasBawaan = kelengkapanDariPaket(paket).kelas;
  const a = siapkan(rubrikA, CSV_A);
  const b = siapkan(rubrikB, CSV_B);
  const berkasA = susunSeed(a.bahan, { sekolahNama: paket.sekolah, kodeAkun: "contoh", kode: "2026-11-kbtka", kelasBawaan, tanggal: "2026-12-17" });
  const berkasB = susunSeed(b.bahan, { sekolahNama: paket.sekolah, kodeAkun: "contoh", kode: "2026-11-tkb", kelasBawaan, aturTemplateBawaan: false, tanggal: "2026-12-17" });
  for (const f of [...berkasA, ...berkasB]) assert.match(f.isi, /^-- NIR seed PAUD Contoh:/);
  assert.match(berkasA[0].isi, /set template_kode = excluded\.template_kode/);
  assert.doesNotMatch(berkasB[0].isi, /set template_kode = excluded\.template_kode/);
  assert.match(berkasB[0].isi, /set kelengkapan_bawaan = excluded\.kelengkapan_bawaan/);
  for (const f of [berkasA[0], berkasB[0]]) for (const k of ["KB", "TK|A", "TK|B"]) assert.ok(f.isi.includes(`"kunci":"${k}"`), `kelas bawaan ${k}`);
  assert.match(berkasB[1].isi, /'2026-11-tkb', '2026-11-01'::date/);
  // Ringkasan 01 memeriksa master template seed itu sendiri, bukan template bawaan sekolah.
  assert.match(berkasB[0].isi, /t\.kode = 'contoh-tkb'/);
});
