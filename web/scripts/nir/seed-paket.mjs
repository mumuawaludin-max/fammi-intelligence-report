// SQL seed setup pertama dari "paket data" rapor karakter (laporan_karakter.json + csv/ +
// tindak_lanjut/), untuk sekolah dengan rubrik sendiri, termasuk sekolah dengan lebih dari satu
// rubrik (satu template dan satu periode per rubrik, panduan admin bagian 3a).
//
//   npm run nir:seed-paket -- --paket nir-data-lokal/<folder paket> --kode-akun <kode>
//     [--kode-bulan 2026-11] [--tanpa-gelar] [--batas-kb 250] [--versi-template 2]
//
// Paket berisi nama siswa: hanya boleh di web/nir-data-lokal/ (gitignored). Keluaran di
// <paket>/seed/<nn-rubrik>/ dengan berkas 01 sampai 04 yang sama dengan nir:seed-sql (runbook 7b),
// dijalankan per rubrik berurutan. Sebelum menulis, angka mesin NIR dicocokkan dengan angka paket
// per siswa, master tindak lanjut dibaca seperti unggahan CMS, dan uji teks terpanjang dijalankan;
// satu selisih saja membuat skrip berhenti.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bacaCsv } from "../../src/pages/nir/lib/csv.js";
import { bacaMasterTindakLanjut } from "../../src/pages/nir/lib/sumber.js";
import { hapusGelar } from "../../src/pages/nir/lib/teks.js";
import { siapkanSeed, susunSeed } from "./seed-sql.mjs";
import { bandingkanDenganPaket, berkasCsvKelas, kelengkapanDariPaket, periodeRubrik, sumberDariPaket, templateDariPaket } from "./paket.js";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const DIR_WEB = path.resolve(DIR, "..", "..");
const DIR_LOKAL = path.join(DIR_WEB, "nir-data-lokal");
const BULAN = ["januari", "februari", "maret", "april", "mei", "juni", "juli", "agustus", "september", "oktober", "november", "desember"];

/** "November 2026" -> "2026-11". */
export function kodeBulanDariLabel(label) {
  const m = /^\s*([A-Za-z]+)\s+(\d{4})\s*$/.exec(String(label ?? ""));
  const b = m ? BULAN.indexOf(m[1].toLowerCase()) : -1;
  return b >= 0 ? `${m[2]}-${String(b + 1).padStart(2, "0")}` : null;
}

const baca = (...p) => fs.readFileSync(path.join(...p), "utf8").replace(/^﻿/, "");

function teksBacaPaket({ sekolah, kodeAkun, rubrik }) {
  const daftar = rubrik.map((r, i) => `   ${String.fromCharCode(97 + i)}. Folder ${r.folder} (periode ${r.kode}, "${r.label}"):\n${r.berkas.map((b) => `        ${b}`).join("\n")}`).join("\n");
  return `Seed NIR ${sekolah}. BERISI DATA SISWA: jangan di-commit, jangan dibagikan, hapus sesudah dipakai.

Prasyarat: migration NIR sudah jalan, sekolah sudah ada di Admin CMS > Sekolah & Modul.
Jalankan SEMUA folder sampai 04-tutup-draf.sql sebelum menerbitkan periode mana pun: seed menolak
jalan bila sekolah sudah punya periode terbit.

1. Buka Supabase > SQL Editor. Jalankan berkas berikut BERURUTAN, folder demi folder. Untuk tiap
   berkas: buka di editor teks, salin seluruh isi, tempel, tekan Run, pastikan tanpa galat.
${daftar}
2. Sesudah 01-setup.sql folder pertama, unggah logo sekolah di Admin CMS > Rapor Karakter (NIR) >
   Sekolah bila kolom ada_logo masih false. 02-draf-mulai.sql menolak jalan tanpa logo.
3. Sesudah tiap 04-tutup-draf.sql, cocokkan angka hasilnya dengan baris "Angka acuan" di berkas itu.
4. Admin CMS > Rapor Karakter (NIR) > Penarikan Periode: ${rubrik.length} periode berstatus Draf. Periksa
   pratinjau, jalankan V5 runbook, lalu Terbitkan satu per satu: CMS membuat akun wali kelas
   (username ${kodeAkun}.<nama>, PIN 6 angka) dan Excel username dan PIN diunduh sekali.

Bila 01-setup.sql meminta p_school_id: isi id sekolah dari Admin CMS > Sekolah & Modul di baris
atas berkas itu, untuk SEMUA folder.

Data paket berubah sesudah seed lama dijalankan: Tarik terbit dulu bila periodenya sudah terbit, lalu
jalankan seed baru ini seperti di atas. Murid yang sudah tercatat dipakai ulang lewat nama, jadi
tautan orang tua tetap. Bila 01-setup.sql menolak karena template sudah ada dengan isi berbeda, buat
ulang seed dengan --versi-template sesuai angka di pesan galat (runbook 7e).
`;
}

async function jalankanCli() {
  const argv = process.argv.slice(2);
  const nilai = (nama) => { const i = argv.indexOf(nama); return i >= 0 ? argv[i + 1] : undefined; };
  const dirPaket = nilai("--paket") ? path.resolve(DIR_WEB, nilai("--paket")) : null;
  const kodeAkun = nilai("--kode-akun");
  if (!dirPaket || !kodeAkun) throw new Error("Pakai: npm run nir:seed-paket -- --paket nir-data-lokal/<folder> --kode-akun <kode>");
  if (!path.relative(DIR_LOKAL, dirPaket) || path.relative(DIR_LOKAL, dirPaket).startsWith("..")) {
    throw new Error("Folder paket wajib di dalam web/nir-data-lokal/ (gitignored), karena berisi nama siswa.");
  }
  const tanpaGelar = argv.includes("--tanpa-gelar");
  const versiTemplate = nilai("--versi-template") ? Number(nilai("--versi-template")) : 1;
  if (!Number.isInteger(versiTemplate) || versiTemplate < 1) throw new Error("--versi-template harus bilangan bulat 1 atau lebih.");
  const batasBerkas = nilai("--batas-kb") ? Number(nilai("--batas-kb")) * 1000 : undefined;

  const paket = JSON.parse(baca(dirPaket, "laporan_karakter.json"));
  const kodeBulan = nilai("--kode-bulan") ?? kodeBulanDariLabel(paket.periode);
  if (!kodeBulan) throw new Error(`Periode paket "${paket.periode}" tidak terbaca; isi --kode-bulan TTTT-BB.`);
  const dasar = JSON.parse(baca(DIR_WEB, "src", "pages", "nir", "lib", "__fixtures__", "template-telkom.json"));
  const kelasBawaan = kelengkapanDariPaket(paket).kelas.map((k) => (tanpaGelar ? { ...k, wali_kelas: hapusGelar(k.wali_kelas) } : k));

  const { fontPaket, masukanEkstrem } = await import("../../src/pages/nir/pdf/__uji__/bantuPdf.js");
  const { susunPdf } = await import("../../src/pages/nir/pdf/gambarPdf.js");
  const font = fontPaket();
  if (!font) throw new Error("Paket @fontsource/google-sans-flex belum terpasang; jalankan npm install.");

  const keluaran = [];
  for (const [i, rubrik] of paket.kelompok_rubrik.entries()) {
    const csvPerKelas = Object.fromEntries(rubrik.kelas.map((k) => [k, baca(dirPaket, "csv", berkasCsvKelas(k))]));
    const judulCsv = Object.fromEntries(Object.entries(csvPerKelas).map(([k, teks]) => [k, bacaCsv(teks).judul]));
    const template = templateDariPaket({ paket, rubrik, dasar, kodeAkun, judulCsv, versi: versiTemplate });
    const sumber = sumberDariPaket(paket, rubrik, csvPerKelas);
    const master = bacaMasterTindakLanjut(bacaCsv(baca(dirPaket, "tindak_lanjut", `${rubrik.id}.csv`)).baris, template);
    const { kode, label } = periodeRubrik(paket, rubrik, kodeBulan);
    const bahan = siapkanSeed({ template, sumber, master, sekolahNama: paket.sekolah, label, tanpaGelar });

    const banding = bandingkanDenganPaket(bahan.dataset, paket, rubrik);
    if (Object.keys(banding.selisih).length) throw new Error(`Rubrik ${rubrik.id}: angka mesin beda dengan paket ${JSON.stringify(banding.selisih)}.`);
    const { luber } = await susunPdf(masukanEkstrem(template), { font, logoContoh: true });
    if (luber.length) throw new Error(`Rubrik ${rubrik.id}: uji teks terpanjang gagal (${luber.join(", ")}).`);

    const berkas = susunSeed(bahan, { sekolahNama: paket.sekolah, kodeAkun, kode, kelasBawaan, aturTemplateBawaan: i === 0, ...(batasBerkas ? { batasBerkas } : {}) })
      .filter((b) => !b.nama.startsWith("05-"));
    const folder = `${String(i + 1).padStart(2, "0")}-${template.kode}`;
    keluaran.push({ folder, kode, label, berkas, bahan, banding, template });
  }

  const dirSeed = path.join(dirPaket, "seed");
  fs.rmSync(dirSeed, { recursive: true, force: true });
  for (const k of keluaran) {
    fs.mkdirSync(path.join(dirSeed, k.folder), { recursive: true });
    for (const b of k.berkas) fs.writeFileSync(path.join(dirSeed, k.folder, b.nama), b.isi, "utf8");
  }
  fs.writeFileSync(path.join(dirSeed, "00-BACA.txt"), teksBacaPaket({
    sekolah: paket.sekolah, kodeAkun, rubrik: keluaran.map((k) => ({ folder: k.folder, kode: k.kode, label: k.label, berkas: k.berkas.map((b) => b.nama) })),
  }), "utf8");

  for (const k of keluaran) {
    const p = k.bahan.dataset.periode;
    console.log(`${k.folder}: template ${k.template.kode} v${k.template.versi}, periode ${k.kode} "${k.label}"`);
    console.log(`  siswa ${p.jumlah_siswa} (cocok paket ${k.banding.cocok}), kelas ${p.jumlah_kelas}, Terbaik ${p.jumlah_terbaik}, Perlu Perhatian ${p.jumlah_perlu_perhatian}, Belum Lengkap ${p.jumlah_belum_lengkap}, PDF ditahan ${p.jumlah_pdf_ditahan}, master ${k.bahan.master.length} kunci`);
    for (const b of k.berkas) console.log(`    ${b.nama}  ${(Buffer.byteLength(b.isi) / 1024).toFixed(0)} KB`);
  }
  console.log(`Ditulis ke ${path.relative(process.cwd(), dirSeed)}. Baca 00-BACA.txt untuk urutannya.`);
}

const jalanLangsung = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (jalanLangsung) {
  jalankanCli().catch((e) => {
    console.error(e?.message ?? e);
    process.exit(1);
  });
}
