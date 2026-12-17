import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {
  bolehBagikan, bolehPdf, hitungPdf, periksaNama, lencanaSiswa, normalCari, pesanGalat, petaTindakLanjut, potongHalaman, saringSiswa, teksAlasanTahan, warnaNilai,
} from "./walasAlat.js";
import { pulihkanFokus } from "./fokus.js";

const TOKEN = "AbCdEfGhIjKlMnOpQrStUv";

test("petaTindakLanjut: baris milik sekolah menang atas baris umum; sekolah lain diabaikan", () => {
  const peta = petaTindakLanjut([
    { school_id: null, indikator: "A1", kategori: "x", tahap: ["umum"] },
    { school_id: "S1", indikator: "A1", kategori: "x", tahap: ["sekolah"] },
    { school_id: null, indikator: "A1", kategori: "x", tahap: ["umum lagi"] },
    { school_id: "S2", indikator: "B1", kategori: "x", tahap: ["sekolah lain"] },
    { school_id: null, indikator: "C1", kategori: "y", tahap: ["satu", "dua"] },
  ], "S1");
  assert.deepEqual(peta, { "A1|x": ["sekolah"], "C1|y": ["satu", "dua"] });
});

test("saringSiswa: tidak peka huruf besar dan spasi ganda", () => {
  const siswa = [{ nama: "Ayu  Lestari" }, { nama: "Budi" }, { nama: "ayudia" }];
  assert.deepEqual(saringSiswa(siswa, "AYU").map((s) => s.nama), ["Ayu  Lestari", "ayudia"]);
  assert.deepEqual(saringSiswa(siswa, " ayu lestari ").map((s) => s.nama), ["Ayu  Lestari"]);
  assert.equal(saringSiswa(siswa, "").length, 3);
  assert.equal(normalCari("  A  B "), "a b");
});

test("potongHalaman: jumlah per halaman dari parameter, panah mati di ujung, halaman dibatasi", () => {
  const daftar = Array.from({ length: 36 }, (_, i) => i);
  const h1 = potongHalaman(daftar, 1, 20);
  assert.deepEqual([h1.isi.length, h1.halaman, h1.totalHalaman, h1.awal, h1.akhir], [20, 1, 2, true, false]);
  const h2 = potongHalaman(daftar, 2, 20);
  assert.deepEqual([h2.isi.length, h2.awal, h2.akhir], [16, false, true]);
  assert.equal(potongHalaman(daftar, 9, 20).halaman, 2);
  assert.equal(potongHalaman(daftar, 1, 7).totalHalaman, 6);
  const kosong = potongHalaman([], 3, 20);
  assert.deepEqual([kosong.halaman, kosong.totalHalaman, kosong.awal, kosong.akhir], [1, 1, true, true]);
});

test("hitungPdf (C15): ditahan dan tanpa token tidak dihitung sebagai PDF", () => {
  const r = hitungPdf([
    { token: TOKEN, pdf_ditahan: false },
    { token: TOKEN, pdf_ditahan: true },
    { token: null, pdf_ditahan: false },
    { token: null, pdf_ditahan: true },
  ]);
  assert.deepEqual(r, { jumlahPdf: 1, jumlahPdfDitahan: 2 });
});

test("hitungPdf: murid nonaktif bertoken dan token salah bentuk tidak dihitung, sama dengan isi ZIP", () => {
  const r = hitungPdf([
    { token: TOKEN, aktif: true, pdf_ditahan: false },
    { token: TOKEN, aktif: false, pdf_ditahan: false },
    { token: "pendek", aktif: true, pdf_ditahan: false },
    { token: TOKEN, pdf_ditahan: false },
  ]);
  assert.deepEqual(r, { jumlahPdf: 2, jumlahPdfDitahan: 0 });
});

test("bolehBagikan dan bolehPdf", () => {
  assert.equal(bolehBagikan({ token: TOKEN, aktif: true }), true);
  assert.equal(bolehBagikan({ token: null, aktif: true }), false);
  assert.equal(bolehBagikan({ token: TOKEN, aktif: false }), false);
  assert.equal(bolehBagikan({ token: "pendek", aktif: true }), false);
  assert.equal(bolehPdf({ token: TOKEN, aktif: true, pdf_ditahan: true }), false);
  assert.equal(bolehPdf({ token: TOKEN, aktif: true, pdf_ditahan: false }), true);
});

test("warnaNilai dari bendera nilai_tercapai (C8), tanpa ambang di komponen", () => {
  assert.equal(warnaNilai({ nilai_akhir_persen: 90, nilai_tercapai: true }), "hijau");
  assert.equal(warnaNilai({ nilai_akhir_persen: 90, nilai_tercapai: false }), "merah");
  assert.equal(warnaNilai({ nilai_akhir_persen: 10, nilai_tercapai: true }), "hijau");
  assert.equal(warnaNilai({ nilai_akhir_persen: null }), "abu");
});

test("lencanaSiswa: bisa lebih dari satu, urutan tetap, kode asing diabaikan", () => {
  assert.deepEqual(lencanaSiswa({ badge: ["belum_lengkap", "terbaik", "lain"] }), ["terbaik", "belum_lengkap"]);
  assert.deepEqual(lencanaSiswa({}), []);
});

test("pesanGalat tidak membocorkan pesan teknis", () => {
  assert.equal(pesanGalat({ message: "nir:tidak_berizin" }), "Anda tidak berwenang untuk aksi ini.");
  assert.match(pesanGalat({ code: "23514", message: "violates check" }), /\[NAMA_SISWA\]/);
  assert.equal(pesanGalat({ message: "relation x does not exist" }, "cadangan"), "cadangan");
});

test("teksAlasanTahan: kode mentah tidak pernah tampil, label template menang atas cadangan", () => {
  for (const kode of ["proporsi_dinilai", "tanpa_nilai_akhir", "manual"]) {
    const teks = teksAlasanTahan(kode, {});
    assert.ok(teks && !teks.includes(kode) && !teks.includes("_"), kode);
  }
  assert.equal(teksAlasanTahan("proporsi_dinilai", { alasan_tahan_proporsi_dinilai: "Indikator dinilai terlalu sedikit" }), "Indikator dinilai terlalu sedikit");
  assert.equal(teksAlasanTahan("proporsi_dinilai", { alasan_tahan_proporsi_dinilai: "  " }), "Terlalu sedikit indikator yang dinilai.");
  assert.equal(teksAlasanTahan(null), null);
  assert.equal(teksAlasanTahan("lain"), null);
  assert.equal(teksAlasanTahan("toString"), null);
});

test("pulihkanFokus: fokus kembali ke pemicu hanya bila fokus hilang dan pemicu masih terpasang", () => {
  const body = { nama: "body" };
  const buat = (terpasang = true) => {
    const el = { isConnected: terpasang, difokus: 0, focus() { this.difokus += 1; } };
    return el;
  };
  const pemicu = buat();
  assert.equal(pulihkanFokus(pemicu, { activeElement: body, body }), true);
  assert.equal(pemicu.difokus, 1);
  assert.equal(pulihkanFokus(pemicu, { activeElement: null, body }), true);
  // Fokus yang sudah dipindah ke tempat lain tidak direbut.
  const lain = buat();
  assert.equal(pulihkanFokus(pemicu, { activeElement: lain, body }), false);
  // Pemicu yang sudah lepas dari DOM, kosong, atau body tidak difokus.
  const lepas = buat(false);
  assert.equal(pulihkanFokus(lepas, { activeElement: body, body }), false);
  assert.equal(lepas.difokus, 0);
  assert.equal(pulihkanFokus(null, { activeElement: body, body }), false);
  assert.equal(pulihkanFokus(body, { activeElement: body, body }), false);
});

test("Dialog memulihkan fokus ke pemicu saat dilepas (bukan lewat close())", () => {
  const sumber = fs.readFileSync(path.join(import.meta.dirname, "Dialog.jsx"), "utf8");
  assert.match(sumber, /useState\(\(\) => \(typeof document === "undefined" \? null : document\.activeElement\)\)/);
  assert.match(sumber, /return \(\) => \{[^}]*pulihkanFokus\(pemicu, document\);/);
});

test("tombol aksi per baris punya nama aksesibel yang memuat nama siswa dan teks yang terlihat", () => {
  const sumber = fs.readFileSync(path.join(import.meta.dirname, "DashboardWalas.jsx"), "utf8");
  const sel = /function SelAksi[\s\S]*?\n}\n/.exec(sumber)[0];
  const daftar = [...sel.matchAll(/<Tombol\b[\s\S]*?<\/Tombol>/g)].map((m) => m[0]);
  assert.ok(daftar.length >= 4);
  for (const tag of daftar) assert.match(tag, /s\.nama/, tag);
});

test("periksaNama: spasi dirapikan, satu nama, 1 sampai 80 karakter", () => {
  assert.deepEqual(periksaNama("  Budi   Santoso, S.Pd. "), { ok: true, nama: "Budi Santoso, S.Pd." });
  for (const salah of ["", "   ", "A; B", "A & B", "<b>", "x".repeat(81)]) assert.equal(periksaNama(salah).ok, false, salah);
  assert.equal(periksaNama("x".repeat(80)).ok, true);
  assert.equal(periksaNama("Budi&Ani").ok, true);
});
