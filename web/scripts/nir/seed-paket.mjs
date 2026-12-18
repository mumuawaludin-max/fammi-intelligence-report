// SQL seed setup pertama dari "paket data" rapor karakter (laporan_karakter.json + csv/ +
// tindak_lanjut/), untuk sekolah dengan rubrik sendiri, termasuk sekolah dengan lebih dari satu
// rubrik (satu template dan satu periode per rubrik, panduan admin bagian 3a).
//
//   npm run nir:seed-paket -- --paket nir-data-lokal/<folder paket> --kode-akun <kode>
//     [--kode-bulan 2026-11] [--tanpa-gelar] [--batas-kb 250] [--versi-template 2]
//     [--sheet-tindak-lanjut <link Google Sheet>] [--riwayat nir-data-lokal/<folder paket bulan lalu>]
//
// --riwayat (tren perkembangan, 2026-12-18): menanam bulan SEBELUM periode terbit sekolah yang sama.
// Template dibentuk dari --paket (paket periode terbit, dengan argumen yang sama dengan seed-nya)
// sehingga identik dengan template di database; nilai siswa, label, dan CSV dari folder --riwayat.
// Tanpa 01-setup: template, pengaturan sekolah, dan master sudah ada. SQL menolak jalan bila
// template berbeda, bila tidak ada periode terbit template itu yang lebih baru, atau bila ada siswa
// yang belum tercatat sebagai murid (tautan orang tua tetap satu per anak).
//
// Paket satu lembaga dengan beberapa sekolah (`sekolah` berupa larik) memakai kode akun per sekolah:
// --kode-akun KB=kbashfiya,TK=tkashfiya. Dengan --sheet-tindak-lanjut, master tindak lanjut ditarik
// dari spreadsheet tim konten (tab dan Kelas dicari otomatis per rubrik) dan template mencatat tab
// serta saringan Kelasnya, sehingga tombol "Tarik dari Google Sheet" di CMS membaca tempat yang sama.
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
import { bandingkanDenganPaket, berkasCsvKelas, cocokkanTabRubrik, kelengkapanDariPaket, pecahPaketSekolah, periodeRubrik, sumberDariPaket, templateDariPaket } from "./paket.js";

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

/** "KB=kbashfiya,TK=tkashfiya" -> peta per id sekolah; satu kode tanpa "=" berlaku untuk semua. */
export function bacaKodeAkun(teks, idSekolah) {
  const t = String(teks ?? "").trim();
  if (!t.includes("=")) return Object.fromEntries(idSekolah.map((id) => [id ?? "", t]));
  const peta = Object.fromEntries(t.split(",").map((x) => x.split("=").map((y) => y.trim())));
  const kurang = idSekolah.filter((id) => !peta[id]);
  if (kurang.length) throw new Error(`--kode-akun belum menyebut sekolah ${kurang.join(", ")} (pakai ${idSekolah.map((id) => `${id}=<kode>`).join(",")}).`);
  return peta;
}

/** Id spreadsheet dari link Google Sheet atau berkas Drive (sama dengan idSheetDariTautan CMS). */
function idSheet(teks) {
  const t = String(teks ?? "").trim();
  const m = /\/(?:spreadsheets|file)\/d\/([A-Za-z0-9_-]+)/.exec(t) ?? /[?&]id=([A-Za-z0-9_-]+)/.exec(t);
  const id = m ? m[1] : t;
  if (!/^[A-Za-z0-9_-]{25,100}$/.test(id)) throw new Error("--sheet-tindak-lanjut bukan link Google Sheet yang dikenali.");
  return id;
}

async function unduhTabSheet(id) {
  const r = await fetch(`https://docs.google.com/spreadsheets/d/${id}/export?format=xlsx`, { redirect: "follow" });
  if (!r.ok) throw new Error(`Spreadsheet tindak lanjut tidak bisa diunduh (HTTP ${r.status}); pastikan dibagikan "Siapa saja yang memiliki link".`);
  const XLSX = await import("xlsx");
  const wb = XLSX.read(new Uint8Array(await r.arrayBuffer()), { type: "array" });
  return wb.SheetNames.map((nama) => ({ nama, baris: XLSX.utils.sheet_to_json(wb.Sheets[nama], { defval: null, raw: false }) }));
}

/** Peta label kelas -> isi CSV, dari kolom Kelas setiap CSV di folder csv/ paket. */
function csvPerKelasDariFolder(dirCsv) {
  const peta = {};
  for (const berkas of fs.readdirSync(dirCsv).filter((b) => b.toLowerCase().endsWith(".csv"))) {
    const teks = baca(dirCsv, berkas);
    for (const kelas of new Set(bacaCsv(teks).baris.map((b) => String(b.Kelas ?? "").trim()).filter(Boolean))) {
      if (peta[kelas]) throw new Error(`Kelas ${kelas} muncul di lebih dari satu CSV.`);
      peta[kelas] = teks;
    }
  }
  return peta;
}

/**
 * Nama berkas tindak lanjut satu rubrik di folder tindak_lanjut/ paket: "<id rubrik>.csv". Rubrik
 * tunggal (paket skema SMA) memakai satu-satunya CSV di folder itu, apa pun namanya ("TK_A-B.csv").
 */
function berkasTindakLanjut(dirPaket, rubrik) {
  const dir = path.join(dirPaket, "tindak_lanjut");
  if (fs.existsSync(path.join(dir, `${rubrik.id}.csv`)) || !rubrik.tunggal) return `${rubrik.id}.csv`;
  const csv = fs.readdirSync(dir).filter((b) => b.toLowerCase().endsWith(".csv"));
  if (csv.length !== 1) throw new Error(`Folder tindak_lanjut/ harus berisi tepat satu CSV untuk paket satu rubrik, ditemukan ${csv.length}.`);
  return csv[0];
}

function teksBacaRiwayat({ sekolah, rubrik }) {
  const daftar = rubrik.map((r, i) => `   ${String.fromCharCode(97 + i)}. Folder ${r.folder} (${r.sekolah}, periode ${r.kode}, "${r.label}"):\n${r.berkas.map((b) => `        ${b}`).join("\n")}`).join("\n");
  return `Seed RIWAYAT NIR ${sekolah} (bulan sebelum periode terbit, untuk tren perkembangan). BERISI DATA SISWA:
jangan di-commit, jangan dibagikan, hapus sesudah dipakai.

Prasyarat: migration 20261218100000 sudah jalan, periode terbit yang lebih baru untuk template yang
sama sudah ada, dan semua siswa sudah punya rapor terbit (murid dipakai ulang lewat nama).

1. Buka Supabase > SQL Editor. Jalankan berkas berikut BERURUTAN, folder demi folder (tidak ada 01-setup):
${daftar}
2. Sesudah tiap 04-tutup-draf.sql, cocokkan angka hasilnya dengan baris "Angka acuan" di berkas itu.
3. Admin CMS > Rapor Karakter (NIR) > Penarikan Periode: periksa pratinjau, lalu Terbitkan satu per
   satu. Akun wali kelas sudah ada; terbit hanya mengikat kelas ke akunnya.
4. Admin CMS > Rapor Karakter (NIR) > Sekolah: nyalakan "Tren perkembangan".
`;
}

function teksBacaPaket({ sekolah, kodeAkun, rubrik }) {
  const daftar = rubrik.map((r, i) => `   ${String.fromCharCode(97 + i)}. Folder ${r.folder} (${r.sekolah}, periode ${r.kode}, "${r.label}"):\n${r.berkas.map((b) => `        ${b}`).join("\n")}`).join("\n");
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
  const tautanSheet = nilai("--sheet-tindak-lanjut");
  const versiTemplate = nilai("--versi-template") ? Number(nilai("--versi-template")) : 1;
  if (!Number.isInteger(versiTemplate) || versiTemplate < 1) throw new Error("--versi-template harus bilangan bulat 1 atau lebih.");
  const batasBerkas = nilai("--batas-kb") ? Number(nilai("--batas-kb")) * 1000 : undefined;
  const dirRiwayat = nilai("--riwayat") ? path.resolve(DIR_WEB, nilai("--riwayat")) : null;
  if (dirRiwayat && (!path.relative(DIR_LOKAL, dirRiwayat) || path.relative(DIR_LOKAL, dirRiwayat).startsWith(".."))) {
    throw new Error("Folder --riwayat wajib di dalam web/nir-data-lokal/ (gitignored), karena berisi nama siswa.");
  }

  const paketLembaga = JSON.parse(baca(dirPaket, "laporan_karakter.json"));
  // Mode riwayat: paket data dari folder bulan lalu; --paket hanya sumber template.
  const paketData = dirRiwayat ? JSON.parse(baca(dirRiwayat, "laporan_karakter.json")) : paketLembaga;
  const kodeBulan = nilai("--kode-bulan") ?? kodeBulanDariLabel(paketData.periode);
  if (!kodeBulan) throw new Error(`Periode paket "${paketData.periode}" tidak terbaca; isi --kode-bulan TTTT-BB.`);
  if (dirRiwayat && kodeBulan >= kodeBulanDariLabel(paketLembaga.periode)) throw new Error("Bulan --riwayat wajib lebih lama dari bulan --paket.");
  const dasar = JSON.parse(baca(DIR_WEB, "src", "pages", "nir", "lib", "__fixtures__", "template-telkom.json"));
  const sekolahPaket = pecahPaketSekolah(paketLembaga);
  const sekolahData = dirRiwayat ? pecahPaketSekolah(paketData) : sekolahPaket;
  const petaKodeAkun = bacaKodeAkun(kodeAkun, sekolahPaket.map((x) => x.id));
  const tabSheet = tautanSheet ? await unduhTabSheet(idSheet(tautanSheet)) : null;
  // Kolom sheet tim konten sama dengan template Telkom (Indikator, Rubrik, Tindak Lanjut 1-3, awalan "Tahap n:").
  const cfgSheet = dasar.sumber.tindak_lanjut;
  const dirCsv = path.join(dirPaket, "csv");
  const csvSemua = csvPerKelasDariFolder(dirCsv);
  // Judul kolom template dari CSV --paket; isi siswa dari CSV --riwayat (judul wajib sama).
  const dirCsvData = dirRiwayat ? path.join(dirRiwayat, "csv") : dirCsv;
  const csvData = dirRiwayat ? csvPerKelasDariFolder(dirCsvData) : csvSemua;

  const { fontPaket, masukanEkstrem } = await import("../../src/pages/nir/pdf/__uji__/bantuPdf.js");
  const { susunPdf } = await import("../../src/pages/nir/pdf/gambarPdf.js");
  const font = fontPaket();
  if (!font) throw new Error("Paket @fontsource/google-sans-flex belum terpasang; jalankan npm install.");

  const keluaran = [];
  for (const { id: idSekolah, paket } of sekolahPaket) {
    const akun = petaKodeAkun[idSekolah ?? ""];
    const paketIsi = sekolahData.find((x) => x.id === idSekolah)?.paket;
    if (!paketIsi) throw new Error(`Sekolah ${idSekolah} tidak ada di paket --riwayat.`);
    const kelasBawaan = kelengkapanDariPaket(paket).kelas.map((k) => (tanpaGelar ? { ...k, wali_kelas: hapusGelar(k.wali_kelas) } : k));
    for (const [i, rubrik] of paket.kelompok_rubrik.entries()) {
      const csvPerKelas = Object.fromEntries(rubrik.kelas.map((k) => {
        const teks = csvSemua[k] ?? (fs.existsSync(path.join(dirCsv, berkasCsvKelas(k))) ? baca(dirCsv, berkasCsvKelas(k)) : null);
        if (teks == null) throw new Error(`CSV kelas ${k} tidak ditemukan di folder csv/.`);
        return [k, teks];
      }));
      const judulCsv = Object.fromEntries(Object.entries(csvPerKelas).map(([k, teks]) => [k, bacaCsv(teks).judul]));
      let template = templateDariPaket({ paket, rubrik, dasar, kodeAkun: akun, judulCsv, versi: versiTemplate });
      let master;
      if (tabSheet) {
        const { sheet, kelas } = cocokkanTabRubrik(tabSheet, template, cfgSheet, "Kelas", paket.sekolah);
        const cfg = { ...structuredClone(cfgSheet), sheet, saring: { kolom: "Kelas", nilai: kelas } };
        template = templateDariPaket({ paket, rubrik, dasar, kodeAkun: akun, judulCsv, versi: versiTemplate, tindakLanjut: cfg });
        master = bacaMasterTindakLanjut(tabSheet.find((x) => x.nama === sheet).baris, template);
      } else {
        master = bacaMasterTindakLanjut(bacaCsv(baca(dirPaket, "tindak_lanjut", berkasTindakLanjut(dirPaket, rubrik))).baris, template);
      }
      const rubrikIsi = paketIsi.kelompok_rubrik.find((r) => r.id === rubrik.id);
      if (!rubrikIsi || JSON.stringify(rubrikIsi.rubrik) !== JSON.stringify(rubrik.rubrik)) throw new Error(`Rubrik ${rubrik.id} di paket --riwayat berbeda dengan paket --paket.`);
      const csvIsi = dirRiwayat
        ? Object.fromEntries(rubrik.kelas.map((k) => {
          const teks = csvData[k];
          if (teks == null) throw new Error(`CSV kelas ${k} tidak ditemukan di folder csv/ paket --riwayat.`);
          if (bacaCsv(teks).judul.join() !== judulCsv[k].join()) throw new Error(`Judul kolom CSV kelas ${k} di --riwayat berbeda dengan --paket.`);
          return [k, teks];
        }))
        : csvPerKelas;
      const sumber = sumberDariPaket(paketIsi, rubrikIsi, csvIsi);
      const { kode, label } = periodeRubrik(paketIsi, rubrikIsi, kodeBulan);
      const bahan = siapkanSeed({ template, sumber, master, sekolahNama: paket.sekolah, label, tanpaGelar });

      const banding = bandingkanDenganPaket(bahan.dataset, paketIsi, rubrikIsi);
      if (Object.keys(banding.selisih).length) throw new Error(`Rubrik ${rubrik.id}: angka mesin beda dengan paket ${JSON.stringify(banding.selisih)}.`);
      const { luber } = await susunPdf(masukanEkstrem(template), { font, logoContoh: true });
      if (luber.length) throw new Error(`Rubrik ${rubrik.id}: uji teks terpanjang gagal (${luber.join(", ")}).`);

      const berkas = susunSeed(bahan, { sekolahNama: paket.sekolah, kodeAkun: akun, kode, kelasBawaan, aturTemplateBawaan: i === 0, riwayat: !!dirRiwayat, ...(batasBerkas ? { batasBerkas } : {}) })
        .filter((b) => !b.nama.startsWith("05-"));
      const folder = `${String(keluaran.length + 1).padStart(2, "0")}-${template.kode}`;
      keluaran.push({ folder, kode, label, berkas, bahan, banding, template, sekolah: paket.sekolah, kodeAkun: akun, sumberTl: template.sumber.tindak_lanjut });
    }
  }

  const dirSeed = path.join(dirRiwayat ?? dirPaket, "seed");
  fs.rmSync(dirSeed, { recursive: true, force: true });
  for (const k of keluaran) {
    fs.mkdirSync(path.join(dirSeed, k.folder), { recursive: true });
    for (const b of k.berkas) fs.writeFileSync(path.join(dirSeed, k.folder, b.nama), b.isi, "utf8");
  }
  fs.writeFileSync(path.join(dirSeed, "00-BACA.txt"), (dirRiwayat ? teksBacaRiwayat : teksBacaPaket)({
    sekolah: [...new Set(keluaran.map((k) => k.sekolah))].join(" dan "),
    kodeAkun: [...new Set(keluaran.map((k) => k.kodeAkun))].join(" atau "),
    rubrik: keluaran.map((k) => ({ folder: k.folder, sekolah: k.sekolah, kode: k.kode, label: k.label, berkas: k.berkas.map((b) => b.nama) })),
  }), "utf8");

  for (const k of keluaran) {
    const p = k.bahan.dataset.periode;
    console.log(`${k.folder}: ${k.sekolah}, template ${k.template.kode} v${k.template.versi}, periode ${k.kode} "${k.label}"`);
    if (k.sumberTl.saring) console.log(`  tindak lanjut: tab "${k.sumberTl.sheet}", Kelas "${k.sumberTl.saring.nilai}"`);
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
