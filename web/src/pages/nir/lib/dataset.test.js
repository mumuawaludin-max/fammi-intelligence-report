import test from "node:test";
import assert from "node:assert/strict";
import { aturTahanManual, bangunDataset, frasaAlasanTahan } from "./dataset.js";
import { pecahCsv, sumberDokumenCsv } from "./csv.js";
import { adaIsu } from "./isu.js";
import { bacaJson, bacaKelengkapanFixture, bacaTeks, gantiJalur, selisih, sumberDariMasukan } from "./__uji__/bantu.js";

const FIXTURE = ["telkom-sintetis", "variasi-a", "variasi-b"];
const salin = (o) => JSON.parse(JSON.stringify(o));

function bangunFixture(nama) {
  const h = bacaJson(`${nama}.hasil.json`);
  const template = bacaJson(h.masukan.template);
  return { h, template, dataset: bangunDataset(sumberDariMasukan(h.masukan), template, h.masukan.opsi) };
}

for (const nama of FIXTURE) {
  test(`fixture ${nama}: periode, kelas, siswa sesuai harapan analis (5.2)`, () => {
    const { h, dataset } = bangunFixture(nama);
    const { template: _t, ...periode } = h.periode;
    const beda = [...selisih(periode, dataset.periode, "periode"), ...selisih(h.kelas, dataset.kelas, "kelas")];
    assert.equal(dataset.siswa.length, h.siswa.length, "jumlah siswa");
    for (const s of h.siswa) {
      const hasil = dataset.siswa.find((x) => x.kunci_sumber === s.kunci_sumber);
      if (!hasil) beda.push(`siswa hilang ${s.kunci_sumber}`);
      else beda.push(...selisih(s, hasil, s.kunci_sumber));
    }
    assert.deepEqual(beda, []);
    assert.deepEqual(dataset.periode.template, bacaJson(h.masukan.template), "template disalin utuh");
  });

  test(`fixture ${nama}: galat dan peringatan`, () => {
    const { h, dataset } = bangunFixture(nama);
    assert.deepEqual(dataset.validasi.galat, h.validasi.galat);
    for (const p of h.validasi.peringatan_wajib_ada) assert.ok(adaIsu(dataset.validasi.peringatan, p), p);
  });

  test(`fixture ${nama}: invarian (analisis 5.4)`, () => {
    const { dataset, template } = bangunFixture(nama);
    const nKar = template.instrumen.karakter.length;
    for (const s of dataset.siswa) {
      assert.equal(s.karakter.length, nKar);
      assert.equal(s.urutan_karakter.length, nKar);
      // Siswa tanpa nilai sama sekali (A3) tidak punya Top Karakter.
      if (s.nilai_akhir != null) assert.deepEqual(s.top_karakter, s.urutan_karakter.slice(0, Math.min(template.aturan.top_n, nKar)));
      else assert.deepEqual(s.top_karakter, []);
      assert.ok(s.perlu_perhatian_pdf.length <= template.aturan.maks_perlu_perhatian_pdf);
      assert.deepEqual(s.perlu_perhatian_pdf, s.perlu_perhatian.slice(0, s.perlu_perhatian_pdf.length));
      assert.equal(s.indikator_tercapai, s.indikator.filter((i) => i.tercapai).length);
      assert.equal(s.karakter_tercapai, s.karakter.filter((k) => k.tercapai).length);
      assert.equal(s.penilaian_belum_lengkap, s.indikator.some((i) => i.belum_dinilai));
      if (s.berita_baik) assert.ok(s.indikator.some((i) => i.kode === s.berita_baik));
      for (const tl of s.tindak_lanjut) {
        const i = s.indikator.find((x) => x.kode === tl.indikator);
        assert.equal(i.kategori, tl.kategori);
        // "semua": setiap indikator yang sudah dinilai; selain itu hanya perlu perhatian.
        if (template.tindak_lanjut.untuk === "semua") assert.ok(!i.belum_dinilai && i.nilai != null);
        else assert.ok(i.perlu_perhatian);
      }
      if (template.tindak_lanjut.aktif && template.tindak_lanjut.untuk === "semua") {
        assert.equal(s.tindak_lanjut.length, s.indikator.filter((i) => !i.belum_dinilai && i.nilai != null).length);
        assert.deepEqual(s.tindak_lanjut.slice(0, s.perlu_perhatian.length).map((t) => t.indikator), s.perlu_perhatian);
      }
      assert.equal(s.murid_id, null);
    }
    const kunci = dataset.siswa.map((s) => s.kunci_sumber);
    assert.equal(new Set(kunci).size, kunci.length, "kunci_sumber unik");
    for (const k of dataset.kelas) {
      const anggota = dataset.siswa.filter((s) => s.kelas_kunci === k.kelas_kunci);
      assert.equal(k.total_siswa, anggota.length);
      assert.deepEqual(anggota.map((s) => s.no), anggota.map((_, i) => i + 1));
    }
  });
}

test("dataset deterministik: dua kali bangun hasilnya sama", () => {
  const a = bangunFixture("telkom-sintetis").dataset;
  const b = bangunFixture("telkom-sintetis").dataset;
  assert.deepEqual(a, b);
});

test("dataset_mini: kasus 26, 27, 29, 30, 35", () => {
  for (const v of bacaJson("vektor-uji.json").dataset_mini.vektor) {
    const template = salin(bacaJson(v.template));
    for (const [jalur, nilai] of Object.entries(v.ganti_template ?? {})) gantiJalur(template, jalur, nilai);
    const sumber = {
      jalur: "csv",
      dokumen: v.dokumen.map((d) => sumberDokumenCsv(d.csv, d.petunjuk_jenjang)),
      kelengkapan: v.kelengkapan,
    };
    const ds = bangunDataset(sumber, template, v.opsi ?? {});
    const label = `kasus ${v.kasus}: ${v.judul}`;
    if (v.harapan.galat) assert.deepEqual(ds.validasi.galat, v.harapan.galat, label);
    for (const p of v.harapan.galat_wajib_ada ?? []) assert.ok(adaIsu(ds.validasi.galat, p), `${label}: ${p}`);
    if (v.harapan.siswa_kunci) assert.deepEqual(ds.siswa.map((s) => s.kunci_sumber).sort(), [...v.harapan.siswa_kunci].sort(), label);
    for (const s of v.harapan.siswa ?? []) {
      const hasil = ds.siswa.find((x) => x.kunci_sumber === s.kunci_sumber);
      assert.ok(hasil, `${label}: ${s.kunci_sumber}`);
      const { indikator_pertama, ...sisa } = s;
      assert.deepEqual(selisih(sisa, hasil), [], label);
      if (indikator_pertama) assert.deepEqual(selisih(indikator_pertama, hasil.indikator[0]), [], label);
    }
  }
});

// Kasus tepi analisis.md bagian 4 di luar fixture.

// Variasi A diubah jadi cara hitung rata_indikator dan rata_karakter supaya cukup kolom indikator.
const TEMPLATE_A = (() => {
  const t = salin(bacaJson("template-variasi-a.json"));
  t.sumber.kolom.nilai_akhir = null;
  t.sumber.kolom.karakter = {};
  t.aturan.nilai_akhir = { cara: "rata_karakter" };
  t.aturan.nilai_karakter = { cara: "rata_indikator" };
  t.sumber.format_nilai = "otomatis";
  return t;
})();
const KELENGKAPAN_A = {
  periode: { label: "Uji", tempat: "Kota", tanggal: "1 Januari 2027", kepala_sekolah: "Hj. Sri Contoh, M.Pd." },
  kelas: [{ kunci: "7A", label: "Kelas 7A", wali_kelas: "Ratna Fiktif, S.Pd." }],
};

/** CSV satu dokumen untuk template variasi A dari daftar baris {nama, kelas, nilai indikator}. */
function csvA(baris, template = TEMPLATE_A) {
  const kolom = template.sumber.kolom;
  const judulInd = Object.entries(kolom.indikator).map(([kode, s]) => [kode, s.judul]);
  const judul = [kolom.nama.judul, kolom.kelas.judul, ...judulInd.map(([, j]) => j)];
  const isi = baris.map((b) => [b.nama, b.kelas ?? "7A", ...judulInd.map(([kode]) => b.nilai?.[kode] ?? b.semua ?? "")]);
  const kutip = (x) => (/[",\n]/.test(String(x)) ? `"${String(x).replaceAll('"', '""')}"` : String(x));
  return [judul, ...isi].map((r) => r.map(kutip).join(",")).join("\n");
}

function bangunA(baris, template = TEMPLATE_A, kelengkapan = KELENGKAPAN_A) {
  return bangunDataset({ jalur: "csv", dokumen: [sumberDokumenCsv(csvA(baris, template), "kelas-7.csv")], kelengkapan }, template, { sekolah_nama: "SMP Contoh" });
}

test("kasus tepi: seluruh indikator belum dinilai (A3), PDF ditahan dan tanpa Terbaik", () => {
  const ds = bangunA([{ nama: "RARA REKAAN", semua: "" }, { nama: "BAGUS CONTOH", semua: "80" }]);
  assert.deepEqual(ds.validasi.galat, []);
  const s = ds.siswa.find((x) => x.kunci_sumber.endsWith("RARA REKAAN"));
  assert.equal(s.nilai_akhir, null);
  assert.equal(s.pdf_ditahan, true);
  assert.equal(s.berita_baik, null);
  assert.equal(s.badge_terbaik, false);
  assert.equal(s.badge.includes("terbaik"), false);
  assert.ok(adaIsu(ds.validasi.peringatan, "siswa_tanpa_nilai"));
  const tahan = ds.validasi.peringatan.find((p) => p.kode === "tahan_pdf_otomatis");
  assert.match(tahan.pesan, /ditahan otomatis: belum ada nilai akhir\.$/);
  assert.equal(tahan.lokasi.alasan_tahan, "tanpa_nilai_akhir", "kode mentah di metadata");
  const k = ds.kelas[0];
  assert.equal(k.total_siswa, 2);
  assert.equal(k.jumlah_bernilai, 1);
});

test("kasus tepi: semua siswa seri nilai tertinggi, semua Terbaik", () => {
  const ds = bangunA([{ nama: "A CONTOH", semua: "90" }, { nama: "B CONTOH", semua: "90" }, { nama: "C CONTOH", semua: "90" }]);
  assert.equal(ds.kelas[0].jumlah_terbaik, 3);
  assert.ok(ds.siswa.every((s) => s.badge_terbaik));
});

test("Perlu Perhatian didahulukan: tertinggi di kelas tetapi di bawah ambang tidak berlencana Terbaik", () => {
  const ambang = TEMPLATE_A.aturan.badge.perlu_perhatian_di_bawah_persen;
  const rendah = String(ambang - 10);
  const ds = bangunA([{ nama: "A CONTOH", semua: rendah }, { nama: "B CONTOH", semua: rendah }, { nama: "C CONTOH", semua: String(ambang - 20) }]);
  const tertinggi = ds.siswa.filter((s) => s.badge_terbaik);
  assert.equal(tertinggi.length, 2, "badge_terbaik tetap mencatat tertinggi di kelas");
  for (const s of tertinggi) assert.deepEqual(s.badge, ["perlu_perhatian"]);
  assert.equal(ds.kelas[0].jumlah_terbaik, 0);
  assert.equal(ds.kelas[0].jumlah_perlu_perhatian, 3);
  assert.equal(ds.periode.jumlah_terbaik, 0);
});

test("kasus tepi: nilai berbentuk persen, desimal titik, dan desimal koma sama hasilnya", () => {
  const ds = bangunA([
    { nama: "A CONTOH", semua: "0,85" },
    { nama: "B CONTOH", semua: "85%" },
    { nama: "C CONTOH", semua: "85" },
    { nama: "D CONTOH", semua: "0.85" },
  ]);
  const nilai = ds.siswa.map((s) => s.nilai_akhir);
  assert.ok(nilai.every((n) => Math.abs(n - 0.85) < 1e-12), JSON.stringify(nilai));
});

test("kasus tepi: kolom template tidak ada di dokumen bergalat kolom_tidak_ada", () => {
  const t = salin(TEMPLATE_A);
  const kode = Object.keys(t.sumber.kolom.indikator)[0];
  t.sumber.kolom.indikator[kode] = { judul: "KOLOM TIDAK ADA" };
  const sumber = { jalur: "csv", dokumen: [sumberDokumenCsv(csvA([{ nama: "A CONTOH", semua: "80" }]), "kelas-7.csv")], kelengkapan: KELENGKAPAN_A };
  const ds = bangunDataset(sumber, t, {});
  assert.ok(adaIsu(ds.validasi.galat, "kolom_tidak_ada"));
});

test("kasus tepi: baris tanpa nama dilewati, kelas kosong bergalat", () => {
  const ds = bangunA([{ nama: "", semua: "80" }, { nama: "A CONTOH", kelas: "", semua: "80" }, { nama: "B CONTOH", semua: "80" }]);
  assert.equal(ds.siswa.length, 1);
  assert.ok(adaIsu(ds.validasi.galat, "kelas_kosong"));
});

test("peringatan tahan PDF memakai frasa yang terbaca, tanpa kode mentah dalam pesan", () => {
  for (const nama of FIXTURE) {
    const { dataset } = bangunFixture(nama);
    const daftar = dataset.validasi.peringatan.filter((p) => p.kode === "tahan_pdf_otomatis");
    assert.ok(daftar.length > 0, nama);
    for (const p of daftar) {
      assert.doesNotMatch(p.pesan, /proporsi_dinilai|tanpa_nilai_akhir|\(|\)/, `${nama}: ${p.pesan}`);
      assert.ok(["proporsi_dinilai", "tanpa_nilai_akhir"].includes(p.lokasi.alasan_tahan), nama);
    }
  }
  const { dataset } = bangunFixture("telkom-sintetis");
  const p = dataset.validasi.peringatan.find((x) => x.kode === "tahan_pdf_otomatis");
  assert.equal(p.lokasi.alasan_tahan, "proporsi_dinilai");
  assert.match(p.pesan, /ditahan otomatis: baru \d+ dari \d+ indikator yang dinilai, kurang dari separuh\.$/);
});

test("frasaAlasanTahan: ambang selain separuh ditulis persen", () => {
  const s = { alasan_tahan: "proporsi_dinilai", indikator: [{}, {}, {}, {}], indikator_belum_dinilai: ["a", "b", "c"] };
  assert.equal(frasaAlasanTahan(s, { proporsi_dinilai_kurang_dari: 0.4 }), "baru 1 dari 4 indikator yang dinilai, kurang dari 40%");
  assert.equal(frasaAlasanTahan({ alasan_tahan: "manual" }, {}), "ditahan admin");
});

test("tahan PDF manual menimpa otomatis tanpa mengubah angka", () => {
  const { dataset } = bangunFixture("telkom-sintetis");
  const s = dataset.siswa.find((x) => !x.pdf_ditahan);
  const ubah = aturTahanManual(s, { pdf_ditahan: true, alasan_tahan: "manual" });
  assert.equal(ubah.pdf_ditahan, true);
  assert.equal(ubah.alasan_tahan, "manual");
  assert.equal(ubah.nilai_akhir, s.nilai_akhir);
  assert.equal(s.pdf_ditahan, false, "masukan tidak diubah");
});


// Temuan tinjauan: kolom turunan kosong dan jumlah sel CSV.

/** Tulis ulang larik baris jadi teks CSV berkoma, sel berkoma atau berkutip dikutip. */
function keCsv(baris) {
  const kutip = (x) => (/[",\n]/.test(String(x)) ? `"${String(x).replaceAll('"', '""')}"` : String(x));
  return baris.map((r) => r.map(kutip).join(",")).join("\n");
}

/** Ubah sel fixture CSV di baris data ke-i (0 = baris data pertama) menurut judul kolom. */
function ubahSel(teks, i, ubah) {
  const semua = pecahCsv(teks).filter((r) => r.some((x) => x.trim() !== ""));
  const judul = semua[0].map((j) => j.trim());
  for (const [j, nilai] of Object.entries(ubah)) semua[i + 1][judul.indexOf(j)] = nilai;
  return keCsv(semua);
}

/** Bangun dataset fixture dengan satu dokumen diganti teksnya. */
function bangunFixtureGanti(nama, iDok, teksBaru) {
  const h = bacaJson(`${nama}.hasil.json`);
  const template = bacaJson(h.masukan.template);
  const dokumen = h.masukan.dokumen.map((d, i) => sumberDokumenCsv(i === iDok ? teksBaru : bacaTeks(d.berkas), d.petunjuk_jenjang));
  const sumber = { jalur: "csv", dokumen, kelengkapan: bacaKelengkapanFixture(h.masukan.kelengkapan) };
  return bangunDataset(sumber, template, h.masukan.opsi);
}

const indikatorTelkom = (() => {
  const t = bacaJson("template-telkom.json");
  return Object.values(t.sumber.kolom.indikator).map((s) => s.judul);
})();

test("kolom turunan kosong (mode nol): GRAND kosong dengan indikator terisi bergalat, bukan 0% diam-diam", () => {
  const teks = ubahSel(bacaTeks("telkom-sintetis-X.csv"), 0, { "GRAND PERSEN": "" });
  const ds = bangunFixtureGanti("telkom-sintetis", 0, teks);
  const g = ds.validasi.galat.filter((x) => x.kode === "kolom_turunan_kosong");
  assert.equal(g.length, 1, JSON.stringify(ds.validasi.galat));
  assert.equal(g[0].lokasi.kolom, "GRAND PERSEN");
  assert.equal(g[0].lokasi.baris, 2);
});

test("kolom turunan kosong (mode nol): TOTAL K1 dan GRAND sama-sama kosong memberi dua galat", () => {
  const teks = ubahSel(bacaTeks("telkom-sintetis-X.csv"), 0, { "GRAND PERSEN": "", "TOTAL K1 PERSEN": "" });
  const ds = bangunFixtureGanti("telkom-sintetis", 0, teks);
  const kolom = ds.validasi.galat.filter((x) => x.kode === "kolom_turunan_kosong").map((x) => x.lokasi.kolom).sort();
  assert.deepEqual(kolom, ["GRAND PERSEN", "TOTAL K1 PERSEN"]);
});

test("kolom turunan kosong (mode nol): semua indikator kosong dan GRAND kosong tidak bergalat", () => {
  const kosong = Object.fromEntries([...indikatorTelkom, "GRAND PERSEN", "TOTAL K1 PERSEN", "TOTAL K2 PERSEN", "TOTAL K3 PERSEN", "TOTAL K4 PERSEN"].map((j) => [j, ""]));
  const teks = ubahSel(bacaTeks("telkom-sintetis-X.csv"), 0, kosong);
  const ds = bangunFixtureGanti("telkom-sintetis", 0, teks);
  assert.equal(adaIsu(ds.validasi.galat, "kolom_turunan_kosong"), false, JSON.stringify(ds.validasi.galat));
});

test("kolom turunan kosong (mode abaikan): Nilai Akhir dan kolom karakter kosong bergalat", () => {
  const teks = ubahSel(bacaTeks("variasi-a.csv"), 0, { "Nilai Akhir": "", Disiplin: "" });
  const ds = bangunFixtureGanti("variasi-a", 0, teks);
  const kolom = ds.validasi.galat.filter((x) => x.kode === "kolom_turunan_kosong").map((x) => x.lokasi.kolom).sort();
  assert.deepEqual(kolom, ["Disiplin", "Nilai Akhir"]);
});

test("jumlah sel: baris terpotong dan baris bergeser bergalat beralamat nomor baris", () => {
  const asli = bacaTeks("variasi-b.csv");
  const baris = asli.replace(/\r/g, "").split("\n");
  const nJudul = baris[0].split(",").length;
  // Baris 2 terpotong lima sel terakhir; baris 3 bergeser karena koma desimal tanpa kutip.
  baris[1] = baris[1].split(",").slice(0, nJudul - 5).join(",");
  const sel3 = baris[2].split(",");
  sel3[3] = "1,0";
  baris[2] = sel3.join(",");
  const ds = bangunFixtureGanti("variasi-b", 0, baris.join("\n"));
  const g = ds.validasi.galat.filter((x) => x.kode === "jumlah_sel_tidak_cocok");
  assert.deepEqual(g.map((x) => x.lokasi.baris), [2, 3], JSON.stringify(ds.validasi.galat));
  assert.equal(ds.siswa.length, bacaJson("variasi-b.hasil.json").siswa.length - 2, "baris rusak tidak dihitung");
});

test("judul kolom ganda yang dipakai template bergalat; pemisah titik koma diberi petunjuk", () => {
  const asli = bacaTeks("variasi-b.csv").replace(/\r/g, "");
  const [judul, ...isi] = asli.split("\n");
  const kolom = judul.split(",");
  const gandaTeks = [[...kolom, kolom[3]].join(","), ...isi.filter(Boolean).map((b) => `${b},B`)].join("\n");
  const ds = bangunFixtureGanti("variasi-b", 0, gandaTeks);
  assert.ok(adaIsu(ds.validasi.galat, `judul_ganda:${kolom[3]}`), JSON.stringify(ds.validasi.galat));

  const titikKoma = asli.replaceAll(",", ";");
  const ds2 = bangunFixtureGanti("variasi-b", 0, titikKoma);
  assert.ok(adaIsu(ds2.validasi.galat, "pemisah_bukan_koma"));
});

test("template tanpa kunci tahan_pdf: bawaan 0,5 tetap menahan PDF karena proporsi (A1)", () => {
  const t = salin(TEMPLATE_A);
  delete t.aturan.tahan_pdf;
  const kode = Object.keys(t.sumber.kolom.indikator);
  assert.ok(kode.length >= 3);
  const ds = bangunA([{ nama: "SEDIKIT DINILAI", nilai: { [kode[0]]: "80" } }, { nama: "LENGKAP CONTOH", semua: "80" }], t);
  assert.deepEqual(ds.validasi.galat, []);
  const sedikit = ds.siswa.find((x) => x.kunci_sumber.endsWith("SEDIKIT DINILAI"));
  assert.notEqual(sedikit.nilai_akhir, null);
  assert.equal(sedikit.pdf_ditahan, true);
  assert.equal(sedikit.alasan_tahan, "proporsi_dinilai");
  const lengkap = ds.siswa.find((x) => x.kunci_sumber.endsWith("LENGKAP CONTOH"));
  assert.equal(lengkap.pdf_ditahan, false);
});
