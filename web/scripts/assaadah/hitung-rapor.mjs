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
// Aturan yang dipakai (semua juga tertulis di tombol (i) tiap kartu):
//   - Skala TK: 3 = Muncul (M), 2 = Perlu Berlatih (PB), 1 = Tidak Muncul (TM); "-" = tidak dinilai, dibuang.
//   - Persentase gabungan selalu "total tercatat dibagi total kemungkinan" (bukan rata-rata persentase
//     bulanan), supaya bulan yang datanya pendek (Juni) tidak berbobot sama dengan bulan penuh.
//   - Pembagi harian = jumlah hari kalender bulan itu. Juni memakai nilai tertinggi yang tercatat di
//     berkas (6 hari), karena tidak ada keluarga yang mencatat lebih dari itu.
//   - Nilai yang melebihi jumlah hari bulannya dipotong ke jumlah hari itu dan dicatat sebagai temuan mutu data.
//   - Nilai mapel = rata-rata seluruh nilai siswa di mapel itu; Nilai SDIT = rata-rata 11 nilai mapel
//     (tiap mapel berbobot sama, tidak bergantung jumlah TP-nya).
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

/** Rekap pekanan Juli TK: blok 5 siswa, tiap siswa 6 kolom (pekan 1-5 + RKP). */
export function bacaPekananTk(wb) {
  const nama = wb.SheetNames.find((n) => n.trim().toLowerCase().startsWith("rekap pekanan"));
  const ws = wb.Sheets[nama];
  const rg = XLSX.utils.decode_range(ws["!ref"]);
  let siswa = null;
  let elemen = null;
  const hasil = [];
  for (let r = 0; r <= rg.e.r; r++) {
    const a = sel(ws, r, 0);
    const b = sel(ws, r, 1);
    const c = sel(ws, r, 2);
    if (b === "Capaian Perkembangan") {
      siswa = [];
      for (let k = 3; k <= rg.e.c; k += 6) if (sel(ws, r, k)) siswa.push({ nama: String(sel(ws, r, k)).trim(), kolom: k });
      continue;
    }
    if (typeof a === "string" && ELEMEN[a.trim()]) {
      elemen = ELEMEN[a.trim()].id;
      continue;
    }
    if (typeof c === "string" && c.trim().startsWith("Anak") && siswa) {
      for (const s of siswa) hasil.push({ baris: r + 1, elemen, teks: c.trim(), siswa: s.nama, rkp: sel(ws, r, s.kolom + 5) });
    }
  }
  return { sheet: nama, bulan: String(sel(ws, 5, 2) ?? "").replace(/^:\s*/, ""), sel: hasil };
}

/** Rekap bulanan TK: blok 5 siswa, tiap siswa 7 kolom (Jul..Des + RKP). Hanya dipakai untuk mutu data. */
export function bacaBulananTk(wb) {
  const ws = wb.Sheets["rekap bulanan"];
  const rg = XLSX.utils.decode_range(ws["!ref"]);
  const siswa = new Set();
  const bulanTerisi = new Set();
  const label = ["Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  let kolomSiswa = null;
  for (let r = 0; r <= rg.e.r; r++) {
    if (sel(ws, r, 1) === "Capaian Perkembangan") {
      kolomSiswa = [];
      for (let k = 3; k <= rg.e.c; k += 7) if (sel(ws, r, k)) kolomSiswa.push({ nama: String(sel(ws, r, k)).trim(), k });
      kolomSiswa.forEach((s) => siswa.add(s.nama));
      continue;
    }
    if (!kolomSiswa || typeof sel(ws, r, 2) !== "string") continue;
    for (const s of kolomSiswa) for (let i = 0; i < 6; i++) if ([1, 2, 3].includes(sel(ws, r, s.k + i))) bulanTerisi.add(label[i]);
  }
  return { siswa: [...siswa], bulanTerisi: label.filter((b) => bulanTerisi.has(b)) };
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

export function bacaMapelSd(wb, siswa, catat) {
  const hasil = [];
  const perSiswa = Object.fromEntries(siswa.map((n) => [n, { H: [], U: [], ujianMapel: {} }]));
  for (const m of MAPEL_SD) {
    const ws = wb.Sheets[m.sheet];
    if (!ws) throw new Error(`Sheet mapel '${m.sheet}' tidak ada`);
    for (const k of m.U) {
      const judul = String(ws[`${k}5`]?.v ?? "");
      if (!m.tanpaJudulUjian && !/ASAT|ASAS/i.test(judul)) throw new Error(`${m.sheet} kolom ${k} dianggap ujian tapi judulnya "${judul}"`);
    }
    const jumlah = { H: { s: 0, n: 0 }, U: { s: 0, n: 0 } };
    const rataKolom = { H: [], U: [] };
    for (const jenis of ["H", "U"]) {
      for (const k of m[jenis]) {
        let s = 0;
        let n = 0;
        for (let r = 9; r <= 40; r++) {
          const nm = ws[`B${r}`]?.v;
          if (!nm) continue;
          const x = ws[`${k}${r}`]?.v;
          if (typeof x !== "number") throw new Error(`${m.sheet} ${k}${r} kosong atau bukan angka`);
          if (x < 20) catat.push({ jenis: "nilai-ganjil", sd: true, teks: `${m.nama} kolom ${k} baris ${r} bernilai ${x}`, nama: String(nm).trim() });
          s += x;
          n++;
          perSiswa[String(nm).trim()][jenis].push(x);
          if (jenis === "U") (perSiswa[String(nm).trim()].ujianMapel[m.nama] ??= []).push(x);
        }
        if (n !== siswa.length) throw new Error(`${m.sheet} kolom ${k} hanya ${n} siswa`);
        jumlah[jenis].s += s;
        jumlah[jenis].n += n;
        rataKolom[jenis].push(s / n);
      }
    }
    const harian = jumlah.H.s / jumlah.H.n;
    const ujian = jumlah.U.n ? jumlah.U.s / jumlah.U.n : null;
    const semua = (jumlah.H.s + jumlah.U.s) / (jumlah.H.n + jumlah.U.n);
    const ujianSiswa = m.U ? siswa.map((n) => rata(perSiswa[n].ujianMapel[m.nama])) : [];
    hasil.push({
      nama: m.nama,
      jumlahTp: m.H.length,
      jumlahUjian: m.U.length,
      harian,
      ujian,
      semua,
      selisih: ujian === null ? null : ujian - harian,
      siswaUjianDiBawah75: ujianSiswa.filter((x) => x < 75).length,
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
      const tambah = (o) => {
        o.n += x;
        o.d += h;
      };
      tambah((perSalat[k.salat] ??= { n: 0, d: 0 }));
      tambah(((perBulan[k.bulan] ??= {})[jenis] ??= { n: 0, d: 0 }));
      tambah(perSiswa[nama][jenis]);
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
        const t = (o) => {
          o.n += x;
          o.d += h;
        };
        t(((perKebiasaan[judul[i]] ??= {})[bulan] ??= { n: 0, d: 0 }));
        t(perBulan[bulan]);
        t((perSiswa[nama] ??= { n: 0, d: 0 }));
        t(total);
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
  const pekanan = bacaPekananTk(wbTk);
  const bulananTk = bacaBulananTk(wbTk);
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

  const rkp = pekanan.sel.filter((s) => [1, 2, 3].includes(s.rkp));
  const rkpStrip = pekanan.sel.filter((s) => s.rkp === "-").length;
  const julM = rkp.filter((s) => s.rkp === 3).length;
  const julPB = rkp.filter((s) => s.rkp === 2).length;
  const julTM = rkp.filter((s) => s.rkp === 1).length;
  const julIndikator = new Set(pekanan.sel.map((s) => s.teks)).size;
  const julPerElemen = {};
  const julPerSiswa = {};
  const julPerIndikator = {};
  rkp.forEach((s) => {
    const e = (julPerElemen[s.elemen] ??= { m: 0, n: 0 });
    e.n++;
    const p = (julPerSiswa[s.siswa] ??= { m: 0, n: 0 });
    p.n++;
    const q = (julPerIndikator[s.teks] ??= { m: 0, n: 0 });
    q.n++;
    if (s.rkp === 3) {
      e.m++;
      p.m++;
      q.m++;
    }
  });
  const julSiswaBelumPenuh = Object.values(julPerSiswa).filter((p) => p.m < p.n).length;
  const julTk = (100 * julM) / rkp.length;
  const doa = Object.entries(julPerIndikator).find(([t]) => t.startsWith("Anak mampu mempraktekkan kemampuan berdoa"));
  const indTerendahJul = Object.entries(julPerIndikator).sort((a, b) => a[1].m / a[1].n - b[1].m / b[1].n)[0];
  if (doa[0] !== indTerendahJul[0]) throw new Error("Indikator terendah Juli bukan berdoa, perbarui teks temuan");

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
  const nilaiSd = rata(mapel.map((m) => m.semua));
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
    return { nama: nama.replace(/\s+/g, " ").trim(), persen: rasio(all), des: rasio(m.Desember), mei: rasio(m.Mei), jun: rasio(m.Juni) };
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

  // Siswa perlu perhatian (SD): rata-rata ujian < 75, atau kebiasaan baik < 60%, atau salat wajib < 80%.
  const perhatianSd = siswaSd
    .map((nama) => {
      const s = akad.perSiswa[nama];
      const u = rata(s.U);
      const kb = kebiasaan.perSiswa[nama] ? rasio(kebiasaan.perSiswa[nama]) : null;
      const sw = ibadah.perSiswa[nama] ? rasio(ibadah.perSiswa[nama].wajib) : null;
      const alasan = [];
      if (u < 75) alasan.push("ujian");
      if (kb !== null && kb < 60) alasan.push("kebiasaan");
      if (sw !== null && sw < 80) alasan.push("salat");
      return { nama, ujian: u, kebiasaan: kb, salatWajib: sw, alasan };
    })
    .filter((x) => x.alasan.length);
  const perhatianTk = nTk - siswaSemuaMSmt;
  const alasanHitung = (a) => perhatianSd.filter((x) => x.alasan.includes(a)).length;

  // Mutu data
  const nilaiPai9 = catat.filter((c) => c.jenis === "nilai-ganjil");
  const lebihHari = catat.filter((c) => c.jenis === "lebih-hari");
  const tanpaNama = catat.filter((c) => c.jenis === "baris-tanpa-nama");
  const rumusSalah = smt.rumusDayaSerap.filter((r) => !/\/\s*39\b/.test(r.rumus));
  const isuTk = [
    dayaSerapTerisi < smt.barisDayaSerap.length,
    rumusSalah.length > 0,
    tanpaKode.length > 0,
    sebaranSmt.M === semuaNilaiSmt.length,
    bulananTk.siswa.length < nTk || bulananTk.bulanTerisi.length < 6,
  ].filter(Boolean).length;

  const TA_TK = "TA 2026/27 · Smt 1";
  const TA_SD = "TA 2025/26 · Genap";
  const SUMBER_TK_SMT = "Berkas TKIT, sheet \"rekap semester\" (Kelompok B Thalhah bin Ubaidillah, 13 siswa).";
  const SUMBER_TK_JUL = "Berkas TKIT, sheet \"rekap pekanan bulan juli\", kolom RKP tiap siswa.";
  const SUMBER_SD_MAPEL = "Berkas SDIT Kelas 3 Ibnu Khaldun, 11 sheet mapel (PAI sampai PLBJ).";
  const SUMBER_SD_KB = "Berkas SDIT, sheet \"Kebiasaan Baik Desember\" sampai \"Kebiasaan Baik Juni\".";
  const SUMBER_SD_IB = "Berkas SDIT, sheet \"Ibadah\", blok Desember sampai Juni.";
  const SUMBER_SD_BPI = "Berkas SDIT, sheet \"BPI\" (26 siswa bernama; baris 27 sampai 29 tanpa nama dibuang).";
  const CARA_PERSEN_TK = "Jumlah nilai 3 (Muncul) dibagi jumlah nilai yang terisi, dikali 100. Skala: 3 Muncul, 2 Perlu Berlatih, 1 Tidak Muncul.";
  const CARA_HARI = `Jumlah hari tercatat dibagi jumlah hari yang mungkin (siswa × hari dalam bulan), dikali 100. Juni dihitung ${juni} hari karena tidak ada keluarga yang mencatat lebih dari ${juni} hari. Nilai yang melebihi jumlah hari bulannya dipotong ke jumlah hari itu.`;
  const NADA = "Warna: hijau 85 ke atas, jingga 75 sampai di bawah 85, merah di bawah 75.";

  const tkSub = `${nTk} siswa · Kelompok B · TA 2026/2027 · Semester 1`;
  const sdSub = `${nSd} siswa · Kelas 3 Ibnu Khaldun · TA 2025/2026 · Genap`;

  const kolomBulanTk = [
    { label: "Jul", nilai: bulat(julTk), teks: `${bulat(julTk)}` },
    ...["Agt", "Sep", "Okt", "Nov"].map((label) => ({ label, nilai: null, teks: "–" })),
    { label: "Smt", nilai: 100 * sebaranSmt.M / semuaNilaiSmt.length, teks: `${bulat((100 * sebaranSmt.M) / semuaNilaiSmt.length)}`, sorot: true },
  ];

  const urutCapaian = Object.entries(indPerCapaian).sort((a, b) => b[1] - a[1]);
  const capaianLabel = (id) => smt.daftarCapaian.find((c) => c.id === id).pendek;
  const capaianPanel = [urutCapaian[0], urutCapaian[1], urutCapaian[urutCapaian.length - 2], urutCapaian[urutCapaian.length - 1]];

  const persenElemen = (id) => (100 * indPerElemen[id]) / smt.indikator.length;
  const ELEMEN_URUT = ["JD", "LS", "NAB"];
  const labelElemen = { NAB: "Nilai Agama dan Budi Pekerti", JD: "Jati Diri", LS: "Literasi dan STEAM" };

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
            nilai: persen((100 * sebaranSmt.M) / semuaNilaiSmt.length),
            label: "Karakter TKIT",
            nada: "ungu",
            chip: { teks: "Perlu Verifikasi", nada: "perhatian", ikon: "awas" },
            info: {
              cara: `Persentase nilai Muncul di rekap semester: ${ribuan(sebaranSmt.M)} dari ${ribuan(semuaNilaiSmt.length)} nilai (${smt.indikator.length} indikator × ${nTk} siswa). ${CARA_PERSEN_TK}`,
              sumber: SUMBER_TK_SMT,
              catatan: `Diberi tanda Perlu Verifikasi karena penilaian pekanan Juli baru ${desimal(julTk)}% Muncul (${julPB} Perlu Berlatih, ${julTM} Tidak Muncul), sedangkan rekap bulanan Agustus sampai November belum diisi. Kenaikan ke 100% belum bisa ditelusuri dari berkas.`,
            },
          },
          {
            ikon: "buku",
            nilai: desimal(nilaiSd),
            label: "Nilai SDIT",
            nada: "ungu",
            chip: { teks: `Harian ${desimal(harianSd)} · Ujian ${desimal(ujianSd)}`, nada: "aman", ikon: "cek" },
            info: {
              cara: `Tiap mapel dihitung dulu: rata-rata seluruh nilai siswa di mapel itu (nilai harian TP dan ujian ASAT/ASAS). Nilai SDIT = rata-rata ${mapel.length} nilai mapel, jadi tiap mapel berbobot sama. Harian = rata-rata ${mapel.length} rata-rata harian mapel; Ujian = rata-rata ${mapelUjian.length} mapel yang punya ujian (${tanpaUjian.join(", ")} belum punya ujian).`,
              sumber: SUMBER_SD_MAPEL,
              catatan: "Kolom rumus \"Nilai Akhir\" di Bahasa Inggris dan Bahasa Arab tidak dipakai karena turunan kolom lain.",
            },
          },
          {
            ikon: "bendera",
            nilai: String(perhatianTk + perhatianSd.length),
            label: "Siswa Perlu Perhatian",
            nada: perhatianTk + perhatianSd.length ? "bahaya" : "aman",
            chip: { teks: `TK ${perhatianTk} · SD ${perhatianSd.length}`, nada: perhatianSd.length ? "bahaya" : "aman", ikon: "orang" },
            info: {
              cara: `SD: siswa dihitung bila memenuhi salah satu: rata-rata nilai ujian di bawah 75 (${alasanHitung("ujian")} siswa), kebiasaan baik di rumah di bawah 60% (${alasanHitung("kebiasaan")} siswa), atau salat wajib di rumah di bawah 80% (${alasanHitung("salat")} siswa). Satu siswa bisa memenuhi lebih dari satu. TK: siswa yang punya nilai Perlu Berlatih atau Tidak Muncul di rekap semester.`,
              sumber: `${SUMBER_SD_MAPEL} ${SUMBER_SD_KB} ${SUMBER_SD_IB} ${SUMBER_TK_SMT}`,
              catatan: `Ambang 75, 60%, dan 80% ditetapkan Fammi untuk laporan ini dan menunggu konfirmasi yayasan. TK tercatat 0 karena rekap semester seragam Muncul; di pekanan Juli ada ${julSiswaBelumPenuh} siswa yang masih punya nilai Perlu Berlatih atau Tidak Muncul.`,
            },
          },
        ],
        kpiCatatan: { ikon: "siswa", teks: `${nTk + nSd} siswa · TKIT Kelompok B ${nTk} · SDIT Kelas 3 ${nSd}` },
        temuan: {
          label: "Temuan Utama",
          teks: `Rekap semester TKIT mencatat semua ${smt.indikator.length} indikator Muncul pada ${nTk} siswa, padahal penilaian pekanan Juli masih mencatat ${julPB + julTM} nilai Perlu Berlatih atau Tidak Muncul. Di SDIT kelas 3, nilai harian kuat, tetapi ujian IPAS hanya ${desimal(ipas.ujian)} padahal hariannya ${desimal(ipas.harian)}. Dua hal ini yang paling perlu dibahas yayasan bulan ini.`,
          info: {
            cara: "Ringkasan dari angka di halaman Karakter TKIT dan Akademik. Tidak ada hitungan baru di kartu ini.",
            sumber: `${SUMBER_TK_SMT} ${SUMBER_TK_JUL} ${SUMBER_SD_MAPEL}`,
          },
        },
        panel: [
          {
            jenis: "unit",
            kode: "TK",
            nama: "TKIT Assa'adah",
            sub: tkSub,
            status: { teks: "Perlu Verifikasi", nada: "perhatian" },
            baris: [
              { label: "Belum Ada Laporan Akademik", nilai: null, teks: "–", nada: "netral" },
              { label: "Karakter (Rekap Semester)", nilai: (100 * sebaranSmt.M) / semuaNilaiSmt.length, teks: persen((100 * sebaranSmt.M) / semuaNilaiSmt.length), nada: "aman" },
            ],
            info: {
              cara: `Karakter = persentase nilai Muncul di rekap semester (${ribuan(sebaranSmt.M)} dari ${ribuan(semuaNilaiSmt.length)}). Status Perlu Verifikasi karena rekap semester seragam Muncul, sedangkan pekanan Juli ${desimal(julTk)}% dan rekap bulanan belum lengkap.`,
              sumber: `${SUMBER_TK_SMT} ${SUMBER_TK_JUL}`,
              catatan: "Berkas TK tidak memuat nilai akademik, jadi baris akademik kosong.",
            },
          },
          {
            jenis: "unit",
            kode: "SD",
            nama: "SDIT Assa'adah",
            sub: sdSub,
            status: { teks: "Perlu Perhatian", nada: "perhatian" },
            baris: [
              { label: "Rata-rata Nilai Akademik", nilai: nilaiSd, teks: desimal(nilaiSd), nada: nadaDari(nilaiSd) },
              { label: "Kebiasaan Baik di Rumah", nilai: persenKebiasaan, teks: persen(persenKebiasaan), nada: nadaDari(persenKebiasaan) },
            ],
            info: {
              cara: `Nilai akademik = Nilai SDIT (rata-rata ${mapel.length} nilai mapel). Kebiasaan baik = hari kebiasaan tercatat dibagi hari yang mungkin, Desember sampai Juni, 12 kebiasaan. Status Perlu Perhatian karena ujian IPAS di bawah 75 dan ada ${perhatianSd.length} siswa perlu perhatian.`,
              sumber: `${SUMBER_SD_MAPEL} ${SUMBER_SD_KB}`,
              catatan: "Data SDIT yang masuk baru satu kelas (Kelas 3 Ibnu Khaldun), belum seluruh SDIT.",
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
            nilai: persen((100 * sebaranSmt.M) / semuaNilaiSmt.length),
            label: "Muncul di Rekap Semester",
            nada: "ungu",
            chip: { teks: `${ribuan(sebaranSmt.M)} dari ${ribuan(semuaNilaiSmt.length)} Nilai`, nada: "perhatian", ikon: "awas" },
            info: { cara: `${CARA_PERSEN_TK} ${smt.indikator.length} indikator × ${nTk} siswa = ${ribuan(semuaNilaiSmt.length)} nilai.`, sumber: SUMBER_TK_SMT, catatan: "Semua nilai bernilai 3, tanpa satu pun Perlu Berlatih atau Tidak Muncul. Perlu dicek guru apakah ini hasil penilaian atau isian bawaan." },
          },
          {
            ikon: "hati",
            nilai: persen(julTk),
            label: "Muncul di Pekanan Juli",
            nada: "ungu",
            chip: { teks: `${julM} dari ${rkp.length} Nilai`, nada: nadaDari(julTk), ikon: "cek" },
            info: { cara: `${CARA_PERSEN_TK} Yang dihitung kolom RKP (rekap pekan) tiap siswa untuk ${julIndikator} indikator yang dinilai di bulan Juli. ${rkpStrip} isian "-" (tidak dinilai) dibuang.`, sumber: SUMBER_TK_JUL, catatan: `Hasil Juli: ${julM} Muncul, ${julPB} Perlu Berlatih, ${julTM} Tidak Muncul.` },
          },
          {
            ikon: "ceklis",
            nilai: String(smt.indikator.length),
            label: "Indikator Dinilai",
            nada: "ungu",
            chip: { teks: `${smt.daftarCapaian.length} Capaian · 3 Elemen`, nada: "ungu", ikon: "cabang" },
            info: { cara: "Jumlah baris indikator (berawalan \"Anak mampu\") di rekap semester, dikelompokkan menurut capaian bernomor dan elemen di atasnya.", sumber: SUMBER_TK_SMT, catatan: `${tanpaKode.length} indikator tidak punya kode huruf, tapi tetap dihitung.` },
          },
        ],
        temuan: {
          label: "Temuan Karakter",
          teks: `Pekanan Juli mencatat ${julPB} nilai Perlu Berlatih dan ${julTM} Tidak Muncul, tersebar pada ${julSiswaBelumPenuh} dari ${nTk} siswa. Yang paling sering belum muncul adalah berdoa dalam setiap kegiatan (${doa[1].m} dari ${doa[1].n} siswa Muncul). Rekap semester mencatat semua Muncul, tetapi rekap bulanan Agustus sampai November belum diisi, jadi kenaikannya belum bisa ditelusuri.`,
          info: { cara: "Hitungan dari kolom RKP pekanan Juli per siswa dan per indikator, dibandingkan dengan rekap semester.", sumber: `${SUMBER_TK_JUL} ${SUMBER_TK_SMT}` },
        },
        panel: [
          {
            jenis: "kolom",
            ikon: "tren",
            judul: "Persentase Muncul Semester 1",
            kolom: kolomBulanTk,
            kaki: { ikon: "info", teks: "Agustus sampai November belum ada rekap" },
            info: { cara: `Juli: ${CARA_PERSEN_TK} dari kolom RKP pekanan. Smt: persentase Muncul di rekap semester. Agustus sampai November kosong karena rekap bulanan hanya terisi Juli, dan baru untuk ${bulananTk.siswa.length} dari ${nTk} siswa.`, sumber: `${SUMBER_TK_JUL} ${SUMBER_TK_SMT}` },
          },
          {
            jenis: "batang",
            ikon: "grafik",
            judul: "Muncul per Elemen · Pekanan Juli",
            baris: ELEMEN_URUT.map((id) => {
              const e = julPerElemen[id];
              const p = (100 * e.m) / e.n;
              return { label: labelElemen[id], nilai: p, teks: persen(p), nada: nadaDari(p), chip: { teks: `${e.m}/${e.n} Nilai`, nada: nadaDari(p) } };
            }),
            info: { cara: `Per elemen: jumlah RKP bernilai 3 dibagi jumlah RKP yang terisi di pekanan Juli. ${NADA}`, sumber: SUMBER_TK_JUL, catatan: "Di rekap semester ketiga elemen tercatat 100%." },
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
            chip: { teks: `Mei ${persen(kebiasaanBulan.Mei)} · Jun ${persen(kebiasaanBulan.Juni)}`, nada: nadaDari(kebiasaanBulan.Mei), ikon: "tren" },
            info: { cara: `${CARA_HARI} Dihitung atas 12 kebiasaan dan semua bulan Desember sampai Juni sekaligus.`, sumber: SUMBER_SD_KB, catatan: `Juni hanya ${juni} hari tercatat, jadi angka Juni belum sebanding dengan bulan penuh.` },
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
            info: { cara: `Per bulan: hari tercatat dibagi hari yang mungkin untuk keluarga yang mengisi bulan itu, 12 kebiasaan. Pembagi: Desember 31, Januari 31, Februari 28, Maret 31, April 30, Mei 31, Juni ${juni} hari.`, sumber: SUMBER_SD_KB, catatan: `Jumlah keluarga yang mengisi berbeda tiap bulan (${URUT_BULAN.map((b) => `${SINGKAT[b]} ${kebiasaan.keluargaPerBulan[b]}`).join(", ")}).` },
          },
          {
            jenis: "batang",
            ikon: "grafik",
            judul: "Kebiasaan Terkuat dan Terlemah",
            baris: [kebiasaanItem[0], kebiasaanItem[1], terlemah[1], terlemah[0]].map((k) => {
              const d = k.mei - k.des;
              return { label: k.nama.replace(/\s*max\.?.*$/i, ""), nilai: k.persen, teks: persen(k.persen), nada: nadaDari(k.persen), chip: { teks: `Des→Mei ${tanda(d)}`, nada: d >= 1 ? "aman" : d <= -5 ? "bahaya" : d <= -1 ? "perhatian" : "netral" } };
            }),
            info: { cara: `Persentase tiap kebiasaan, Desember sampai Juni digabung. Chip = persentase Mei dikurangi Desember (dua bulan penuh), dalam poin persen; abu-abu bila berubah kurang dari 1 poin. Juni tidak dipakai untuk selisih karena baru ${juni} hari. ${NADA}`, sumber: SUMBER_SD_KB },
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
            info: { cara: `Ujian = rata-rata ${ipas.jumlahUjian} kolom ASAS (TP 3 dan TP 4) untuk ${nSd} siswa. Harian = rata-rata ${ipas.jumlahTp} kolom TP. Selisih ${tanda(ipas.selisih)} poin.`, sumber: "Berkas SDIT, sheet \"IPAS\"." },
          },
          {
            ikon: "buku",
            nilai: desimal(nilaiSd),
            label: "Nilai SDIT",
            nada: "ungu",
            chip: { teks: `${mapel.length} Mapel`, nada: "ungu", ikon: "buku" },
            info: { cara: `Rata-rata ${mapel.length} nilai mapel; tiap nilai mapel = rata-rata seluruh nilai harian dan ujian siswa di mapel itu.`, sumber: SUMBER_SD_MAPEL, catatan: `Kolom M dan N di PLBJ tidak berjudul; dianggap ujian (ASAT) karena posisinya sama dengan kolom ujian di mapel lain. Satu nilai PAI tercatat 9, dipakai apa adanya.` },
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
              info: { cara: CARA_HARI, sumber: SUMBER_SD_IB, catatan: `Rata-rata dari tujuh persentase bulanan menghasilkan ${persen(rata(duhaBulan.map((x) => x.p)))}; angka ${persen(persenDuha)} dipakai karena tiap hari berbobot sama, termasuk Juni yang baru ${juni} hari.` },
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
          teks: `Dari ${smt.indikator.length} indikator TKIT, porsi terbesar ada di Jati Diri (${desimal(persenElemen("JD"))}%), lalu Literasi dan STEAM (${desimal(persenElemen("LS"))}%) dan Nilai Agama (${desimal(persenElemen("NAB"))}%). Capaian teknologi hanya punya ${indPerCapaian.LS6} indikator dan menghargai alam ${indPerCapaian.NAB4}, sehingga cakupannya paling tipis.`,
          info: { cara: "Porsi = jumlah indikator elemen dibagi total indikator, satu desimal supaya jumlahnya tepat 100%.", sumber: SUMBER_TK_SMT },
        },
        panel: [
          {
            jenis: "batang",
            ikon: "cincin",
            judul: "Sebaran Indikator TKIT",
            baris: ELEMEN_URUT.map((id, i) => ({ label: labelElemen[id], nilai: persenElemen(id), teks: `${indPerElemen[id]} Indikator · ${desimal(persenElemen(id))}%`, nada: ["ungu", "ungu-sedang", "ungu-muda"][i] })),
            kaki: { ikon: "info", teks: `${smt.indikator.length} indikator · ${smt.daftarCapaian.length} capaian · 3 elemen` },
            info: { cara: "Jumlah indikator per elemen dan porsinya dari total indikator rekap semester.", sumber: SUMBER_TK_SMT },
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
            nilai: persen((100 * sebaranSmt.M) / semuaNilaiSmt.length),
            label: "Nilai Seragam Rekap TK",
            nada: "perhatian",
            chip: { teks: `Juli ${persen(julTk)}`, nada: "perhatian", ikon: "info" },
            info: { cara: "Persentase nilai rekap semester yang bernilai 3 (Muncul).", sumber: `${SUMBER_TK_SMT} ${SUMBER_TK_JUL}`, catatan: `Pekanan Juli masih punya ${julPB} Perlu Berlatih dan ${julTM} Tidak Muncul.` },
          },
          {
            ikon: "kalender",
            nilai: `${bulananTk.siswa.length}/${nTk}`,
            label: "Siswa di Rekap Bulanan TK",
            nada: "bahaya",
            chip: { teks: `Baru ${bulananTk.bulanTerisi.join(", ")}`, nada: "bahaya", ikon: "galat" },
            info: { cara: "Jumlah nama siswa di sheet rekap bulanan, dan bulan yang punya isian nilai.", sumber: "Berkas TKIT, sheet \"rekap bulanan\"." },
          },
        ],
        temuan: {
          label: "Peringatan Dini",
          teks: `Rekap semester TKIT lengkap, tetapi daya serap belum dihitung, semua nilai seragam Muncul, dan rekap bulanan baru memuat ${bulananTk.siswa.length} dari ${nTk} siswa untuk bulan ${bulananTk.bulanTerisi.join(", ")}. Di berkas SDIT ada satu nilai PAI yang tampak salah ketik (${nilaiPai9.map((c) => c.teks.match(/bernilai (\d+)/)[1]).join(", ")}) dan rumus jumlah ibadah semester yang keliru. Sampai ini dibereskan, rekap TKIT belum bisa dipakai untuk melihat anak yang perlu dukungan.`,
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
            info: { cara: "Jumlah nilai 1, 2, dan 3 di seluruh sel siswa rekap semester.", sumber: SUMBER_TK_SMT, catatan: `Sebagai pembanding, pekanan Juli: ${julTM} TM, ${julPB} PB, ${julM} M.` },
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
              catatan: `Rumus daya serap: ${rumusSalah.map((r) => `=${r.rumus}`).join("; ")} (nilai maksimal ${nTk} siswa × 3 = ${nTk * 3}). Rumus Jumlah Ibadah Genap tidak menyertakan Desember dan kolom Duha menjumlah kolom Dzuhur Februari (AC). Juga ditemukan: ${tanpaNama.length} baris tanpa nama berisi angka di SD (dibuang), dan nilai PAI ${nilaiPai9.map((c) => c.teks.match(/bernilai (\d+)/)[1]).join(", ")} yang dipakai apa adanya.`,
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
            nilai: String(isuTk),
            label: "Isu Mutu Data TKIT",
            nada: "bahaya",
            chip: { teks: "Kepala TKIT", nada: "bahaya", ikon: "orang" },
            info: { cara: "Jumlah jenis masalah di berkas TKIT: daya serap kosong, rumus daya serap salah, indikator tanpa kode, nilai seragam, rekap bulanan belum lengkap.", sumber: "Berkas TKIT." },
          },
        ],
        temuan: {
          label: "Isu Prioritas Yayasan",
          butir: ["Tinjau pembelajaran dan soal ujian IPAS kelas 3", "Gerakan rumah: kurangi gadget, tambah membaca dan olahraga", "Verifikasi rekap semester TKIT, lengkapi rekap bulanan dan daya serap"],
          info: { cara: "Tiga isu dengan selisih terbesar dari harapan: nilai ujian terendah, kebiasaan terendah, dan masalah data yang menghalangi pemantauan TKIT. Urutan ini usulan Fammi untuk dibahas yayasan.", sumber: "Halaman Akademik, Karakter SDIT, dan Mutu Data." },
        },
        panel: [
          {
            jenis: "batang",
            ikon: "fokus",
            judul: "Ibadah dan Doa",
            baris: [
              { label: "Berdoa dalam Kegiatan · TKIT Juli", nilai: (100 * doa[1].m) / doa[1].n, teks: `${doa[1].m}/${doa[1].n} Siswa`, nada: nadaDari((100 * doa[1].m) / doa[1].n) },
              { label: "Salat Duha · SDIT", nilai: persenDuha, teks: persen(persenDuha), nada: nadaDari(persenDuha) },
              { label: "Salat Wajib · SDIT", nilai: persenWajib, teks: persen(persenWajib), nada: nadaDari(persenWajib) },
            ],
            info: { cara: `Berdoa: jumlah siswa dengan RKP Muncul pada indikator "berdoa dalam setiap kegiatan" di pekanan Juli. Salat: ${CARA_HARI}`, sumber: `${SUMBER_TK_JUL} ${SUMBER_SD_IB}`, catatan: "Di rekap semester TK, indikator berdoa tercatat Muncul untuk 13 siswa." },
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
    tk: { siswa: smt.siswa, sebaranSmt, indPerElemen, indPerCapaian, tanpaKode: tanpaKode.map((i) => i.teks), dayaSerapTerisi, rumusSalah, juli: { M: julM, PB: julPB, TM: julTM, strip: rkpStrip, perElemen: julPerElemen, perSiswa: julPerSiswa, perIndikator: julPerIndikator }, bulanan: bulananTk },
    sd: { siswa: siswaSd, hariJuni: juni, mapel, nilaiSd, harianSd, ujianSd, kebiasaan: { persen: persenKebiasaan, perBulan: kebiasaanBulan, item: kebiasaanItem, keluarga: kebiasaan.keluargaPerBulan }, ibadah: { wajib: persenWajib, duha: persenDuha, perSalat: Object.fromEntries(Object.entries(ibadah.perSalat).map(([k, o]) => [k, rasio(o)])), keluarga: ibadah.keluargaPerBulan, rumusJumlah: ibadah.rumusJumlah, wajibSiswa }, bpi: { sikap: { pos: sikapPos, tot: sikapTot }, lulus6, juz30, juz29, khatam, frek: bpi.frek }, perhatian: perhatianSd },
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
