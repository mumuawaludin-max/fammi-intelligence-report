// Uji hitungan Rapor Yayasan Assa'adah terhadap berkas asli sekolah. Berkasnya hanya ada di
// web/assaadah-data-lokal/ (gitignored), jadi uji ini dilewati bila berkas tidak ada (mis. di CI).
// Angka yang dikunci di sini sama dengan Checklist bagian 7 PANDUAN_PENGOLAHAN_DATA.md (pemilik produk,
// 2026-12-10) dan sudah dicocokkan dengan port skrip acuan hitung_laporan_yayasan.py.

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";
import { hitungRapor, desimal, persen, nadaDari, bulat } from "./hitung-rapor.mjs";
import { periksaLaporan, semuaTeks } from "../../src/pages/assaadah/raporAturan.js";

XLSX.set_fs(fs);
const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assaadah-data-lokal");
const tk = path.join(folder, "tk.xlsx");
const sd = path.join(folder, "sd.xlsx");
const ada = fs.existsSync(tk) && fs.existsSync(sd);

test("alat format: koma desimal, pembulatan setengah ke atas, nada", () => {
  assert.equal(desimal(73.403846), "73,4");
  assert.equal(desimal(88.45), "88,5");
  assert.equal(persen(82.45), "82%");
  assert.equal(persen(32.5), "33%");
  assert.equal(bulat(94.84), 95);
  assert.deepEqual([nadaDari(85), nadaDari(84.9), nadaDari(75), nadaDari(74.9)], ["aman", "perhatian", "perhatian", "bahaya"]);
});

test("rapor asli: angka kunci sesuai berkas sekolah", { skip: !ada && "berkas asli tidak ada" }, () => {
  const { data, audit } = hitungRapor(XLSX.readFile(tk, { cellFormula: true }), XLSX.readFile(sd, { cellFormula: true }));
  const h = data.halaman;
  assert.equal(data.contoh, false);
  assert.deepEqual(periksaLaporan(data), []);

  // TK
  assert.equal(audit.tk.siswa.length, 13);
  assert.deepEqual(audit.tk.indPerElemen, { NAB: 46, JD: 62, LS: 52 });
  assert.deepEqual(audit.tk.sebaranSmt, { M: 2080, PB: 0, TM: 0, kosong: 0 });
  assert.equal(audit.tk.dayaSerapTerisi, 0);
  assert.equal(audit.tk.tanpaKode.length, 2);
  assert.deepEqual([audit.tk.siswaDoa, audit.tk.siswaIbadah, audit.tk.indikatorBelumMuncul], [13, 13, 0]);
  assert.deepEqual(audit.tk.porsiElemen, { JD: 39, LS: 32, NAB: 29 });
  assert.deepEqual(h["karakter-tk"].kpi.map((k) => k.nilai), ["100%", "160", "2.080"]);
  // TK hanya rekap semester: tidak ada teks yang merujuk sheet pekanan atau bulanan.
  assert.ok(!/Juli|RKP|rekap pekanan|sheet \\"rekap bulanan/i.test(JSON.stringify(data)), "TK memakai sheet selain rekap semester");
  assert.deepEqual(h.unit.panel[1].baris.map((b) => b.nilai), [27, 21, 4, 3]);

  // SD akademik
  assert.equal(audit.sd.siswa.length, 26);
  assert.equal(h.ringkasan.kpi[1].nilai, "90,1");
  assert.equal(h.ringkasan.kpi[1].chip.teks, "Harian 90,8 · Ujian 88,5");
  assert.equal(desimal(audit.sd.mapel.find((m) => m.nama === "PAI").harian), "93,2");
  const ipas = audit.sd.mapel.find((m) => m.nama === "IPAS");
  assert.equal(desimal(ipas.ujian), "73,4");
  assert.equal(desimal(ipas.harian), "92,3");
  assert.equal(ipas.siswaUjianDiBawah75, 15);
  // Cocok dengan "Rata-rata Kelas" yang dihitung Excel sendiri di berkas: PAI I38, J38, K38.
  const pai = audit.sd.mapel.find((m) => m.nama === "PAI");
  assert.equal(bulat(pai.ujian, 3), bulat((82.38461538 + 97.57692308 + 86.65384615) / 3, 3));

  // SD rumah
  assert.equal(audit.sd.hariJuni, 6);
  assert.equal(persen(audit.sd.kebiasaan.persen), "84%");
  assert.deepEqual(h["karakter-sd"].panel[0].kolom.map((k) => k.teks), ["83", "84", "83", "80", "85", "84", "88"]);
  assert.deepEqual(audit.sd.kebiasaan.keluarga, { Desember: 20, Januari: 25, Februari: 22, Maret: 26, April: 24, Mei: 26, Juni: 26 });
  assert.equal(persen(audit.sd.ibadah.wajib), "95%");
  assert.equal(persen(audit.sd.ibadah.duha), "84%");
  assert.deepEqual(h.keluarga.keluarga.bulanan[0].sel.map((c) => c.teks), ["94%", "96%", "96%", "95%", "94%", "94%", "96%"]);
  assert.equal(audit.sd.ibadah.wajibSiswa.filter((x) => x >= 95).length, 20);
  assert.deepEqual(
    h["karakter-sd"].panel[1].baris.map((b) => [b.teks, b.chip.teks]),
    [["98%", "Des→Jun +2"], ["97%", "Des→Jun +3"], ["71%", "Des→Jun +7"], ["56%", "Des→Jun +15"]],
  );
  assert.deepEqual(h.keluarga.keluarga.bulanan[1].sel.map((c) => c.teks), ["78%", "86%", "86%", "73%", "87%", "83%", "93%"]);

  // SD BPI dan siswa perlu perhatian
  assert.deepEqual(audit.sd.bpi.sikap, { pos: 143, tot: 156 });
  assert.equal(audit.sd.bpi.lulus6, 21);
  assert.equal(audit.sd.bpi.juz30, 26);
  assert.deepEqual(audit.sd.bpi.khatam, { "1 kali": 12, "2 kali": 1, "3 kali": 5, "Lebih dari 3 kali": 8 });
  assert.equal(audit.sd.perhatian.length, 3);
  assert.ok(audit.sd.perhatian.every((x) => x.mapel.length >= 2));
  assert.equal(h.ringkasan.kpi[2].chip.teks, "TK 0 · SD 3");

  // Mutu data
  assert.equal(audit.catatan.filter((c) => c.jenis === "nilai-ganjil").length, 1);
  assert.equal(audit.catatan.filter((c) => c.jenis === "lebih-hari").length, 10);
  assert.equal(audit.catatan.filter((c) => c.jenis === "baris-tanpa-nama").length, 3);
});

test("rapor asli: tiap kartu punya cara hitung dan sumber, teks bersih, tanpa nama siswa", { skip: !ada && "berkas asli tidak ada" }, () => {
  const { data, audit } = hitungRapor(XLSX.readFile(tk, { cellFormula: true }), XLSX.readFile(sd, { cellFormula: true }));
  const kurang = [];
  const cek = (info, letak) => {
    if (!info?.cara || !info?.sumber) kurang.push(letak);
  };
  for (const [id, hal] of Object.entries(data.halaman)) {
    if (hal.tata === "keluarga") {
      const k = hal.keluarga;
      cek(k.info, `${id} grafik`);
      k.sorotan.forEach((s, i) => cek(s.info, `${id} sorotan ${i + 1}`));
      cek(k.infoBulanan, `${id} bulanan`);
      cek(k.catatan.info, `${id} catatan`);
      continue;
    }
    hal.kpi.forEach((k, i) => cek(k.info, `${id} kpi ${i + 1}`));
    cek(hal.temuan.info, `${id} temuan`);
    hal.panel.forEach((p, i) => cek(p.info, `${id} panel ${i + 1}`));
  }
  assert.deepEqual(kurang, []);

  const teks = semuaTeks(data).join("\n");
  assert.ok(!teks.includes("—"), "em-dash");
  for (const k of ["sangat penting", "perlu dicatat", "pada dasarnya", "merupakan", "terdapat", "komprehensif"]) assert.ok(!teks.toLowerCase().includes(k), k);
  for (const nama of [...audit.sd.siswa, ...audit.tk.siswa]) assert.ok(!teks.includes(nama), `nama siswa bocor: ${nama}`);
});
