// Uji alat murni layar Penarikan Periode dan pratinjau PDF CMS nir.
import { test } from "node:test";
import assert from "node:assert/strict";
import { denganTahanManual, gabungKelas, kelasUntukBawaan, penghalangLain, siswaContoh } from "./periode.js";
import { petaTindakLanjut } from "./pdfAlat.js";

test("gabungKelas menandai kelas tanpa siswa dan menambah kelas yang hanya ada di data", () => {
  const hasil = gabungKelas([{ kunci: "X|1", label: "Kelas X - 1", wali_kelas: "A" }, { kunci: "X|2", label: "Kelas X - 2", wali_kelas: "B" }], ["X|1", "XI|MIGEO|1"]);
  assert.deepEqual(hasil.map((k) => [k.kunci, k.tanpaSiswa]), [["X|1", false], ["X|2", true], ["XI|MIGEO|1", false]]);
  assert.equal(hasil[2].label, "XI MIGEO 1");
  assert.equal(hasil[2].wali_kelas, "");
});

test("kelasUntukBawaan menyimpan kelas rubrik lain yang tidak ikut ditarik", () => {
  const form = {
    periode: { label: "November 2026", tempat: "Kota", tanggal: "1 Desember 2026", kepala_sekolah: "Kepala Fiktif" },
    kelas: [
      { kunci: "KB", label: "KB", wali_kelas: "Wali Satu", tanpaSiswa: true },
      { kunci: "TK|B", label: "TK B", wali_kelas: "Wali Dua", tanpaSiswa: false },
      { kunci: "", label: "  ", wali_kelas: "", tanpaSiswa: true },
    ],
  };
  assert.deepEqual(kelasUntukBawaan(form, null), [
    { kunci: "KB", label: "KB", wali_kelas: "Wali Satu" },
    { kunci: "TK|B", label: "TK B", wali_kelas: "Wali Dua" },
  ]);
});

test("penghalangLain membuang kelas_tanpa_akun saja", () => {
  const p = { penghalang: [{ kode: "kelas_tanpa_akun" }, { kode: "tindak_lanjut_belum_disetujui", rincian: ["K1|kurang"] }] };
  assert.deepEqual(penghalangLain(p).map((x) => x.kode), ["tindak_lanjut_belum_disetujui"]);
  assert.deepEqual(penghalangLain(null), []);
});

test("denganTahanManual menahan siswa terpilih tanpa mengubah tahan otomatis", () => {
  const ds = { siswa: [
    { kunci_sumber: "a", pdf_ditahan: false, alasan_tahan: null },
    { kunci_sumber: "b", pdf_ditahan: true, alasan_tahan: "proporsi_dinilai" },
    { kunci_sumber: "c", pdf_ditahan: false, alasan_tahan: null },
  ] };
  const hasil = denganTahanManual(ds, ["a", "b"]);
  assert.deepEqual(hasil.siswa.map((s) => [s.pdf_ditahan, s.alasan_tahan]), [[true, "manual"], [true, "proporsi_dinilai"], [false, null]]);
  assert.equal(ds.siswa[0].pdf_ditahan, false, "masukan tidak berubah");
  assert.equal(denganTahanManual(ds, []), ds);
});

test("siswaContoh memilih keadaan beragam tanpa kembar", () => {
  const ds = { siswa: [
    { kunci_sumber: "1", nama: "A", badge: ["terbaik"], perlu_perhatian: [] },
    { kunci_sumber: "2", nama: "B", badge: ["perlu_perhatian"], perlu_perhatian: [1, 2, 3] },
    { kunci_sumber: "3", nama: "Nama Paling Panjang", badge: ["belum_lengkap"], perlu_perhatian: [], pdf_ditahan: true },
  ] };
  const k = siswaContoh(ds, 5).map((s) => s.kunci_sumber);
  assert.deepEqual(k, ["1", "2", "3"]);
});

test("petaTindakLanjut: hanya disetujui, master sekolah menimpa master umum", () => {
  const peta = petaTindakLanjut([
    { indikator: "K1", kategori: "kurang", school_id: null, status: "disetujui", tahap: ["umum"] },
    { indikator: "K1", kategori: "kurang", school_id: "S1", status: "disetujui", tahap: ["sekolah"] },
    { indikator: "K2", kategori: "kurang", school_id: null, status: "menunggu_persetujuan", tahap: ["draf"] },
    { indikator: "K3", kategori: "kurang", school_id: "S2", status: "disetujui", tahap: ["sekolah lain"] },
  ], "S1");
  assert.deepEqual(peta, { "K1|kurang": ["sekolah"] });
});

test("pratinjau CMS memakai pemuat bundle bersama (RA12), tanpa pemuat sendiri", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const { fileURLToPath } = await import("node:url");
  const dir = path.dirname(fileURLToPath(import.meta.url));
  const pratinjau = fs.readFileSync(path.join(dir, "NirCmsPreview.jsx"), "utf8");
  assert.match(pratinjau, /from "\.\.\/\.\.\/\.\.\/nir\/bersama\/bundleDev\.js"/);
  assert.equal(fs.existsSync(path.join(dir, "bundleDev.js")), false);
  for (const f of fs.readdirSync(dir).filter((x) => /\.(m?js|jsx)$/.test(x) && !/\.test\./.test(x))) {
    assert.doesNotMatch(fs.readFileSync(path.join(dir, f), "utf8"), /fetch\([^)]*__nir-bundle|["`]\/__nir-bundle\//, f);
  }
});
