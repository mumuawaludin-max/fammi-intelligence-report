// Hitung Rapor Yayasan Islam Assa'adah dari dua berkas sekolah (xlsx), lalu tulis:
//   web/assaadah-data-lokal/rapor-assaadah.json        dataset rapor (bentuk sama dengan raporContoh.js)
//   web/assaadah-data-lokal/rapor-assaadah.audit.json  angka antara per siswa, BERISI NAMA SISWA
//
// Folder assaadah-data-lokal/ ada di .gitignore. Dataset rapor sendiri tidak memuat nama siswa, tapi
// tetap data asli satu yayasan: hanya dibaca aplikasi saat `npm run dev` (?preview=rapor-assaadah&data=asli).
//
// Pemakaian (dari folder web/):
//   npm run assaadah:hitung -- --tk assaadah-data-lokal/tk.xlsx --sd assaadah-data-lokal/sd.xlsx
//
// Aturan mengikuti PANDUAN_PENGOLAHAN_DATA.md dari pemilik produk (2026-12-10); semua juga tertulis di
// tombol (i) tiap kartu:
//   - TK hanya memakai sheet "rekap semester" (satu periode, Desember 2026). Skala: 3 = Muncul (M),
//     2 = Perlu Berlatih (PB), 1 = Tidak Muncul (TM). Sheet harian, pekanan, dan bulanan tidak dipakai.
//   - Nilai SD di bawah 20 dianggap salah ketik dan dibuang (saat ini hanya PAI C19 = 9), tetap dicatat.
//   - Rata-rata bertingkat: nilai per siswa dulu, baru rata-rata kelas. Nilai SDIT = rata-rata siswa dari
//     rata-rata 11 mapelnya; harian/ujian mapel = rata-rata siswa.
//   - Ibadah dan kebiasaan: tiap isian (siswa x kolom x bulan) diubah jadi persen hari, lalu angka gabungan
//     = rata-rata persen semua isian. Pembagi = hari kalender; Juni = nilai tertinggi yang tercatat (6 hari).
//   - Nilai yang melebihi jumlah hari bulannya dipotong ke jumlah hari itu dan dicatat sebagai temuan mutu data.
//   - Perubahan kebiasaan = persen Juni (dibulatkan) dikurangi persen Desember (dibulatkan).
//   - Siswa SD perlu perhatian = rata-rata ujian di bawah 75 pada dua mapel atau lebih (ambang asumsi).
//   - Pembulatan setengah ke atas, sekali di langkah terakhir.
//   - Nada: >= 85 aman, 75 sampai < 85 perhatian, < 75 bahaya (berlaku untuk nilai dan persentase).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as XLSX from "xlsx";

XLSX.set_fs(fs);

// ── Alat format ───────────────────────────────────────────────────────────────────────────────

export const bulat = (x, d = 0) => {
  const f = 10 ** d;
  return Math.round((x + Number.EPSILON) * f) / f;
};
export const desimal = (x, d = 1) => bulat(x, d).toFixed(d).replace(".", ",");
export const persen = (x) => `${bulat(x)}%`;
export const ribuan = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
export const nadaDari = (x) => (x >= 85 ? "aman" : x >= 75 ? "perhatian" : "bahaya");
const rasio = (o) => (o.d ? (100 * o.n) / o.d : null);
const rata = (a) => a.reduce((x, y) => x + y, 0) / a.length;
const tanda = (x) => (x > 0 ? `+${desimal(x)}` : x < 0 ? `−${desimal(-x)}` : "0,0");
const tandaPoin = (x) => (x > 0 ? `+${x}` : x < 0 ? `−${-x}` : "0");
/** Tambah satu isian hari ke akumulator rata-rata persen: n = jumlah pecahan hari, d = jumlah isian. */
const tambahHari = (o, x, h) => {
  o.n += x / h;
  o.d += 1;
};

// ── TK ────────────────────────────────────────────────────────────────────────────────────────

const ELEMEN = {
  "NILAI AGAMA DAN BUDI PEKERTI": { id: "NAB", label: "Nilai Agama dan Budi Pekerti" },
  "JATI DIRI": { id: "JD", label: "Jati Diri" },
  "DASAR-DASAR LITERASI DAN STEAM": { id: "LS", label: "Literasi dan STEAM" },
};

// Nama pendek capaian, urut seperti di berkas. Teks lengkapnya dibaca dari berkas dan dicocokkan awalannya.
const CAPAIAN_PENDEK = {
  NAB1: ["Anak percaya kepada Tuhan", "Mengenal Ajaran Agama"],
  NAB2: ["Anak menghargai diri sendiri", "Merawat Diri dan Bersyukur"],
  NAB3: ["Anak berperan aktif menghargai sesama", "Menghargai Sesama"],
  NAB4: ["Anak berperan aktif menghargai alam", "Menghargai Alam"],
  JD1: ["Anak menampilkan dirinya", "Mengelola Emosi"],
  JD2: ["Anak menyatakan identitas", "Identitas Diri"],
  JD3: ["Anak mengenal dan memiliki perilaku positif", "Perilaku Positif dan Peran Diri"],
  JD4: ["Anak berperan aktif menggunakan fungsi gerak", "Fungsi Gerak (Motorik)"],
  LS1: ["Anak menerima berbagai informasi", "Komunikasi dan Bahasa"],
  LS2: ["Anak menunjukkan minat, kegemaran", "Pra Membaca dan Menulis"],
  LS3: ["Anak menunjukkan kemampuan menyatakan hubungan", "Bilangan, Pola, dan Bentuk"],
  LS4: ["Anak menunjukkan kemampuan menyebutkan alasan", "Pemecahan Masalah"],
  LS5: ["Anak menunjukkan rasa ingin tahu", "Rasa Ingin Tahu dan Sains"],
  LS6: ["Anak menunjukkan kemampuan awal menggunakan", "Teknologi"],
  LS7: ["Anak berperan aktif dalam mengeksplorasi", "Seni"],
};

const NILAI_TK = { 3: "M", 2: "PB", 1: "TM" };

function sel(ws, r, c) {
  return ws[XLSX.utils.encode_cell({ r, c })]?.v;
}

/** Rekap semester TK: satu baris per indikator, kolom D..P = 13 siswa, Q = daya serap. */
export function bacaSemesterTk(wb) {
  const ws = wb.Sheets["rekap semester"];
  if (!ws) throw new Error("Sheet 'rekap semester' tidak ada di berkas TK");
  const rg = XLSX.utils.decode_range(ws["!ref"]);
  const siswa = [];
  for (let c = 3; c <= 15; c++) siswa.push(String(sel(ws, 7, c)).trim());
  if (siswa.some((n) => !n || n === "undefined")) throw new Error("Nama siswa TK di baris 8 tidak lengkap");

  let elemen = null;
  let capaian = null;
  const daftarCapaian = [];
  const indikator = [];
  const barisDayaSerap = [];
  const rumusDayaSerap = [];
  for (let r = 0; r <= rg.e.r; r++) {
    const a = sel(ws, r, 0);
    const b = sel(ws, r, 1);
    const c = sel(ws, r, 2);
    if (typeof a === "string" && ELEMEN[a.trim()]) {
      elemen = ELEMEN[a.trim()];
      continue;
    }
    if (typeof a === "number" && typeof b === "string" && b.length > 30) {
      const id = `${elemen.id}${a}`;
      const [awal, pendek] = CAPAIAN_PENDEK[id] ?? [];
      if (!awal || !b.trim().startsWith(awal)) throw new Error(`Capaian ${id} tidak cocok: "${b.slice(0, 60)}"`);
      capaian = { id, elemen: elemen.id, teks: b.trim(), pendek };
      daftarCapaian.push(capaian);
      continue;
    }
    if (b === "Daya Serap") {
      barisDayaSerap.push({ baris: r + 1, capaian: capaian.id, terisi: ws[XLSX.utils.encode_cell({ r, c: 16 })]?.v !== undefined });
      continue;
    }
    if (typeof c === "string" && c.trim().startsWith("Anak")) {
      const nilai = [];
      for (let k = 3; k <= 15; k++) nilai.push(sel(ws, r, k));
      const q = ws[XLSX.utils.encode_cell({ r, c: 16 })];
      if (q?.f) rumusDayaSerap.push({ baris: r + 1, rumus: q.f });
      indikator.push({ baris: r + 1, elemen: elemen.id, capaian: capaian.id, kode: b ?? null, teks: c.trim(), nilai });
    }
  }
  return { siswa, daftarCapaian, indikator, barisDayaSerap, rumusDayaSerap };
}

// ── SD ────────────────────────────────────────────────────────────────────────────────────────

// Klasifikasi kolom per mapel dari judul kolom baris 5. H = nilai harian (TP), U = ujian (ASAT/ASAS).
// Kolom rumus ("NILAI AKHIR RAPOR" B.Ing, "Nilai Akhir" B.Arab) dibuang karena turunan kolom lain.
export const MAPEL_SD = [
  { sheet: "PAI", nama: "PAI", H: "CDEFG", U: "IJK" },
  { sheet: "PP", nama: "Pendidikan Pancasila", H: "CDEFG", U: "LMN" },
  { sheet: "B.Ind.", nama: "Bahasa Indonesia", H: "CDEF", U: "HI" },
  { sheet: "MTK", nama: "Matematika", H: "CDEFGHIJ", U: "MN" },
  { sheet: "B.Ing", nama: "Bahasa Inggris", H: "CDE", U: "FG", buang: "H" },
  { sheet: "IPAS", nama: "IPAS", H: "CDEF", U: "GH" },
  { sheet: "TIK", nama: "Informatika", H: "CDEF", U: "" },
  { sheet: "Seni", nama: "Seni Rupa", H: "CDEF", U: "MN" },
  { sheet: "PJOK", nama: "PJOK", H: "CDEFG", U: "MN" },
  { sheet: "B. Arab", nama: "Bahasa Arab", H: "CDEF", U: "GH", buang: "I" },
  { sheet: "PLBJ", nama: "PLBJ", H: "CDEF", U: "MN", tanpaJudulUjian: true },
];

const HARI_BULAN = { Desember: 31, Januari: 31, Februari: 28, Maret: 31, April: 30, Mei: 31, Juni: 30 };
const SINGKAT = { Desember: "Des", Januari: "Jan", Februari: "Feb", Maret: "Mar", April: "Apr", Mei: "Mei", Juni: "Jun" };
const URUT_BULAN = ["Desember", "Januari", "Februari", "Maret", "April", "Mei", "Juni"];

function namaSiswaSd(wb) {
  const ws = wb.Sheets["Nama Siswa"];
  const nama = [];
  for (let r = 4; r <= 40; r++) {
    const v = ws[`B${r}`]?.v;
    if (v) nama.push(String(v).trim());
  }
  return nama;
}

/** Nilai di bawah ini dianggap salah ketik dan dibuang (panduan: PAI C19 = 9). */
export const NILAI_MIN_SAH = 20;
/** Ambang ujian untuk hitungan siswa (asumsi, bukan KKM/KKTP resmi). */
export const AMBANG_UJIAN = 75;

export function bacaMapelSd(wb, siswa, catat) {
  const hasil = [];
  // perSiswa[nama].mapel[mapel] = rata-rata semua nilai sah siswa di mapel itu; .ujianMapel = rata-rata ujiannya.
  const perSiswa = Object.fromEntries(siswa.map((n) => [n, { mapel: {}, ujianMapel: {} }]));
  for (const m of MAPEL_SD) {
    const ws = wb.Sheets[m.sheet];
    if (!ws) throw new Error(`Sheet mapel '${m.sheet}' tidak ada`);
    for (const k of m.U) {
      const judul = String(ws[`${k}5`]?.v ?? "");
      if (!m.tanpaJudulUjian && !/ASAT|ASAS/i.test(judul)) throw new Error(`${m.sheet} kolom ${k} dianggap ujian tapi judulnya "${judul}"`);
    }
    const harianSiswa = [];
    const ujianSiswa = [];
    let baris = 0;
    for (let r = 9; r <= 40; r++) {
      const nm = ws[`B${r}`]?.v;
      if (!nm) continue;
      const nama = String(nm).trim();
      if (!perSiswa[nama]) throw new Error(`${m.sheet} baris ${r}: "${nama}" tidak ada di daftar siswa`);
      baris++;
      const isi = { H: [], U: [] };
      for (const jenis of ["H", "U"]) {
        for (const k of m[jenis]) {
          const x = ws[`${k}${r}`]?.v;
          if (typeof x !== "number") throw new Error(`${m.sheet} ${k}${r} kosong atau bukan angka`);
          if (x < NILAI_MIN_SAH) {
            catat.push({ jenis: "nilai-ganjil", sd: true, teks: `${m.nama} kolom ${k} baris ${r} bernilai ${x}`, nama });
            continue;
          }
          isi[jenis].push(x);
        }
      }
      if (isi.H.length) harianSiswa.push(rata(isi.H));
      if (isi.U.length) {
        ujianSiswa.push(rata(isi.U));
        perSiswa[nama].ujianMapel[m.nama] = rata(isi.U);
      }
      perSiswa[nama].mapel[m.nama] = rata([...isi.H, ...isi.U]);
    }
    if (baris !== siswa.length) throw new Error(`${m.sheet} hanya ${baris} siswa`);
    const harian = rata(harianSiswa);
    const ujian = ujianSiswa.length ? rata(ujianSiswa) : null;
    hasil.push({
      nama: m.nama,
      jumlahTp: m.H.length,
      jumlahUjian: m.U.length,
      harian,
      ujian,
      selisih: ujian === null ? null : ujian - harian,
      siswaUjianDiBawah75: ujianSiswa.filter((x) => x < AMBANG_UJIAN).length,
    });
  }
  return { mapel: hasil, perSiswa };
}

/** Pembagi Juni: nilai tertinggi yang tercatat di sheet Juni (Ibadah dan Kebiasaan Baik). */
function hariJuni(wb) {
  let maks = 0;
  const ib = wb.Sheets.Ibadah;
  const rg = XLSX.utils.decode_range(ib["!ref"]);
  let bulan = null;
  for (let c = 2; c <= rg.e.c; c++) {
    bulan = sel(ib, 1, c) ?? bulan;
    if (bulan !== "Juni") continue;
    for (let r = 4; r <= 32; r++) if (sel(ib, r, 1) && typeof sel(ib, r, c) === "number") maks = Math.max(maks, sel(ib, r, c));
  }
  const kb = wb.Sheets["Kebiasaan Baik Juni"];
  for (let r = 4; r <= 32; r++) if (sel(kb, r, 1)) for (let c = 2; c <= 13; c++) if (typeof sel(kb, r, c) === "number") maks = Math.max(maks, sel(kb, r, c));
  return maks;
}

const SALAT = { subuh: "Subuh", "sholat duha": "Duha", dhuha: "Duha", "dzuhur & rowatib": "Dzuhur", ashar: "Ashar", magrib: "Magrib", isya: "Isya" };

export function bacaIbadahSd(wb, siswa, hari, catat) {
  const ws = wb.Sheets.Ibadah;
  const rg = XLSX.utils.decode_range(ws["!ref"]);
  const kolom = [];
  let bulan = null;
  for (let c = 2; c <= rg.e.c; c++) {
    bulan = sel(ws, 1, c) ?? bulan;
    if (!HARI_BULAN[bulan]) continue; // September/October kosong, "Jumlah Ibadah Genap" = rumus turunan
    const salat = SALAT[String(sel(ws, 2, c)).trim().toLowerCase()];
    if (!salat) throw new Error(`Kolom ibadah ${XLSX.utils.encode_col(c)} tidak dikenal`);
    kolom.push({ c, bulan, salat });
  }
  const perSalat = {};
  const perBulan = {};
  const perSiswa = {};
  const keluargaPerBulan = {};
  for (let r = 4; r <= 32; r++) {
    const nm = sel(ws, r, 1);
    if (!nm) {
      if (kolom.some((k) => sel(ws, r, k.c) !== undefined)) catat.push({ jenis: "baris-tanpa-nama", sd: true, teks: `Ibadah baris ${r + 1} berisi angka tanpa nama siswa` });
      continue;
    }
    const nama = String(nm).trim();
    perSiswa[nama] = { wajib: { n: 0, d: 0 }, duha: { n: 0, d: 0 } };
    for (const k of kolom) {
      let x = sel(ws, r, k.c);
      if (typeof x !== "number") continue;
      const h = hari[k.bulan];
      if (x > h) {
        catat.push({ jenis: "lebih-hari", sd: true, teks: `Ibadah ${k.bulan} ${k.salat} baris ${r + 1} = ${x} hari, padahal ${k.bulan} ${h} hari`, nama });
        x = h;
      }
      (keluargaPerBulan[k.bulan] ??= new Set()).add(nama);
      const jenis = k.salat === "Duha" ? "duha" : "wajib";
      tambahHari((perSalat[k.salat] ??= { n: 0, d: 0 }), x, h);
      tambahHari(((perBulan[k.bulan] ??= {})[jenis] ??= { n: 0, d: 0 }), x, h);
      tambahHari(perSiswa[nama][jenis], x, h);
    }
  }
  const tidakDikenal = Object.keys(perSiswa).filter((n) => !siswa.includes(n));
  if (tidakDikenal.length) throw new Error(`Nama di sheet Ibadah tidak ada di daftar siswa: ${tidakDikenal}`);
  // Rumus "Jumlah Ibadah Genap": tidak dipakai, tapi diperiksa supaya kesalahannya tercatat.
  const salahRumus = [];
  for (let c = 0; c <= rg.e.c; c++) {
    const f = ws[XLSX.utils.encode_cell({ r: 4, c })]?.f;
    if (f && /sum\(/i.test(f)) salahRumus.push(`${XLSX.utils.encode_col(c)}5: =${f}`);
  }
  return { perSalat, perBulan, perSiswa, keluargaPerBulan: Object.fromEntries(Object.entries(keluargaPerBulan).map(([b, s]) => [b, s.size])), rumusJumlah: salahRumus };
}

export function bacaKebiasaanSd(wb, siswa, hari, catat) {
  const perKebiasaan = {};
  const perBulan = {};
  const perSiswa = {};
  const keluargaPerBulan = {};
  const total = { n: 0, d: 0 };
  for (const bulan of URUT_BULAN) {
    const ws = wb.Sheets[`Kebiasaan Baik ${bulan}`];
    if (!ws) throw new Error(`Sheet Kebiasaan Baik ${bulan} tidak ada`);
    const judul = [];
    for (let c = 2; c <= 13; c++) judul.push(String(sel(ws, 2, c)).trim());
    const h = hari[bulan];
    keluargaPerBulan[bulan] = 0;
    perBulan[bulan] = { n: 0, d: 0 };
    for (let r = 4; r <= 32; r++) {
      const nm = sel(ws, r, 1);
      const angka = judul.map((_, i) => sel(ws, r, 2 + i));
      if (!nm) {
        if (angka.some((x) => x !== undefined)) catat.push({ jenis: "baris-tanpa-nama", sd: true, teks: `Kebiasaan ${bulan} baris ${r + 1} berisi angka tanpa nama` });
        continue;
      }
      const nama = String(nm).trim();
      if (!siswa.includes(nama)) throw new Error(`Nama "${nama}" di Kebiasaan ${bulan} tidak ada di daftar siswa`);
      if (angka.every((x) => x === undefined)) continue;
      if (angka.some((x) => typeof x !== "number")) throw new Error(`Kebiasaan ${bulan} baris ${r + 1} terisi sebagian`);
      keluargaPerBulan[bulan]++;
      angka.forEach((x0, i) => {
        let x = x0;
        if (x > h) {
          catat.push({ jenis: "lebih-hari", sd: true, teks: `Kebiasaan ${bulan} "${judul[i]}" baris ${r + 1} = ${x} hari, padahal ${bulan} ${h} hari`, nama });
          x = h;
        }
        tambahHari(((perKebiasaan[judul[i]] ??= {})[bulan] ??= { n: 0, d: 0 }), x, h);
        tambahHari(perBulan[bulan], x, h);
        tambahHari((perSiswa[nama] ??= { n: 0, d: 0 }), x, h);
        tambahHari(total, x, h);
      });
    }
  }
  return { perKebiasaan, perBulan, perSiswa, keluargaPerBulan, total };
}

const POSITIF_BPI = /^(A\/|Terlihat$|Terlaksana$)/;

export function bacaBpiSd(wb, siswa) {
  const ws = wb.Sheets.BPI;
  const butir = [];
  for (let c = 2; c <= 10; c++) butir.push({ kolom: XLSX.utils.encode_col(c), teks: String(sel(ws, 2, c)).trim(), kategori: sel(ws, 3, c) });
  const baris = [];
  for (let r = 6; r <= 40; r++) {
    const nm = sel(ws, r, 1);
    if (!nm) continue;
    baris.push({ nama: String(nm).trim(), isi: butir.map((_, i) => String(sel(ws, r, 2 + i) ?? "").trim()) });
  }
  if (baris.length !== siswa.length) throw new Error(`BPI berisi ${baris.length} siswa, daftar ${siswa.length}`);
  const frek = butir.map((_, i) => {
    const f = {};
    baris.forEach((b) => (f[b.isi[i]] = (f[b.isi[i]] || 0) + 1));
    return f;
  });
  return { butir, baris, frek };
}

// ── Rakit dataset ─────────────────────────────────────────────────────────────────────────────

export function hitungRapor(wbTk, wbSd) {
  const catat = [];

  // TK
  const smt = bacaSemesterTk(wbTk);
  const nTk = smt.siswa.length;
  const semuaNilaiSmt = smt.indikator.flatMap((i) => i.nilai);
  const sebaranSmt = { M: 0, PB: 0, TM: 0, kosong: 0 };
  semuaNilaiSmt.forEach((x) => (NILAI_TK[x] ? sebaranSmt[NILAI_TK[x]]++ : sebaranSmt.kosong++));
  const indPerElemen = {};
  const indPerCapaian = {};
  smt.indikator.forEach((i) => {
    indPerElemen[i.elemen] = (indPerElemen[i.elemen] || 0) + 1;
    indPerCapaian[i.capaian] = (indPerCapaian[i.capaian] || 0) + 1;
  });
  const tanpaKode = smt.indikator.filter((i) => !i.kode);
  const dayaSerapTerisi = smt.barisDayaSerap.filter((d) => d.terisi).length;
  const siswaSemuaMSmt = smt.siswa.filter((_, k) => smt.indikator.every((i) => i.nilai[k] === 3)).length;

  const persenTk = (100 * sebaranSmt.M) / semuaNilaiSmt.length;
  const nilaiLengkap = semuaNilaiSmt.length === smt.indikator.length * nTk && sebaranSmt.kosong === 0;
  const persenTkElemen = (id) => {
    const nilai = smt.indikator.filter((i) => i.elemen === id).flatMap((i) => i.nilai);
    return (100 * nilai.filter((x) => x === 3).length) / nilai.length;
  };
  const indikatorBelumMuncul = smt.indikator.filter((i) => i.nilai.some((x) => x !== 3)).length;
  // Indikator ibadah TK (panduan 2.2): baris 18 berdoa, 24 wudhu, 25 gerakan dan bacaan sholat, 26 sholat berjamaah.
  const indikatorBaris = (baris, pola) => {
    const i = smt.indikator.find((x) => x.baris === baris);
    if (!i || !pola.test(i.teks)) throw new Error(`Indikator TK baris ${baris} bukan yang diharapkan: ${i?.teks}`);
    return i;
  };
  const indDoa = indikatorBaris(18, /berdoa dalam setiap kegiatan/i);
  const indIbadah = [indDoa, indikatorBaris(24, /wudhu/i), indikatorBaris(25, /gerakan dan bacaan sholat/i), indikatorBaris(26, /sholat berjamaah/i)];
  const siswaSemuaM = (daftar) => smt.siswa.filter((_, k) => daftar.every((i) => i.nilai[k] === 3)).length;
  const siswaDoa = siswaSemuaM([indDoa]);
  const siswaIbadah = siswaSemuaM(indIbadah);

  // SD
  const siswaSd = namaSiswaSd(wbSd);
  const nSd = siswaSd.length;
  const juni = hariJuni(wbSd);
  if (!(juni > 0 && juni <= 30)) throw new Error(`Hari Juni tidak wajar: ${juni}`);
  const hari = { ...HARI_BULAN, Juni: juni };
  const akad = bacaMapelSd(wbSd, siswaSd, catat);
  const ibadah = bacaIbadahSd(wbSd, siswaSd, hari, catat);
  const kebiasaan = bacaKebiasaanSd(wbSd, siswaSd, hari, catat);
  const bpi = bacaBpiSd(wbSd, siswaSd);

  const mapel = akad.mapel;
  const mapelUjian = mapel.filter((m) => m.ujian !== null);
  // Rata-rata bertingkat: nilai tiap siswa = rata-rata 11 nilai mapelnya, lalu rata-rata kelas.
  const nilaiSiswaSd = Object.fromEntries(siswaSd.map((n) => [n, rata(Object.values(akad.perSiswa[n].mapel))]));
  const nilaiSd = rata(Object.values(nilaiSiswaSd));
  const harianSd = rata(mapel.map((m) => m.harian));
  const ujianSd = rata(mapelUjian.map((m) => m.ujian));
  const ipas = mapel.find((m) => m.nama === "IPAS");
  const lain = mapelUjian.filter((m) => m.nama !== "IPAS");
  const selisihLainMaks = Math.max(...lain.map((m) => Math.abs(m.selisih)));
  const mapelSelisihLainMaks = lain.find((m) => Math.abs(m.selisih) === selisihLainMaks);
  const ujianTerendah = [...mapelUjian].sort((a, b) => a.ujian - b.ujian).slice(0, 4);
  const selisihTerbesar = [...mapelUjian].sort((a, b) => Math.abs(b.selisih) - Math.abs(a.selisih)).slice(0, 5);
  const tanpaUjian = mapel.filter((m) => m.ujian === null).map((m) => m.nama);

  const persenKebiasaan = rasio(kebiasaan.total);
  const kebiasaanBulan = Object.fromEntries(URUT_BULAN.map((b) => [b, rasio(kebiasaan.perBulan[b])]));
  const kebiasaanItem = Object.entries(kebiasaan.perKebiasaan).map(([nama, m]) => {
    const all = Object.values(m).reduce((a, o) => ({ n: a.n + o.n, d: a.d + o.d }), { n: 0, d: 0 });
    return { nama: nama.replace(/\s+/g, " ").trim(), persen: rasio(all), des: rasio(m.Desember), jun: rasio(m.Juni), perubahan: bulat(rasio(m.Juni)) - bulat(rasio(m.Desember)) };
  });
  kebiasaanItem.sort((a, b) => b.persen - a.persen);
  const gadget = kebiasaanItem.find((k) => /gadget/i.test(k.nama));
  const membaca = kebiasaanItem.find((k) => /^Membaca Buku/i.test(k.nama));
  const olahraga = kebiasaanItem.find((k) => /^Olahraga/i.test(k.nama));
  const tilawah = kebiasaanItem.find((k) => /Tilawah/i.test(k.nama));
  const terlemah = [...kebiasaanItem].reverse();
  if (terlemah[0] !== gadget) throw new Error("Kebiasaan terlemah bukan gadget, perbarui teks temuan");
  const pagi = kebiasaanItem.filter((k) => /Bangun|Mandi|^Gosok|Sarapan/.test(k.nama));
  const pagiMin = Math.min(...pagi.map((k) => k.persen));

  const wajib = Object.entries(ibadah.perSalat).filter(([s]) => s !== "Duha").reduce((a, [, o]) => ({ n: a.n + o.n, d: a.d + o.d }), { n: 0, d: 0 });
  const persenWajib = rasio(wajib);
  const persenDuha = rasio(ibadah.perSalat.Duha);
  const wajibSiswa = Object.values(ibadah.perSiswa).map((p) => rasio(p.wajib));
  const wajib95 = wajibSiswa.filter((x) => x >= 95).length;
  const wajibBawah70 = wajibSiswa.filter((x) => x < 70).length;
  const duhaBulan = URUT_BULAN.map((b) => ({ b, p: rasio(ibadah.perBulan[b].duha) }));
  const duhaMin = duhaBulan.reduce((a, x) => (x.p < a.p ? x : a));

  const BPI_SIKAP = ["C", "D", "E", "F", "J", "K"]; // butir di luar Al-Qur'an (G, H, I = Butir 64)
  const sikapIdx = BPI_SIKAP.map((k) => bpi.butir.findIndex((b) => b.kolom === k));
  let sikapPos = 0;
  bpi.baris.forEach((b) => sikapIdx.forEach((i) => POSITIF_BPI.test(b.isi[i]) && sikapPos++));
  const sikapTot = bpi.baris.length * sikapIdx.length;
  const iG = bpi.butir.findIndex((b) => b.kolom === "G");
  const iH = bpi.butir.findIndex((b) => b.kolom === "H");
  const iI = bpi.butir.findIndex((b) => b.kolom === "I");
  const lulus6 = bpi.baris.filter((b) => /^Lulus Jilid 6$/i.test(b.isi[iG])).length;
  const juz30 = bpi.baris.filter((b) => /^Hafal Juz (29 dan )?30$/i.test(b.isi[iH])).length;
  const juz29 = bpi.baris.filter((b) => /^Hafal Juz 29 dan 30$/i.test(b.isi[iH])).length;
  const khatam = { "1 kali": 0, "2 kali": 0, "3 kali": 0, "Lebih dari 3 kali": 0 };
  bpi.baris.forEach((b) => {
    const t0 = b.isi[iI].replace(/^Khatam\s*/i, "").toLowerCase();
    const t = Object.keys(khatam).find((k) => k.toLowerCase() === t0);
    if (!t) throw new Error(`Isian khatam tidak dikenal: ${b.isi[iI]}`);
    khatam[t]++;
  });
  const khatamTotal = Object.values(khatam).reduce((a, b) => a + b, 0);

  // Siswa perlu perhatian (SD): rata-rata ujian di bawah AMBANG_UJIAN pada dua mapel atau lebih (panduan 3.2).
  const perhatianSd = siswaSd
    .map((nama) => ({ nama, mapel: Object.entries(akad.perSiswa[nama].ujianMapel).filter(([, u]) => u < AMBANG_UJIAN).map(([m]) => m) }))
    .filter((x) => x.mapel.length >= 2);
  const perhatianTk = nTk - siswaSemuaMSmt;

  // Mutu data
  const nilaiSalahKetik = catat.filter((c) => c.jenis === "nilai-ganjil");
  const daftarSalahKetik = nilaiSalahKetik.map((c) => c.teks.match(/bernilai (\d+)/)[1]).join(", ");
  const lebihHari = catat.filter((c) => c.jenis === "lebih-hari");
  const tanpaNama = catat.filter((c) => c.jenis === "baris-tanpa-nama");
  const rumusSalah = smt.rumusDayaSerap.filter((r) => !/\/\s*39\b/.test(r.rumus));

  const TA_TK = "TA 2026/27 · Smt 1";
  const TA_SD = "TA 2025/26 · Genap";
  const SUMBER_TK_SMT = "Berkas TKIT, sheet \"rekap semester\" (Kelompok B Thalhah bin Ubaidillah, 13 siswa).";
  const SUMBER_SD_MAPEL = "Berkas SDIT Kelas 3 Ibnu Khaldun, 11 sheet mapel (PAI sampai PLBJ).";
  const SUMBER_SD_KB = "Berkas SDIT, sheet \"Kebiasaan Baik Desember\" sampai \"Kebiasaan Baik Juni\".";
  const SUMBER_SD_IB = "Berkas SDIT, sheet \"Ibadah\", blok Desember sampai Juni.";
  const SUMBER_SD_BPI = "Berkas SDIT, sheet \"BPI\" (26 siswa bernama; baris 27 sampai 29 tanpa nama dibuang).";
  const CARA_PERSEN_TK = "Jumlah nilai 3 (Muncul) dibagi jumlah nilai yang terisi, dikali 100. Skala: 3 Muncul, 2 Perlu Berlatih, 1 Tidak Muncul.";
  const CARA_HARI = `Tiap isian (satu siswa, satu kolom, satu bulan) diubah jadi persen: hari tercatat dibagi jumlah hari bulan itu, dikali 100. Angka gabungan = rata-rata persen semua isian. Juni dihitung ${juni} hari karena tidak ada keluarga yang mencatat lebih dari ${juni} hari. Nilai yang melebihi jumlah hari bulannya dipotong ke jumlah hari itu; isian kosong tidak dihitung.`;
  const CATATAN_TK_SATU_PERIODE = "Hanya sheet rekap semester yang dipakai (satu periode, tanpa pembanding). Sheet harian, pekanan, dan bulanan tidak dipakai.";
  const NADA = "Warna: hijau 85 ke atas, jingga 75 sampai di bawah 85, merah di bawah 75.";
  const CARA_AKADEMIK = `Nilai di bawah ${NILAI_MIN_SAH} dianggap salah ketik dan dibuang. Tiap siswa dihitung dulu: rata-rata nilai harian (TP) dan ujian (ASAT/ASAS) yang sah per mapel, lalu dirata-rata untuk satu kelas.`;

  const tkSub = `${nTk} siswa · Kelompok B · TA 2026/2027 · Semester 1`;
  const sdSub = `${nSd} siswa · Kelas 3 Ibnu Khaldun · TA 2025/2026 · Genap`;

  // Rekap TK hanya satu periode (Desember); bulan lain tanpa data, digambar abu-abu seperti desain.
  const kolomBulanTk = [
    ...["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov"].map((label) => ({ label, nilai: null, teks: "0" })),
    { label: "Des", nilai: persenTk, teks: `${bulat(persenTk)}`, sorot: true },
  ];

  const urutCapaian = Object.entries(indPerCapaian).sort((a, b) => b[1] - a[1]);
  const capaianLabel = (id) => smt.daftarCapaian.find((c) => c.id === id).pendek;
  const capaianPanel = [urutCapaian[0], urutCapaian[1], urutCapaian[urutCapaian.length - 2], urutCapaian[urutCapaian.length - 1]];

  const ELEMEN_URUT = ["JD", "LS", "NAB"];
  const labelElemen = { NAB: "Nilai Agama dan Budi Pekerti", JD: "Jati Diri", LS: "Literasi dan STEAM" };
  // Porsi elemen dibulatkan dengan metode sisa terbesar supaya jumlahnya tepat 100 (panduan 2.3, D1).
  const porsiElemen = (() => {
    const mentah = ELEMEN_URUT.map((id) => ({ id, x: (100 * indPerElemen[id]) / smt.indikator.length }));
    const hasil = Object.fromEntries(mentah.map(({ id, x }) => [id, Math.floor(x)]));
    let sisa = 100 - Object.values(hasil).reduce((a, b) => a + b, 0);
    for (const { id } of [...mentah].sort((a, b) => (b.x - Math.floor(b.x)) - (a.x - Math.floor(a.x)))) {
      if (sisa-- <= 0) break;
      hasil[id]++;
    }
    return hasil;
  })();

  const data = {
    contoh: false,
    sumber: "Berkas sekolah: \"proses penilaian TKIT As-Sa'adah.xlsx\" dan \"3 Ibnu Khaldun Rekap Asesmen Nilai, Kumer, Ibadah & Kebiasaan Baik.xlsx\"",
    dihitung: new Date().toISOString().slice(0, 10),
    yayasan: { nama: "Yayasan Islam Assa'adah", singkat: "Assa'adah" },
    periode: { id: "2026-12", label: "Desember 2026" },
    periodeTersedia: [{ id: "2026-12", label: "Desember 2026" }],
    halaman: {
      ringkasan: {
        judul: "Ringkasan Kondisi Yayasan",
        tahunAjaran: null,
        kpi: [
          {
            ikon: "hati",
            nilai: persen(persenTk),
            label: "Karakter TKIT",
            nada: "ungu",
            chip: { teks: `${siswaSemuaMSmt} dari ${nTk} Siswa`, nada: "aman", ikon: "cek" },
            info: {
              cara: `Persentase nilai Muncul di rekap semester: ${ribuan(sebaranSmt.M)} dari ${ribuan(semuaNilaiSmt.length)} nilai (${smt.indikator.length} indikator × ${nTk} siswa). ${CARA_PERSEN_TK} Chip = siswa yang semua nilainya Muncul.`,
              sumber: SUMBER_TK_SMT,
              catatan: `${CATATAN_TK_SATU_PERIODE} Semua nilai bernilai Muncul, jadi keseragamannya perlu diverifikasi guru (lihat Mutu Data).`,
            },
          },
          {
            ikon: "buku",
            nilai: desimal(nilaiSd),
            label: "Nilai SDIT",
            nada: "ungu",
            chip: { teks: `Harian ${desimal(harianSd)} · Ujian ${desimal(ujianSd)}`, nada: "aman", ikon: "cek" },
            info: {
              cara: `${CARA_AKADEMIK} Nilai SDIT = rata-rata kelas dari nilai tiap siswa, dan nilai siswa = rata-rata ${mapel.length} nilai mapelnya. Harian = rata-rata ${mapel.length} nilai harian mapel; Ujian = rata-rata ${mapelUjian.length} nilai ujian mapel (${tanpaUjian.join(", ")} belum punya ujian).`,
              sumber: SUMBER_SD_MAPEL,
              catatan: `Dibuang sebagai salah ketik: ${nilaiSalahKetik.length} nilai (${daftarSalahKetik}). Kolom rumus "Nilai Akhir" di Bahasa Inggris dan Bahasa Arab tidak dipakai karena turunan kolom lain.`,
            },
          },
          {
            ikon: "bendera",
            nilai: String(perhatianTk + perhatianSd.length),
            label: "Siswa Perlu Perhatian",
            nada: perhatianTk + perhatianSd.length ? "bahaya" : "aman",
            chip: { teks: `TK ${perhatianTk} · SD ${perhatianSd.length}`, nada: perhatianSd.length ? "bahaya" : "aman", ikon: "orang" },
            info: {
              cara: `SD: siswa yang rata-rata ujiannya di bawah ${AMBANG_UJIAN} pada dua mapel atau lebih. Hanya dari nilai akademik. TK: siswa yang punya minimal satu nilai Perlu Berlatih atau Tidak Muncul di rekap semester.`,
              sumber: `${SUMBER_SD_MAPEL} ${SUMBER_TK_SMT}`,
              catatan: `Ambang ${AMBANG_UJIAN} adalah asumsi, bukan KKM/KKTP resmi sekolah, dan menunggu konfirmasi. TK tercatat 0 karena rekap semester seragam Muncul.`,
            },
          },
        ],
        kpiCatatan: { ikon: "siswa", teks: `${nTk + nSd} siswa · TKIT Kelompok B ${nTk} · SDIT Kelas 3 ${nSd}` },
        temuan: {
          label: "Temuan Utama",
          teks: `Rekap semester TKIT mencatat semua ${smt.indikator.length} indikator Muncul pada ${nTk} siswa; nilai yang seragam ini perlu diverifikasi guru. Di SDIT kelas 3, nilai harian kuat, tetapi ujian IPAS hanya ${desimal(ipas.ujian)} padahal hariannya ${desimal(ipas.harian)}. Dua hal ini yang paling perlu dibahas yayasan bulan ini.`,
          info: {
            cara: "Ringkasan dari angka di halaman Karakter TKIT, Akademik, dan Mutu Data. Tidak ada hitungan baru di kartu ini.",
            sumber: `${SUMBER_TK_SMT} ${SUMBER_SD_MAPEL}`,
          },
        },
        panel: [
          {
            jenis: "unit",
            kode: "TK",
            nama: "TKIT Assa'adah",
            sub: tkSub,
            status: { teks: "Baik", nada: "aman" },
            baris: [
              { label: "Tidak Ada Laporan Akademik", nilai: null, teks: "–", nada: "netral" },
              { label: "Karakter (Rekap Semester)", nilai: persenTk, teks: persen(persenTk), nada: nadaDari(persenTk) },
            ],
            info: {
              cara: `Karakter = persentase nilai Muncul di rekap semester (${ribuan(sebaranSmt.M)} dari ${ribuan(semuaNilaiSmt.length)}). ${CATATAN_TK_SATU_PERIODE}`,
              sumber: SUMBER_TK_SMT,
              catatan: "Status Baik dan Perlu Perhatian ditulis manual; aturan status unit belum ditetapkan. Berkas TK tidak memuat nilai akademik, jadi baris akademik kosong.",
            },
          },
          {
            jenis: "unit",
            kode: "SD",
            nama: "SDIT Assa'adah",
            sub: sdSub,
            status: { teks: "Perlu Perhatian", nada: "perhatian" },
            baris: [
              { label: "Akademik", nilai: nilaiSd, teks: persen(nilaiSd), nada: nadaDari(nilaiSd) },
              { label: "Karakter (Kebiasaan Baik)", nilai: persenKebiasaan, teks: persen(persenKebiasaan), nada: nadaDari(persenKebiasaan) },
            ],
            info: {
              cara: `Akademik = Nilai SDIT ${desimal(nilaiSd)} dibulatkan. Karakter = persentase kebiasaan baik di rumah, 12 kebiasaan, Desember sampai Juni: ${CARA_HARI}`,
              sumber: `${SUMBER_SD_MAPEL} ${SUMBER_SD_KB}`,
              catatan: `Status ditulis manual; aturan status unit belum ditetapkan. Perlu Perhatian karena ujian IPAS di bawah ${AMBANG_UJIAN} dan ada ${perhatianSd.length} siswa perlu perhatian. Data SDIT yang masuk baru satu kelas (Kelas 3 Ibnu Khaldun).`,
            },
          },
        ],
      },

      "karakter-tk": {
        judul: "Pencapaian Karakter PG/TKIT Assa'adah",
        tahunAjaran: TA_TK,
        kpi: [
          {
            ikon: "rapor",
            nilai: persen(persenTk),
            label: "Karakter TKIT",
            nada: "ungu",
            chip: { teks: `${siswaSemuaMSmt} dari ${nTk} Siswa`, nada: "aman", ikon: "cek" },
            info: { cara: `${CARA_PERSEN_TK} ${smt.indikator.length} indikator × ${nTk} siswa = ${ribuan(semuaNilaiSmt.length)} nilai. Chip = siswa yang semua nilainya Muncul.`, sumber: SUMBER_TK_SMT, catatan: "Semua nilai bernilai 3, tanpa satu pun Perlu Berlatih atau Tidak Muncul. Perlu dicek guru apakah ini hasil penilaian atau isian bawaan." },
          },
          {
            ikon: "ceklis",
            nilai: String(smt.indikator.length),
            label: "Indikator Dinilai",
            nada: "ungu",
            chip: { teks: `${smt.daftarCapaian.length} Capaian`, nada: "ungu", ikon: "cabang" },
            info: { cara: "Jumlah baris indikator di rekap semester (kolom teks indikator terisi dan ada nilai siswa), dikelompokkan menurut capaian bernomor dan elemen di atasnya.", sumber: SUMBER_TK_SMT, catatan: `${tanpaKode.length} indikator tidak punya kode huruf, tapi tetap dihitung.` },
          },
          {
            ikon: "hati",
            nilai: ribuan(semuaNilaiSmt.length - sebaranSmt.kosong),
            label: "Nilai Terisi",
            nada: "ungu",
            chip: nilaiLengkap ? { teks: "Lengkap", nada: "aman", ikon: "cek" } : { teks: `${sebaranSmt.kosong} Kosong`, nada: "bahaya", ikon: "awas" },
            info: { cara: `Jumlah sel nilai siswa yang berisi angka. Lengkap bila sama dengan ${smt.indikator.length} indikator × ${nTk} siswa = ${ribuan(smt.indikator.length * nTk)}.`, sumber: SUMBER_TK_SMT },
          },
        ],
        temuan: {
          label: "Temuan Karakter",
          teks: `Rekap semester mencatat ${ribuan(sebaranSmt.M)} dari ${ribuan(semuaNilaiSmt.length)} nilai Muncul di ketiga elemen, tanpa satu pun Perlu Berlatih atau Tidak Muncul. Nilai seragam seperti ini perlu diverifikasi guru sebelum dipakai untuk melihat anak yang perlu dukungan. Data ini baru satu periode, jadi belum ada pembanding bulan sebelumnya.`,
          info: { cara: `Ringkasan dari sebaran nilai rekap semester. ${CATATAN_TK_SATU_PERIODE}`, sumber: SUMBER_TK_SMT },
        },
        panel: [
          {
            jenis: "kolom",
            ikon: "tren",
            judul: "Tren 12 Bulan Karakter TKIT",
            kolom: kolomBulanTk,
            kaki: { ikon: "info", teks: "Baru satu periode, Januari sampai November tanpa data" },
            info: { cara: `Desember = persentase Muncul di rekap semester. ${CARA_PERSEN_TK}`, sumber: SUMBER_TK_SMT, catatan: CATATAN_TK_SATU_PERIODE },
          },
          {
            jenis: "batang",
            ikon: "grafik",
            judul: "Muncul per Elemen",
            baris: ELEMEN_URUT.map((id) => {
              const p = persenTkElemen(id);
              return { label: labelElemen[id], nilai: p, teks: persen(p), nada: nadaDari(p), chip: { teks: `${indPerElemen[id]} Indikator`, nada: "ungu" } };
            }),
            info: { cara: `Per elemen: jumlah nilai Muncul dibagi jumlah nilai terisi pada indikator elemen itu di rekap semester. ${NADA}`, sumber: SUMBER_TK_SMT },
          },
        ],
      },

      "karakter-sd": {
        judul: "Pencapaian Karakter SDIT Assa'adah",
        tahunAjaran: TA_SD,
        kpi: [
          {
            ikon: "hati",
            nilai: persen(persenKebiasaan),
            label: "Kebiasaan Baik",
            nada: "ungu",
            chip: { teks: `Jun ${persen(kebiasaanBulan.Juni)}`, nada: nadaDari(kebiasaanBulan.Juni), ikon: "tren" },
            info: { cara: `${CARA_HARI} Dihitung atas 12 kebiasaan dan semua bulan Desember sampai Juni sekaligus. Chip = persentase bulan Juni.`, sumber: SUMBER_SD_KB, catatan: `Juni hanya ${juni} hari tercatat, jadi angka Juni belum sebanding dengan bulan penuh.` },
          },
          {
            ikon: "sikap",
            nilai: persen((100 * sikapPos) / sikapTot),
            label: "Sikap dan Praktik BPI",
            nada: "ungu",
            chip: { teks: `${sikapIdx.length} Butir · ${sikapPos}/${sikapTot}`, nada: "ungu", ikon: "daftar" },
            info: { cara: `Jumlah isian positif dibagi jumlah isian (${nSd} siswa × ${sikapIdx.length} butir). Isian positif: "A/Baik", "A/Sempurna", "Terlihat", "Terlaksana". Butir yang dihitung: kalimat thoyyibah, wudhu, percaya diri, menghargai aturan, tidak mubadzir, kebersihan lingkungan. Tiga butir Al-Qur'an ada di halaman Program Al-Qur'an.`, sumber: SUMBER_SD_BPI },
          },
          {
            ikon: "gawai",
            nilai: persen(gadget.persen),
            label: "Tanpa Gadget",
            nada: "bahaya",
            chip: { teks: "Terendah dari 12", nada: "bahaya", ikon: "awas" },
            info: { cara: `Kebiasaan "Tidak Bermain Gadget": ${CARA_HARI}`, sumber: SUMBER_SD_KB },
          },
        ],
        temuan: {
          label: "Temuan Karakter",
          teks: `Kebiasaan baik bergerak di kisaran ${persen(Math.min(...URUT_BULAN.slice(0, 6).map((b) => kebiasaanBulan[b])))} sampai ${persen(Math.max(...URUT_BULAN.slice(0, 6).map((b) => kebiasaanBulan[b])))} dari Desember sampai Mei, lalu ${persen(kebiasaanBulan.Juni)} di Juni yang baru tercatat ${juni} hari. Kebiasaan pagi (bangun, mandi, gosok gigi, sarapan) semuanya di atas ${bulat(pagiMin - 0.5)}%; tanpa gadget (${persen(gadget.persen)}), membaca buku (${persen(membaca.persen)}), dan olahraga (${persen(olahraga.persen)}) masih menjadi PR bersama orang tua.`,
          info: { cara: `Semua persentase memakai cara yang sama: ${CARA_HARI}`, sumber: SUMBER_SD_KB },
        },
        panel: [
          {
            jenis: "kolom",
            ikon: "tren",
            judul: "Tren Kebiasaan Baik Semester Genap",
            kolom: URUT_BULAN.map((b) => ({ label: SINGKAT[b], nilai: kebiasaanBulan[b], teks: `${bulat(kebiasaanBulan[b])}`, sorot: b === "Juni" })),
            kaki: { ikon: "info", teks: `Juni baru ${juni} hari tercatat` },
            info: { cara: `Per bulan: rata-rata persen hari semua isian bulan itu (siswa yang mengisi × 12 kebiasaan). Pembagi: Desember 31, Januari 31, Februari 28, Maret 31, April 30, Mei 31, Juni ${juni} hari.`, sumber: SUMBER_SD_KB, catatan: `Jumlah keluarga yang mengisi berbeda tiap bulan (${URUT_BULAN.map((b) => `${SINGKAT[b]} ${kebiasaan.keluargaPerBulan[b]}`).join(", ")}).` },
          },
          {
            jenis: "batang",
            ikon: "grafik",
            judul: "Kebiasaan Terkuat dan Terlemah",
            baris: [kebiasaanItem[0], kebiasaanItem[1], terlemah[1], terlemah[0]].map((k) => {
              const d = k.perubahan;
              return { label: k.nama.replace(/\s*max\.?.*$/i, ""), nilai: k.persen, teks: persen(k.persen), nada: nadaDari(k.persen), chip: { teks: `Des→Jun ${tandaPoin(d)}`, nada: d >= 1 ? "aman" : d <= -5 ? "bahaya" : d <= -1 ? "perhatian" : "netral" } };
            }),
            info: { cara: `Persentase tiap kebiasaan, Desember sampai Juni digabung: ${CARA_HARI} Chip = persentase Juni dikurangi persentase Desember, keduanya dibulatkan dulu, dalam poin persen. ${NADA}`, sumber: SUMBER_SD_KB, catatan: `Juni baru ${juni} hari tercatat, jadi perubahan ke Juni perlu dibaca hati-hati.` },
          },
        ],
      },

      akademik: {
        judul: "Pencapaian Akademik SDIT Assa'adah",
        tahunAjaran: TA_SD,
        kpi: [
          {
            ikon: "lab",
            nilai: desimal(ipas.ujian),
            label: "Ujian IPAS",
            nada: "bahaya",
            chip: { teks: `Harian ${desimal(ipas.harian)}`, nada: "bahaya", ikon: "turun" },
            info: { cara: `Ujian = rata-rata ${ipas.jumlahUjian} kolom ASAS (TP 3 dan TP 4) tiap siswa, lalu rata-rata ${nSd} siswa. Harian = cara yang sama untuk ${ipas.jumlahTp} kolom TP. Selisih ${tanda(ipas.selisih)} poin.`, sumber: "Berkas SDIT, sheet \"IPAS\"." },
          },
          {
            ikon: "buku",
            nilai: desimal(nilaiSd),
            label: "Nilai SDIT",
            nada: "ungu",
            chip: { teks: `${mapel.length} Mapel`, nada: "ungu", ikon: "buku" },
            info: { cara: `${CARA_AKADEMIK} Nilai siswa = rata-rata ${mapel.length} nilai mapelnya; Nilai SDIT = rata-rata nilai ${nSd} siswa.`, sumber: SUMBER_SD_MAPEL, catatan: `Kolom M dan N di PLBJ tidak berjudul; dianggap ujian (ASAT) karena posisinya sama dengan kolom ujian di mapel lain. Dibuang sebagai salah ketik: ${daftarSalahKetik} (PAI).` },
          },
          {
            ikon: "mata",
            nilai: "–",
            label: "Akademik TKIT",
            nada: "netral",
            chip: { teks: "Belum Ada Data", nada: "netral", ikon: "info" },
            info: { cara: "Tidak dihitung.", sumber: "Berkas TKIT hanya memuat penilaian karakter (harian, pekanan, bulanan, semester)." },
          },
        ],
        temuan: {
          label: "Temuan Pembelajaran",
          teks: `IPAS turun ${desimal(-ipas.selisih)} poin saat ujian, dan ${ipas.siswaUjianDiBawah75} dari ${nSd} siswa rata-rata ujian IPAS-nya di bawah 75. Di ${lain.length} mapel lain yang punya ujian, selisih ujian dan harian paling jauh ${desimal(selisihLainMaks)} poin (${mapelSelisihLainMaks.nama}). ${tanpaUjian.join(", ")} belum punya nilai ujian.`,
          info: { cara: "Selisih = rata-rata ujian dikurangi rata-rata harian per mapel. Hitungan siswa: rata-rata kolom ujian IPAS tiap siswa dibandingkan dengan 75.", sumber: SUMBER_SD_MAPEL, catatan: "Ambang 75 dipakai sebagai batas ketuntasan sementara; mohon konfirmasi KKTP sekolah." },
        },
        panel: [
          {
            jenis: "batang",
            ikon: "toga",
            judul: "Nilai Ujian Terendah SDIT Kelas 3",
            baris: ujianTerendah.map((m) => ({ label: m.nama, nilai: m.ujian, teks: desimal(m.ujian), nada: nadaDari(m.ujian) })),
            info: { cara: `Rata-rata kolom ujian (ASAT/ASAS) tiap mapel, ${nSd} siswa; empat terendah dari ${mapelUjian.length} mapel yang punya ujian. ${NADA}`, sumber: SUMBER_SD_MAPEL },
          },
          {
            jenis: "batang",
            ikon: "grafik",
            judul: "Selisih Ujian terhadap Harian",
            baris: selisihTerbesar.map((m) => ({
              label: m.nama,
              nilai: m.ujian,
              teks: `${desimal(m.harian)} → ${desimal(m.ujian)}`,
              nada: nadaDari(m.ujian),
              chip: { teks: tanda(m.selisih), nada: m.selisih <= -10 ? "bahaya" : m.selisih < 0 ? "perhatian" : "aman" },
            })),
            info: { cara: "Lima mapel dengan selisih terbesar. Angka kiri rata-rata harian, angka kanan rata-rata ujian; batang = nilai ujian. Chip = ujian dikurangi harian. Merah bila turun 10 poin atau lebih.", sumber: SUMBER_SD_MAPEL },
          },
        ],
      },

      keluarga: {
        tata: "keluarga",
        judul: "Pencatatan Orang Tua di Rumah SDIT Assa'adah",
        tahunAjaran: TA_SD,
        keluarga: {
          kepala: [
            { ikon: "keluarga", judul: "Keluarga Mengisi Kebiasaan Baik", sub: "Pengamatan Orang Tua · Kelas 3 Ibnu Khaldun" },
            { ikon: "tangan", judul: `Juni ${kebiasaan.keluargaPerBulan.Juni} dari ${nSd} Keluarga`, sub: `Desember ${kebiasaan.keluargaPerBulan.Desember} dari ${nSd}` },
          ],
          kolom: URUT_BULAN.map((b) => ({ label: SINGKAT[b], nilai: kebiasaan.keluargaPerBulan[b], teks: String(kebiasaan.keluargaPerBulan[b]), sorot: b === "Juni" })),
          info: { cara: "Jumlah siswa yang barisnya terisi angka di sheet Kebiasaan Baik bulan itu. Baris kosong dihitung tidak mengisi.", sumber: SUMBER_SD_KB, catatan: `Isian ibadah sedikit berbeda: ${URUT_BULAN.map((b) => `${SINGKAT[b]} ${ibadah.keluargaPerBulan[b]}`).join(", ")} keluarga.` },
          sorotan: [
            {
              ikon: "masjid",
              judul: "Salat Wajib",
              nilai: persen(persenWajib),
              sub: "Pencapaian di Rumah",
              nada: nadaDari(persenWajib) === "aman" ? "aman" : "perhatian",
              rincian: ["Subuh", "Dzuhur", "Ashar", "Magrib", "Isya"].map((s) => ({ label: s, teks: persen(rasio(ibadah.perSalat[s])) })),
              info: { cara: `Lima salat wajib digabung: ${CARA_HARI}`, sumber: SUMBER_SD_IB, catatan: "Kolom Dzuhur di berkas bernama \"Dzuhur & Rowatib\". Kolom \"Jumlah Ibadah Genap\" tidak dipakai karena rumusnya keliru (lihat Mutu Data)." },
            },
            {
              ikon: "matahari",
              judul: "Salat Duha",
              nilai: persen(persenDuha),
              sub: "Pencapaian di Rumah",
              nada: nadaDari(persenDuha) === "aman" ? "aman" : "perhatian",
              cincin: bulat(persenDuha),
              info: { cara: CARA_HARI, sumber: SUMBER_SD_IB, catatan: `Tiap isian berbobot sama, termasuk isian Juni yang baru ${juni} hari tercatat.` },
            },
          ],
          bulanan: [
            { label: "Salat Wajib per Bulan", sel: URUT_BULAN.map((b) => ({ label: SINGKAT[b], teks: persen(rasio(ibadah.perBulan[b].wajib)), nada: nadaDari(rasio(ibadah.perBulan[b].wajib)) })) },
            { label: "Salat Duha per Bulan", sel: duhaBulan.map(({ b, p }) => ({ label: SINGKAT[b], teks: persen(p), nada: nadaDari(p) })) },
          ],
          infoBulanan: { cara: `Per bulan: ${CARA_HARI} ${NADA}`, sumber: SUMBER_SD_IB },
          catatan: {
            ikon: "jempol",
            teks: `${wajib95} dari ${nSd} siswa salat wajibnya ≥95%, ${wajibBawah70} siswa masih di bawah 70%. Duha paling rendah di ${duhaMin.b} (${persen(duhaMin.p)}).`,
            info: { cara: "Persentase salat wajib dihitung per siswa (lima salat, Desember sampai Juni), lalu dihitung berapa siswa yang mencapai 95% atau lebih dan berapa yang di bawah 70%.", sumber: SUMBER_SD_IB },
          },
        },
      },

      unit: {
        judul: "Penilaian Elemen PG/TKIT Assa'adah",
        tahunAjaran: TA_TK,
        kpi: [
          {
            ikon: "pohon",
            nilai: String(indPerElemen.JD),
            label: "Indikator Jati Diri",
            nada: "ungu",
            chip: { teks: "Elemen Terbanyak", nada: "ungu", ikon: "bintang" },
            info: { cara: "Jumlah baris indikator di bawah elemen JATI DIRI pada rekap semester.", sumber: SUMBER_TK_SMT },
          },
          {
            ikon: "laptop",
            nilai: String(indPerCapaian.LS6),
            label: "Indikator Teknologi",
            nada: "ungu",
            ikonNada: "perhatian",
            chip: { teks: "Paling Tipis", nada: "perhatian", ikon: "info" },
            info: { cara: "Jumlah indikator di capaian 6 elemen Literasi dan STEAM (kemampuan awal menggunakan dan merekayasa teknologi).", sumber: SUMBER_TK_SMT },
          },
          {
            ikon: "rapor",
            nilai: String(nTk),
            label: "Siswa di Rekap Semester",
            nada: "ungu",
            ikonNada: "aman",
            chip: { teks: `${ribuan(semuaNilaiSmt.length - sebaranSmt.kosong)} Nilai Terisi`, nada: "aman", ikon: "cek" },
            info: { cara: `Jumlah nama siswa di baris judul rekap semester, dan jumlah sel nilai yang terisi (${smt.indikator.length} indikator × ${nTk} siswa, ${sebaranSmt.kosong} kosong).`, sumber: SUMBER_TK_SMT },
          },
        ],
        temuan: {
          label: "Temuan Unit",
          teks: `Dari ${smt.indikator.length} indikator TKIT, porsi terbesar ada di Jati Diri (${porsiElemen.JD}%), lalu Literasi dan STEAM (${porsiElemen.LS}%) dan Nilai Agama (${porsiElemen.NAB}%). Capaian teknologi hanya punya ${indPerCapaian.LS6} indikator dan menghargai alam ${indPerCapaian.NAB4}, sehingga cakupannya paling tipis.`,
          info: { cara: "Porsi = jumlah indikator elemen dibagi total indikator, dibulatkan dengan metode sisa terbesar supaya jumlahnya tepat 100%.", sumber: SUMBER_TK_SMT },
        },
        panel: [
          {
            jenis: "batang",
            ikon: "cincin",
            judul: "Sebaran Indikator TKIT",
            baris: ELEMEN_URUT.map((id, i) => ({ label: labelElemen[id], nilai: porsiElemen[id], teks: `${indPerElemen[id]} Indikator · ${porsiElemen[id]}%`, nada: ["ungu", "ungu-sedang", "ungu-muda"][i] })),
            kaki: { ikon: "info", teks: `${smt.indikator.length} indikator · ${smt.daftarCapaian.length} capaian · 3 elemen` },
            info: { cara: `Jumlah indikator per elemen dan porsinya dari total indikator rekap semester (${ELEMEN_URUT.map((id) => `${desimal((100 * indPerElemen[id]) / smt.indikator.length, 2)}%`).join(", ")}), dibulatkan dengan metode sisa terbesar supaya jumlahnya 100%.`, sumber: SUMBER_TK_SMT },
          },
          {
            jenis: "batang",
            ikon: "daftar",
            judul: "Capaian Terbanyak dan Tersedikit",
            maks: urutCapaian[0][1],
            baris: capaianPanel.map(([id, n], i) => ({ label: capaianLabel(id), nilai: n, teks: String(n), nada: ["ungu", "ungu-sedang", "perhatian-muda", "perhatian-muda"][i] })),
            info: { cara: `Jumlah indikator per capaian, dua terbanyak dan dua tersedikit dari ${smt.daftarCapaian.length} capaian. Nama capaian diringkas Fammi dari kalimat capaian di berkas.`, sumber: SUMBER_TK_SMT },
          },
        ],
      },

      risiko: {
        judul: "Mutu Data Penilaian TKIT dan SDIT",
        tahunAjaran: "TK 2026/27 · SD 2025/26",
        kpi: [
          {
            ikon: "tabel",
            nilai: `${dayaSerapTerisi}/${smt.barisDayaSerap.length}`,
            label: "Daya Serap TK Terisi",
            nada: "bahaya",
            chip: { teks: "Belum Dihitung", nada: "bahaya", ikon: "galat" },
            info: { cara: "Baris \"Daya Serap\" yang kolom Q-nya terisi, dibanding jumlah capaian di rekap semester.", sumber: SUMBER_TK_SMT },
          },
          {
            ikon: "grafik",
            nilai: persen(persenTk),
            label: "Nilai Seragam Rekap TK",
            nada: "perhatian",
            chip: sebaranSmt.PB + sebaranSmt.TM ? { teks: `${sebaranSmt.PB + sebaranSmt.TM} TM/PB`, nada: "aman", ikon: "info" } : { teks: "Tidak Ada TM/PB", nada: "perhatian", ikon: "info" },
            info: { cara: "Nilai yang paling sering muncul (3, Muncul) dibagi semua nilai terisi di rekap semester.", sumber: SUMBER_TK_SMT, catatan: "Rekap yang seluruhnya Muncul perlu diverifikasi guru: hasil penilaian atau isian bawaan." },
          },
          {
            ikon: "kalender",
            nilai: String(tanpaKode.length),
            label: "Indikator TK Tanpa Kode",
            nada: "perhatian",
            chip: { teks: "Tetap Dihitung", nada: "perhatian", ikon: "info" },
            info: { cara: "Baris indikator di rekap semester yang kolom kode hurufnya (a., b., dst) kosong.", sumber: SUMBER_TK_SMT, catatan: `Baris ${tanpaKode.map((i) => i.baris).join(" dan ")}.` },
          },
        ],
        temuan: {
          label: "Peringatan Dini",
          teks: `Rekap semester TKIT lengkap, tetapi daya serap belum dihitung, rumus daya serap yang ada keliru, dan semua nilai seragam Muncul. Di berkas SDIT ada satu nilai PAI yang tampak salah ketik (${daftarSalahKetik}) dan sudah dibuang dari hitungan, ${lebihHari.length} isian April bernilai 31 hari, dan rumus jumlah ibadah semester yang keliru. Sampai ini dibereskan, rekap TKIT belum bisa dipakai untuk melihat anak yang perlu dukungan.`,
          info: { cara: "Hasil pemeriksaan otomatis saat berkas dibaca: sel kosong, rumus, nilai di luar rentang, dan baris tanpa nama.", sumber: "Kedua berkas sekolah." },
        },
        panel: [
          {
            jenis: "kolom",
            ikon: "grafik",
            judul: "Sebaran Nilai Rekap Semester TK",
            lebar: true,
            kolom: [
              { label: "TM · Tidak Muncul", nilai: sebaranSmt.TM, teks: ribuan(sebaranSmt.TM) },
              { label: "PB · Perlu Berlatih", nilai: sebaranSmt.PB, teks: ribuan(sebaranSmt.PB) },
              { label: "M · Muncul", nilai: sebaranSmt.M, teks: ribuan(sebaranSmt.M), sorot: true },
            ],
            info: { cara: "Jumlah nilai 1, 2, dan 3 di seluruh sel siswa rekap semester.", sumber: SUMBER_TK_SMT },
          },
          {
            jenis: "status",
            ikon: "papan",
            judul: "Status Penanganan",
            baris: [
              { label: `TK: daya serap ${smt.barisDayaSerap.length - dayaSerapTerisi} capaian kosong`, chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
              ...rumusSalah.map((r) => ({ label: `TK: rumus daya serap baris ${r.baris} membagi 30, seharusnya ${nTk * 3}`, chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } })),
              { label: `TK: ${tanpaKode.length} indikator tanpa kode huruf`, chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
              { label: "TK: nilai seragam, perlu verifikasi guru", chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
              { label: `SD: ${lebihHari.length} isian April 31 hari (April 30 hari)`, chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
              { label: "SD: rumus Jumlah Ibadah Genap keliru", chip: { teks: "Baru", nada: "bahaya", ikon: "baru" } },
            ],
            info: {
              cara: "Daftar temuan pemeriksaan berkas. Semua berstatus Baru karena belum ada tindak lanjut tercatat.",
              sumber: "Kedua berkas sekolah.",
              catatan: `Rumus daya serap: ${rumusSalah.map((r) => `=${r.rumus}`).join("; ")} (nilai maksimal ${nTk} siswa × 3 = ${nTk * 3}). Rumus Jumlah Ibadah Genap tidak menyertakan Desember dan kolom Duha menjumlah kolom Dzuhur Februari (AC). Juga ditemukan: ${tanpaNama.length} baris tanpa nama berisi angka di SD (dibuang), dan nilai PAI ${daftarSalahKetik} yang dianggap salah ketik dan dibuang dari hitungan.`,
            },
          },
        ],
      },

      strategis: {
        judul: "Program Al-Qur'an SDIT Assa'adah",
        tahunAjaran: TA_SD,
        kpi: [
          {
            ikon: "buku",
            nilai: persen((100 * lulus6) / nSd),
            label: "Lulus Ummi Jilid 6",
            nada: "ungu",
            chip: { teks: `${lulus6} dari ${nSd} Siswa`, nada: "ungu", ikon: "cek" },
            info: { cara: "Jumlah siswa berisian \"Lulus Jilid 6\" pada butir membaca Al-Qur'an, dibagi jumlah siswa.", sumber: SUMBER_SD_BPI },
          },
          {
            ikon: "quran",
            nilai: persen((100 * juz30) / nSd),
            label: "Hafal Juz 30",
            nada: "aman",
            chip: { teks: `${juz29} Juga Hafal Juz 29`, nada: "aman", ikon: "bintang" },
            info: { cara: "Siswa yang isiannya memuat \"Juz 30\" (\"Hafal Juz 30\" atau \"Hafal Juz 29 dan 30\"), dibagi jumlah siswa.", sumber: SUMBER_SD_BPI },
          },
          {
            ikon: "piala",
            nilai: `${khatamTotal}/${nSd}`,
            label: "Khatam Tilawah",
            nada: "emas",
            chip: { teks: `${khatam["Lebih dari 3 kali"]} Lebih dari 3 Kali`, nada: "perhatian", ikon: "medali" },
            info: { cara: "Siswa yang punya isian khatam (1 kali, 2 kali, 3 kali, atau lebih dari 3 kali).", sumber: SUMBER_SD_BPI },
          },
        ],
        temuan: {
          label: "Layak Diangkat",
          teks: `Seluruh ${nSd} siswa kelas 3 SDIT hafal juz 30 (${juz29} di antaranya juga juz 29), ${lulus6} lulus Ummi jilid 6, dan semua sudah khatam tilawah minimal sekali. Kalimat ini siap dipakai untuk publikasi; cerita siswa tertentu menunggu izin orang tua.`,
          info: { cara: "Ringkasan dari tiga angka di atas.", sumber: SUMBER_SD_BPI },
        },
        panel: [
          {
            jenis: "batang",
            ikon: "quran",
            judul: "Khatam Tilawah Kelas 3",
            maks: nSd,
            baris: Object.entries(khatam).map(([k, n], i) => ({ label: k, nilai: n, teks: `${n} siswa`, nada: ["ungu-muda", "ungu-sedang", "ungu-sedang", "ungu"][i] })),
            labelNada: "ungu",
            info: { cara: "Jumlah siswa per isian butir \"Siswa telah mengkhatamkan tilawah Al-Quran\".", sumber: SUMBER_SD_BPI },
          },
          {
            jenis: "batang",
            ikon: "program",
            judul: "Kebiasaan Pendukung di Rumah",
            baris: [tilawah, membaca].map((k) => ({ label: /Tilawah/.test(k.nama) ? "Tilawah atau Membaca Ummi" : "Membaca Buku", nilai: k.persen, teks: persen(k.persen), nada: k.persen >= 85 ? "aman" : "perhatian-muda", chip: { teks: k.persen >= 85 ? "Terjaga" : "Perlu Dikuatkan", nada: nadaDari(k.persen) } })),
            kaki: { ikon: "info", teks: "Perubahan teramati, belum tentu karena program" },
            info: { cara: `${CARA_HARI} ${NADA}`, sumber: SUMBER_SD_KB },
          },
        ],
      },

      keputusan: {
        judul: "Tindak Lanjut Yayasan",
        tahunAjaran: "TK 2026/27 · SD 2025/26",
        kpi: [
          {
            ikon: "lab",
            nilai: desimal(ipas.ujian),
            label: "Ujian IPAS Kelas 3",
            nada: "bahaya",
            chip: { teks: "Kepala SDIT", nada: "bahaya", ikon: "orang" },
            info: { cara: "Sama dengan kartu Ujian IPAS di halaman Akademik.", sumber: "Berkas SDIT, sheet \"IPAS\"." },
          },
          {
            ikon: "gawai",
            nilai: persen(gadget.persen),
            label: "Hari Tanpa Gadget",
            nada: "emas",
            chip: { teks: "Kepala SDIT", nada: "perhatian", ikon: "orang" },
            info: { cara: "Sama dengan kartu Tanpa Gadget di halaman Karakter SDIT.", sumber: SUMBER_SD_KB },
          },
          {
            ikon: "galat",
            nilai: String(indikatorBelumMuncul),
            label: "Isu Nilai TKIT",
            nada: indikatorBelumMuncul ? "bahaya" : "aman",
            chip: indikatorBelumMuncul ? { teks: "Kepala TKIT", nada: "bahaya", ikon: "orang" } : { teks: "Semua Muncul", nada: "aman", ikon: "cek" },
            info: { cara: "Jumlah indikator rekap semester yang punya minimal satu nilai Perlu Berlatih atau Tidak Muncul.", sumber: SUMBER_TK_SMT, catatan: "Nol karena semua nilai Muncul. Keseragaman ini sendiri perlu diverifikasi guru (lihat Mutu Data)." },
          },
        ],
        temuan: {
          label: "Isu Prioritas Yayasan",
          butir: ["Tinjau pembelajaran dan soal ujian IPAS kelas 3", "Gerakan rumah: kurangi gadget, tambah membaca dan olahraga", "Verifikasi rekap semester TKIT dan lengkapi daya serap"],
          info: { cara: "Tiga isu dengan selisih terbesar dari harapan: nilai ujian terendah, kebiasaan terendah, dan masalah data yang menghalangi pemantauan TKIT. Urutan ini usulan Fammi untuk dibahas yayasan.", sumber: "Halaman Akademik, Karakter SDIT, dan Mutu Data." },
        },
        panel: [
          {
            jenis: "batang",
            ikon: "fokus",
            judul: "Ibadah dan Doa",
            baris: [
              { label: "Doa dalam Kegiatan · TKIT", nilai: (100 * siswaDoa) / nTk, teks: persen((100 * siswaDoa) / nTk), nada: nadaDari((100 * siswaDoa) / nTk) },
              { label: "Praktik Ibadah · TKIT", nilai: (100 * siswaIbadah) / nTk, teks: `${siswaIbadah}/${nTk} Siswa`, nada: nadaDari((100 * siswaIbadah) / nTk) },
              { label: "Salat Duha · SDIT", nilai: persenDuha, teks: persen(persenDuha), nada: nadaDari(persenDuha) },
              { label: "Salat Wajib · SDIT", nilai: persenWajib, teks: persen(persenWajib), nada: nadaDari(persenWajib) },
            ],
            info: { cara: `Doa: siswa bernilai Muncul pada indikator "berdoa dalam setiap kegiatan" (baris ${indDoa.baris}), dibagi ${nTk} siswa. Praktik ibadah: siswa yang keempat indikator ibadahnya Muncul (berdoa, wudhu, gerakan dan bacaan sholat, sholat berjamaah; baris ${indIbadah.map((i) => i.baris).join(", ")}). Salat SDIT: ${CARA_HARI}`, sumber: `${SUMBER_TK_SMT} ${SUMBER_SD_IB}` },
          },
          {
            jenis: "agenda",
            ikon: "kalender",
            judul: "Agenda Rapat Januari",
            baris: [
              { ikon: "lab", nada: "bahaya", label: "Hasil tinjauan IPAS kelas 3", chip: { teks: "Isu 1", nada: "bahaya" } },
              { ikon: "keluarga", nada: "perhatian", label: "Rencana gerakan rumah bersama orang tua", chip: { teks: "Isu 2", nada: "perhatian" } },
              { ikon: "tabel", nada: "ungu", label: "Verifikasi rekap TKIT bersama guru", chip: { teks: "Isu 3", nada: "ungu" } },
            ],
            info: { cara: "Usulan agenda dari tiga isu prioritas. Bukan hitungan.", sumber: "Kartu Isu Prioritas Yayasan." },
          },
        ],
      },
    },
  };

  const audit = {
    tk: { siswa: smt.siswa, sebaranSmt, indPerElemen, indPerCapaian, tanpaKode: tanpaKode.map((i) => i.teks), dayaSerapTerisi, rumusSalah, siswaDoa, siswaIbadah, indikatorBelumMuncul, porsiElemen },
    sd: { siswa: siswaSd, hariJuni: juni, mapel, nilaiSd, nilaiSiswa: nilaiSiswaSd, harianSd, ujianSd, kebiasaan: { persen: persenKebiasaan, perBulan: kebiasaanBulan, item: kebiasaanItem, keluarga: kebiasaan.keluargaPerBulan }, ibadah: { wajib: persenWajib, duha: persenDuha, perSalat: Object.fromEntries(Object.entries(ibadah.perSalat).map(([k, o]) => [k, rasio(o)])), keluarga: ibadah.keluargaPerBulan, rumusJumlah: ibadah.rumusJumlah, wajibSiswa }, bpi: { sikap: { pos: sikapPos, tot: sikapTot }, lulus6, juz30, juz29, khatam, frek: bpi.frek }, perhatian: perhatianSd },
    catatan: catat,
  };
  return { data, audit };
}

// ── CLI ───────────────────────────────────────────────────────────────────────────────────────

function argumen(argv) {
  const hasil = {};
  for (let i = 0; i < argv.length; i++) if (argv[i].startsWith("--")) hasil[argv[i].slice(2)] = argv[++i];
  return hasil;
}

const jalanLangsung = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (jalanLangsung) {
  const web = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
  const arg = argumen(process.argv.slice(2));
  const tk = path.resolve(web, arg.tk ?? "assaadah-data-lokal/tk.xlsx");
  const sd = path.resolve(web, arg.sd ?? "assaadah-data-lokal/sd.xlsx");
  const { data, audit } = hitungRapor(XLSX.readFile(tk, { cellFormula: true }), XLSX.readFile(sd, { cellFormula: true }));
  const folder = path.join(web, "assaadah-data-lokal");
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, "rapor-assaadah.json"), JSON.stringify(data, null, 2));
  fs.writeFileSync(path.join(folder, "rapor-assaadah.audit.json"), JSON.stringify(audit, null, 2));
  console.log(`Tertulis: ${path.join(folder, "rapor-assaadah.json")}`);
  console.log(`Catatan mutu data: ${audit.catatan.length}`);
}
