// Tata letak PDF Laporan Karakter satu halaman A4 (panduan formula bagian 3, arsitektur 9.5).
//
// Berkas ini murni: tanpa pdf-lib, tanpa DOM, tanpa Supabase. Masukannya isi siswa dan fungsi
// pengukur lebar teks; keluarannya daftar gambar (kotak, teks, ikon, batang, QR, logo) dalam
// milimeter dengan titik asal di kiri atas halaman, ditambah daftar `luber`. Penggambar di
// gambarPdf.js hanya menyalin daftar itu ke pdf-lib, jadi semua keputusan ukuran, pembungkusan,
// dan pemotongan bisa diuji `node --test`.
//
// Ukuran mengikuti template HTML bundle (pdf_template.py): halaman 210 x 297 mm, tepi 13/13/12,
// celah 4,2 mm, kartu bersudut 4 mm bergaris 1px, huruf Google Sans Flex 400/500/600. Angka dan teks
// dibaca dari dataset dan template; tidak ada yang dihitung ulang di sini selain memotong daftar
// yang sudah urut (Top N, perlu perhatian) sesuai batas template.

import { RASIO_TTD } from "../bersama/ttd.js";
import { formatPersen, isiLabel, kalimatBeritaBaik } from "../lib/tampil.js";
import { heksKategori, heksNir, tokenKategori, warnaOrangTua } from "../bersama/warna.js";
import { karakterBelumDinilai } from "../rapor/raporAlat.js";
import { daftarWaliKelas } from "../lib/teks.js";

/** Nama wali kelas untuk kolom tanda tangan: paling banyak dua, minimal satu kolom (boleh kosong). */
function daftarWaliKelasPdf(teks) {
  const daftar = daftarWaliKelas(teks).slice(0, MAKS_WALI_KELAS);
  return daftar.length ? daftar : [""];
}

/** Milimeter per poin dan per piksel CSS. */
export const MM_PER_PT = 25.4 / 72;
export const MM_PER_PX = 25.4 / 96;

export const HALAMAN = Object.freeze({ lebar: 210, tinggi: 297 });
export const TEPI = Object.freeze({ atas: 13, kanan: 13, bawah: 12, kiri: 13 });
const LEBAR_ISI = HALAMAN.lebar - TEPI.kiri - TEPI.kanan;

/** Metrik vertikal Google Sans Flex statis (useTypoMetrics): naik 1932, turun 572 per 2000. */
const NAIK = 0.966;
const TURUN = 0.286;
const TINGGI_NORMAL = NAIK + TURUN;
/**
 * Tinggi baris bawaan. Tinggi "normal" Google Sans Flex (1,252) terlalu renggang untuk satu
 * halaman A4, jadi baris tanpa lh eksplisit memakai 1,15 seperti line-height CSS; garis dasar
 * tetap di tengah kotak baris menurut metrik font.
 */
const LH_BAWAAN = 1.15;

const GARIS = MM_PER_PX; // 1px
const RADIUS_KARTU = 4;
const KOTAK_IKON = 9;
const RADIUS_IKON = 2;
const UKURAN_IKON = 18 * MM_PER_PX;
const LEBAR_QR_KARTU = 60;
const SISI_QR = 20;
const LEBAR_BATANG_MINI = 30;
const TINGGI_BATANG_MINI = 2.6;
const TINGGI_BATANG = 3.2;
const RADIUS_BATANG = 2;
const ELIPSIS = "\u2026";

/**
 * Tingkat kerapatan. Dipakai berurutan sampai isi muat satu halaman: celah antarbagian, tinggi
 * kartu tanda tangan, dan ruang tanda tangan (`ruang`, mm) menyusut lebih dulu, baru setelah itu
 * batas baris teks data diperketat.
 */
const KERAPATAN = Object.freeze([
  { celah: 4.2, ttd: 38, ruang: 10, gambarTtd: 16, pp: 3.4, ketat: false },
  { celah: 3.6, ttd: 34, ruang: 8, gambarTtd: 14, pp: 3.0, ketat: false },
  { celah: 3.0, ttd: 31, ruang: 7, gambarTtd: 13, pp: 2.6, ketat: false },
  { celah: 2.4, ttd: 28, ruang: 6, gambarTtd: 12, pp: 2.2, ketat: false },
  { celah: 2.0, ttd: 26, ruang: 5, gambarTtd: 11, pp: 1.8, ketat: false },
  { celah: 2.0, ttd: 26, ruang: 5, gambarTtd: 11, pp: 1.6, ketat: true },
]);

/**
 * Bingkai gambar tanda tangan wali kelas: lebar paling banyak RASIO_TTD x tinggi (`gambarTtd` di
 * KERAPATAN, mm) dan tidak pernah melebihi lebar kolom. Gambar dipasang utuh di dalamnya (rasio
 * asli, rata tengah, menempel ke bawah dekat nama), jadi tanda tangan selebar atau setinggi apa pun
 * tidak pernah keluar kolom. Dashboard memakai rasio yang sama untuk pratinjau.
 */
export { RASIO_TTD };

/**
 * Aturan tiap slot teks: ukuran dasar (pt), ukuran minimum (pt), dan jumlah baris maksimum.
 * `barisKetat` dipakai pada kerapatan terakhir. Turun dari dasar ke minimum tidak dihitung luber;
 * yang dihitung luber hanya teks yang tetap tidak muat pada ukuran minimum lalu dipotong.
 */
export const SLOT = Object.freeze({
  judul: { ukuran: 11, min: 8, baris: 1, berat: 600 },
  sekolah: { ukuran: 9.5, min: 6, baris: 5, nyaman: 2, barisKetat: 2, berat: 400 },
  tempat: { ukuran: 9.5, min: 6, baris: 3, nyaman: 1, berat: 600 },
  tanggal: { ukuran: 9.5, min: 6, baris: 2, nyaman: 1, berat: 400 },
  nama: { ukuran: 11, min: 7, baris: 2, berat: 600 },
  kelas: { ukuran: 9.5, min: 6, baris: 6, nyaman: 2, barisKetat: 2, berat: 400 },
  qr_judul: { ukuran: 9.5, min: 7, baris: 1, berat: 500 },
  qr_sub: { ukuran: 8.5, min: 6.5, baris: 4, berat: 400 },
  qr_ganti: { ukuran: 7, min: 5.5, baris: 3, berat: 400 },
  judul_kartu: { ukuran: 10.5, min: 8, baris: 1, berat: 500 },
  angka: { ukuran: 9.5, min: 7, baris: 1, berat: 400 },
  statistik: { ukuran: 10, min: 7.5, baris: 1, berat: 400 },
  pil: { ukuran: 9, min: 7, baris: 1, berat: 500 },
  berita_baik: { ukuran: 9.8, min: 7.5, baris: 10, barisKetat: 6, berat: 400 },
  top_nama: { ukuran: 9.5, min: 7.5, baris: 1, berat: 500 },
  top_ket: { ukuran: 8.5, min: 7, baris: 1, berat: 400 },
  pp_karakter: { ukuran: 8.5, min: 7, baris: 1, berat: 500 },
  pp_kategori: { ukuran: 8.5, min: 7, baris: 1, berat: 500 },
  pp_teks: { ukuran: 9, min: 7, baris: 2, nyaman: 1, berat: 400 },
  kosong: { ukuran: 9.5, min: 7, baris: 2, berat: 400 },
  ttd_label: { ukuran: 9.5, min: 7, baris: 1, berat: 400 },
  ttd_nama: { ukuran: 9, min: 6, baris: 4, nyaman: 2, barisKetat: 2, berat: 600 },
});

/**
 * Pecah isian wali kelas jadi daftar nama. Satu kelas boleh punya dua wali kelas; disimpan dalam
 * satu teks dengan pemisah titik koma (lihat gabungWaliKelas di lib/teks.js). Lebih dari dua
 * tidak pernah lolos validasi kelengkapan, tetapi tetap dipotong di sini sebagai penjaga.
 */
export const MAKS_WALI_KELAS = 2;

// ---------------------------------------------------------------------------------------------
// Teks

/**
 * Teks data dirapikan sebelum diukur: karakter kendali dan spasi beruntun jadi satu spasi.
 * Tidak ada HTML di jalur ini; teks digambar apa adanya sebagai glif.
 */
export function bersihkanTeks(teks) {
  // eslint-disable-next-line no-control-regex
  return String(teks ?? "").replace(/[\u0000-\u001F\u007F-\u009F\u2028\u2029]+/g, " ").replace(/\s+/g, " ").trim();
}

/** Tinggi satu baris (mm) untuk ukuran pt dan tinggi baris relatif (null = normal font). */
export function tinggiBaris(ukuran, lh = null) {
  return (lh ?? LH_BAWAAN) * ukuran * MM_PER_PT;
}

/** Jarak dari atas kotak baris ke garis dasar (mm), seperti kotak baris CSS. */
export function garisDasar(ukuran, lh = null) {
  const tinggi = lh ?? LH_BAWAAN;
  return ((tinggi - TINGGI_NORMAL) / 2 + NAIK) * ukuran * MM_PER_PT;
}

/** Pecah kata yang lebih lebar dari `lebar` per karakter (code point). */
function pecahKata(kata, lebar, ukur) {
  const hasil = [];
  let baris = "";
  for (const ch of kata) {
    if (baris && ukur(baris + ch) > lebar) {
      hasil.push(baris);
      baris = ch;
    } else baris += ch;
  }
  if (baris) hasil.push(baris);
  return hasil;
}

/**
 * Bungkus teks ke baris selebar paling banyak `lebar` mm, rakus per kata. Kata yang sendirian
 * sudah lebih lebar dipecah per karakter (nama tanpa spasi, teks uji ekstrem).
 * @param {string} teks
 * @param {number} lebar
 * @param {(t: string) => number} ukur lebar teks dalam mm
 * @returns {string[]}
 */
export function bungkusTeks(teks, lebar, ukur) {
  const bersih = bersihkanTeks(teks);
  if (!bersih) return [];
  const hasil = [];
  let baris = "";
  for (const kata of bersih.split(" ")) {
    const calon = baris ? `${baris} ${kata}` : kata;
    if (ukur(calon) <= lebar) {
      baris = calon;
      continue;
    }
    if (baris) hasil.push(baris);
    if (ukur(kata) <= lebar) {
      baris = kata;
    } else {
      const potongan = pecahKata(kata, lebar, ukur);
      hasil.push(...potongan.slice(0, -1));
      baris = potongan[potongan.length - 1] ?? "";
    }
  }
  if (baris) hasil.push(baris);
  return hasil;
}

/** Potong teks satu baris dengan elipsis sampai muat `lebar`. */
export function potongElipsis(teks, lebar, ukur) {
  const t = bersihkanTeks(teks);
  if (ukur(t) <= lebar) return t;
  const ch = Array.from(t);
  let rendah = 0;
  let tinggi = ch.length;
  while (rendah < tinggi) {
    const tengah = Math.ceil((rendah + tinggi) / 2);
    if (ukur(ch.slice(0, tengah).join("").trimEnd() + ELIPSIS) <= lebar) rendah = tengah;
    else tinggi = tengah - 1;
  }
  return ch.slice(0, rendah).join("").trimEnd() + ELIPSIS;
}

/**
 * Pasang teks ke kotak. Tahap 1: ukuran dasar turun ke minimum (langkah 0,25 pt) dengan paling
 * banyak `nyaman` baris (bawaan sama dengan `baris`). Tahap 2: pada ukuran minimum, sampai
 * `baris` baris. Dengan begitu teks panjang mengecil dulu sebelum memakan banyak baris, sehingga
 * tinggi halaman tetap terkendali. Bila tetap tidak muat, baris terakhir dipotong elipsis dan
 * `luber` bernilai true.
 * @param {string} teks
 * @param {{ lebar: number, ukuran: number, min: number, baris: number, nyaman?: number, berat: number }} aturan
 * @param {(t: string, berat: number, ukuran: number) => number} ukur
 * @returns {{ baris: string[], ukuran: number, luber: boolean }}
 */
export function pasTeks(teks, aturan, ukur) {
  const { lebar, ukuran, min, baris: maks, berat } = aturan;
  const nyaman = Math.min(aturan.nyaman ?? maks, maks);
  if (!bersihkanTeks(teks)) return { baris: [], ukuran, luber: false };
  for (let s = ukuran; s >= min - 1e-9; s = Math.round((s - 0.25) * 100) / 100) {
    const baris = bungkusTeks(teks, lebar, (t) => ukur(t, berat, s));
    if (baris.length <= nyaman) return { baris, ukuran: s, luber: false };
  }
  const ukurMin = (t) => ukur(t, berat, min);
  const semua = bungkusTeks(teks, lebar, ukurMin);
  if (semua.length <= maks) return { baris: semua, ukuran: min, luber: false };
  const tetap = semua.slice(0, maks - 1);
  const sisa = semua.slice(maks - 1).join(" ");
  return { baris: [...tetap, potongElipsis(sisa, lebar, ukurMin)], ukuran: min, luber: true };
}

/** Lebar satu potongan baris campuran pada ukuran `s`: jarak depan (dalam lebar spasi) + teks. */
function lebarPotongan(p, s, ukur) {
  return (p.spasi ? p.spasi * ukur(" ", p.berat, s) : 0) + (p.teks ? ukur(p.teks, p.berat, s) : 0);
}

/**
 * Pasang satu baris berisi beberapa potongan (mis. angka tebal lalu label). Semua potongan
 * mengecil bersama; bila pada ukuran minimum tetap terlalu lebar, potongan terakhir dipotong.
 * @param {Array<{teks: string, berat: number, warna: string, spasi?: number}>} potongan
 *   spasi: jumlah lebar spasi sebelum potongan (pengganti spasi di dalam teks).
 */
export function pasBarisCampur(potongan, { lebar, ukuran, min }, ukur) {
  const bersih = potongan.map((p) => ({ ...p, teks: bersihkanTeks(p.teks) }));
  const lebarDi = (s) => bersih.reduce((j, p) => j + lebarPotongan(p, s, ukur), 0);
  for (let s = ukuran; s >= min - 1e-9; s = Math.round((s - 0.25) * 100) / 100) {
    if (lebarDi(s) <= lebar) return { potongan: bersih, ukuran: s, luber: false };
  }
  const akhir = bersih[bersih.length - 1];
  const sisaLebar = lebar - lebarDi(min) + ukur(akhir.teks, akhir.berat, min);
  akhir.teks = sisaLebar > 0 ? potongElipsis(akhir.teks, sisaLebar, (t) => ukur(t, akhir.berat, min)) : "";
  return { potongan: bersih, ukuran: min, luber: true };
}

// ---------------------------------------------------------------------------------------------
// Isi (dari dataset dan template; tidak menghitung angka baru)

/**
 * Karakter Top N siswa: awalan `top_karakter` (sudah urut di mesin), dipotong `top_n` template
 * sebagai penjaga. Nama dari template, persen dan bendera tercapai dari data.
 */
export function pilihTop(data, template) {
  const n = template?.aturan?.top_n ?? 3;
  const nama = new Map((template?.instrumen?.karakter ?? []).map((k) => [k.kode, k.nama]));
  const karakter = new Map((data?.karakter ?? []).map((k) => [k.kode, k]));
  return (data?.top_karakter ?? []).slice(0, n).filter((kode) => karakter.has(kode)).map((kode) => {
    const k = karakter.get(kode);
    return {
      kode,
      nama: nama.get(kode) ?? kode,
      persen: k.persen ?? null,
      tercapai: !!k.tercapai,
      jumlah_indikator: k.jumlah_indikator ?? 0,
      // Aturan yang sama dengan rapor web: tanpa indikator dinilai berarti belum dinilai,
      // walau mode `belum_dinilai_dalam_rata = nol` membuat persennya 0.
      belum: karakterBelumDinilai(k),
    };
  });
}

/**
 * Indikator perlu perhatian untuk PDF: `perlu_perhatian_pdf` bila ada (dataset wali kelas),
 * selain itu awalan `perlu_perhatian` (data publik); keduanya dipotong `maks_perlu_perhatian_pdf`.
 */
export function pilihPerluPerhatian(data, template) {
  const maks = template?.aturan?.maks_perlu_perhatian_pdf ?? 3;
  const daftar = Array.isArray(data?.perlu_perhatian_pdf) ? data.perlu_perhatian_pdf : data?.perlu_perhatian ?? [];
  const indikator = new Map((data?.indikator ?? []).map((i) => [i.kode, i]));
  const teks = new Map();
  const namaKarakter = new Map();
  for (const k of template?.instrumen?.karakter ?? []) {
    namaKarakter.set(k.kode, k.nama);
    for (const i of k.indikator ?? []) teks.set(i.kode, { teks: i.teks, karakter: k.kode });
  }
  const tingkat = new Map((template?.skala?.tingkat ?? []).map((t) => [t.kode, t]));
  return daftar.slice(0, maks).map((kode) => {
    const i = indikator.get(kode) ?? {};
    const ti = teks.get(kode) ?? {};
    const tk = tingkat.get(i.kategori) ?? {};
    return {
      kode,
      karakter: namaKarakter.get(i.karakter ?? ti.karakter) ?? "",
      teks: ti.teks ?? kode,
      kategori: tk.label ?? i.kategori ?? "",
      warna: tk.warna ?? "merah",
      persen: i.persen ?? null,
      belum: !!i.belum_dinilai,
    };
  });
}

/** Persen untuk lebar batang (0..100); null jadi 0. */
function lebarPersen(p) {
  return typeof p === "number" && Number.isFinite(p) ? Math.max(0, Math.min(100, p)) : 0;
}

/**
 * Isi PDF satu siswa: semua teks sudah jadi, siap dipasang ke tata letak.
 * @param {{ template: object, periode: object, kelas: object, siswa: { nama: string, data: object }, tautan?: string|null }} m
 */
export function isiPdf({ template, periode, kelas, siswa, tautan }) {
  const tt = template ?? {};
  const tampilan = tt.tampilan ?? {};
  const label = tampilan.label ?? {};
  const aturanBulat = tt.aturan?.pembulatan ?? {};
  const data = siswa?.data ?? {};
  const sekolah = periode?.identitas?.sekolah_nama ?? periode?.sekolah_nama ?? "";
  const persen = (p) => (p == null ? label.nilai_belum_dinilai ?? "" : formatPersen(p, aturanBulat));
  const jumlahPp = data.jumlah_perlu_perhatian ?? (data.perlu_perhatian ?? []).length;

  return {
    judul: tampilan.judul_pdf ?? "",
    sekolah,
    tempat: periode?.tempat ?? "",
    tanggal: periode?.tanggal ?? "",
    nama: siswa?.nama ?? data.nama ?? "",
    kelas: isiLabel(tampilan.format_kelas ?? "{kelas}", { kelas: kelas?.label ?? "", sekolah }),
    tautan: tautan ?? null,
    qr: { judul: label.scan_qr ?? "", sub: label.scan_qr_sub ?? "", ganti: label.qr_menyusul ?? "" },
    pencapaian: {
      judul: label.pencapaian ?? "",
      persen: lebarPersen(data.nilai_akhir_persen),
      angka: persen(data.nilai_akhir_persen),
      tercapai: label.tercapai ?? "",
      jumlahPp: String(jumlahPp),
      perluPerhatian: label.perlu_perhatian ?? "",
    },
    statistik: [
      { ikon: "favorite", tebal: isiLabel(label.x_dari_n_karakter ?? "", { x: data.karakter_tercapai ?? 0, n: data.total_karakter ?? 0 }), ket: label.sudah_tercapai ?? "", slot: "label.x_dari_n_karakter" },
      { ikon: "extension", tebal: isiLabel(label.x_dari_n_indikator ?? "", { x: data.indikator_tercapai ?? 0, n: data.total_indikator ?? 0 }), ket: label.sudah_tercapai ?? "", slot: "label.x_dari_n_indikator" },
    ],
    beritaBaik: { judul: label.berita_baik ?? "", kalimat: kalimatBeritaBaik(data, tt) },
    top: {
      judul: isiLabel(label.top_karakter ?? "", { n: tt.aturan?.top_n ?? 3 }),
      kosong: label.nilai_belum_dinilai ?? "",
      daftar: pilihTop(data, tt).map((k) => ({
        nama: k.nama,
        angka: k.belum ? label.nilai_belum_dinilai ?? "" : persen(k.persen),
        persen: k.belum ? 0 : lebarPersen(k.persen),
        warna: k.belum ? "abu" : k.tercapai ? "hijau" : "merah",
        ket: isiLabel(label.n_indikator ?? "{n}", { n: k.jumlah_indikator }),
      })),
    },
    perluPerhatian: {
      judul: label.perlu_perhatian_pdf ?? "",
      kosong: label.perlu_perhatian_kosong ?? "",
      // Tanpa persen dan tanpa batang (keputusan pemilik produk 2026-12-17): cukup karakter,
      // kategori, dan teks indikatornya.
      daftar: pilihPerluPerhatian(data, tt).map(({ kode, karakter, teks, kategori, warna }) => ({ kode, karakter, teks, kategori, warna })),
    },
    // Kolom tanda tangan mengikuti jumlah wali kelas: satu wali kelas tiga kolom, dua wali kelas
    // empat kolom (keputusan pemilik produk 2026-12-17).
    ttd: [
      { label: label.ttd_orang_tua ?? "", nama: "", slot: null, idLabel: "label.ttd_orang_tua" },
      ...daftarWaliKelasPdf(kelas?.wali_kelas_nama ?? kelas?.wali_kelas).map((nama) => ({ label: label.ttd_wali_kelas ?? "", nama, slot: "wali_kelas", idLabel: "label.ttd_wali_kelas" })),
      { label: label.ttd_kepala_sekolah ?? "", nama: periode?.kepala_sekolah ?? "", slot: "kepala_sekolah", idLabel: "label.ttd_kepala_sekolah" },
    ],
  };
}

// ---------------------------------------------------------------------------------------------
// Tata letak

/** Warna token ke hex (penggambar tidak tahu nama token). */
const H = (nama) => heksNir(nama);

function kotak(x, y, w, h, { isi = null, garis = null, r = 0, putus = null } = {}) {
  return { jenis: "kotak", x, y, w, h, r: Math.min(r, w / 2, h / 2), isi, garis, tebalGaris: garis ? GARIS : 0, putus };
}

function teks(x, y, isi, ukuran, berat, warna) {
  return { jenis: "teks", x, y, teks: isi, ukuran, berat, warna };
}

function batang(x, y, w, h, persen, warnaIsi) {
  const out = [kotak(x, y, w, h, { isi: H("abu"), r: RADIUS_BATANG })];
  const lebar = (w * persen) / 100;
  if (lebar > 0) out.push(kotak(x, y, lebar, h, { isi: warnaIsi, r: RADIUS_BATANG }));
  return out;
}

function ikonKotak(x, y, nama, latar, warna) {
  const o = (KOTAK_IKON - UKURAN_IKON) / 2;
  return [kotak(x, y, KOTAK_IKON, KOTAK_IKON, { isi: latar, r: RADIUS_IKON }), { jenis: "ikon", nama, x: x + o, y: y + o, ukuran: UKURAN_IKON, warna }];
}

/**
 * Susun seluruh halaman.
 * @param {ReturnType<typeof isiPdf>} isi
 * @param {(t: string, berat: number, ukuran: number) => number} ukur lebar teks (mm)
 * @param {{ logo?: { lebar: number, tinggi: number } | null, matriksQr?: boolean[][] | null,
 *   ttd?: { lebar: number, tinggi: number } | null, ttdKepsek?: { lebar: number, tinggi: number } | null }} [opsi]
 *   logo, ttd, ttdKepsek: ukuran asli gambar (piksel atau satuan apa pun, hanya rasionya yang
 *   dipakai). ttd dipasang di kolom wali kelas pertama, ttdKepsek di kolom kepala sekolah,
 *   keduanya di dalam bingkai RASIO_TTD.
 * @returns {{ gambar: object[], luber: string[], tinggiIsi: number, kerapatan: number }}
 */
export function susunHalaman(isi, ukur, opsi = {}) {
  let hasil = null;
  for (let i = 0; i < KERAPATAN.length; i++) {
    hasil = susunDengan(isi, ukur, opsi, KERAPATAN[i]);
    hasil.kerapatan = i;
    if (hasil.muat) break;
  }
  const luber = [...hasil.luber];
  if (!hasil.muat) luber.push("halaman");
  return { gambar: hasil.gambar, luber: [...new Set(luber)], tinggiIsi: hasil.tinggiIsi, kerapatan: hasil.kerapatan };
}

function susunDengan(isi, ukur, opsi, rapat) {
  const gambar = [];
  const luber = [];
  const { celah, ketat } = rapat;
  const pas = (nilai, slotNama, lebar, idLuber, ubah = {}) => {
    const a = { ...SLOT[slotNama], ...ubah };
    if (ketat && a.barisKetat) {
      a.baris = a.barisKetat;
      a.nyaman = Math.min(a.nyaman ?? a.baris, a.baris);
    }
    const h = pasTeks(nilai, { ...a, lebar }, ukur);
    if (h.luber && idLuber) luber.push(idLuber);
    return { ...h, berat: a.berat };
  };
  // Teks bertumpuk mulai `y` (atas kotak baris pertama). Mengembalikan tinggi blok.
  const tulisBlok = (h, x, y, warna, { lh = null, rata = "kiri", lebar = 0 } = {}) => {
    const t = tinggiBaris(h.ukuran, lh);
    h.baris.forEach((b, n) => {
      const w = ukur(b, h.berat, h.ukuran);
      const xx = rata === "kanan" ? x + lebar - w : rata === "tengah" ? x + (lebar - w) / 2 : x;
      gambar.push(teks(xx, y + n * t + garisDasar(h.ukuran, lh), b, h.ukuran, h.berat, warna));
    });
    return h.baris.length * t;
  };
  const tinggiBlok = (h, lh = null) => h.baris.length * tinggiBaris(h.ukuran, lh);

  const X0 = TEPI.kiri;
  let y = TEPI.atas;

  // ---- Kepala: logo | judul / sekolah ............ tempat / tanggal
  const LH_TANGGAL = 1.45;
  const lebarKanan = 62;
  const hTempat = pas(isi.tempat, "tempat", lebarKanan, "tempat_tanggal");
  const hTanggal = pas(isi.tanggal, "tanggal", lebarKanan, "tempat_tanggal");
  const lebarKananAktual = Math.max(0, ...[...hTempat.baris.map((b) => ukur(b, hTempat.berat, hTempat.ukuran)), ...hTanggal.baris.map((b) => ukur(b, hTanggal.berat, hTanggal.ukuran))]);
  const tKanan = tinggiBlok(hTempat, LH_TANGGAL) + tinggiBlok(hTanggal, LH_TANGGAL);

  let xTeks = X0;
  let logo = null;
  if (opsi.logo && opsi.logo.lebar > 0 && opsi.logo.tinggi > 0) {
    const tinggiLogo = 9;
    const lebarLogo = Math.min(45, (tinggiLogo * opsi.logo.lebar) / opsi.logo.tinggi);
    logo = { lebar: lebarLogo, tinggi: Math.min(tinggiLogo, (lebarLogo * opsi.logo.tinggi) / opsi.logo.lebar) };
    xTeks = X0 + lebarLogo + 4 + GARIS + 4;
  }
  const lebarKiri = HALAMAN.lebar - TEPI.kanan - (lebarKananAktual > 0 ? lebarKananAktual + 6 : 0) - xTeks;
  const hJudul = pas(isi.judul, "judul", lebarKiri, "judul");
  const hSekolah = pas(isi.sekolah, "sekolah", lebarKiri, "sekolah");
  const tKiri = tinggiBlok(hJudul) + (hSekolah.baris.length ? 1 + tinggiBlok(hSekolah) : 0);
  const tKepala = Math.max(logo ? logo.tinggi : 0, logo ? 10 : 0, tKiri, tKanan);
  if (logo) {
    gambar.push({ jenis: "logo", x: X0, y: y + (tKepala - logo.tinggi) / 2, w: logo.lebar, h: logo.tinggi });
    gambar.push(kotak(X0 + logo.lebar + 4, y + (tKepala - 10) / 2, GARIS, 10, { isi: H("abu") }));
  }
  let yk = y + (tKepala - tKiri) / 2;
  yk += tulisBlok(hJudul, xTeks, yk, H("tinta"));
  if (hSekolah.baris.length) tulisBlok(hSekolah, xTeks, yk + 1, H("tinta"));
  let yd = y + (tKepala - tKanan) / 2;
  const xKanan = HALAMAN.lebar - TEPI.kanan - lebarKanan;
  yd += tulisBlok(hTempat, xKanan, yd, H("tinta"), { lh: LH_TANGGAL, rata: "kanan", lebar: lebarKanan });
  tulisBlok(hTanggal, xKanan, yd, H("tinta"), { lh: LH_TANGGAL, rata: "kanan", lebar: lebarKanan });
  y += tKepala + 1.5 + celah;

  // ---- Baris 1: identitas siswa | QR
  const wId = LEBAR_ISI - celah - LEBAR_QR_KARTU;
  const xNama = X0 + 4.5 + KOTAK_IKON + 3.5;
  const hNama = pas(isi.nama, "nama", X0 + wId - 4.5 - xNama, "nama");
  const tAtas = 4 + Math.max(KOTAK_IKON, tinggiBlok(hNama)) + 4;
  const hKelas = pas(isi.kelas, "kelas", wId - 9, "kelas");
  const tBawah = 4 + Math.max(tinggiBlok(hKelas), tinggiBaris(SLOT.kelas.ukuran)) + 4;
  const tId = GARIS + tAtas + GARIS + tBawah + GARIS;

  const xQr = X0 + wId + celah;
  // Lebar teks QR dibuat sempit supaya "Untuk melihat / Rapor Karakter / lebih lengkap" pecah
  // tiga baris seperti contoh hasil; sisanya jadi zona sepi di kiri kode QR.
  const lebarTeksQr = LEBAR_QR_KARTU - 9 - SISI_QR - 7;
  const IKON_QR = 4.2;
  const hQrJudul = pas(isi.qr.judul, "qr_judul", lebarTeksQr - IKON_QR - 1.5, "label.scan_qr");
  const hQrSub = pas(isi.qr.sub, "qr_sub", lebarTeksQr, "label.scan_qr_sub");
  const tQrTeks = tinggiBlok(hQrJudul) + 2.5 + tinggiBlok(hQrSub, 1.35);
  const tQr = GARIS + 4 + Math.max(SISI_QR, tQrTeks) + 4 + GARIS;
  const tBaris1 = Math.max(tId, tQr);

  gambar.push(kotak(X0, y, wId, tBaris1, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
  const yIkonId = y + GARIS + 4 + (tAtas - 8 - KOTAK_IKON) / 2;
  gambar.push(...ikonKotak(X0 + 4.5, yIkonId, "person", H("ungu"), H("putih")));
  tulisBlok(hNama, xNama, y + GARIS + 4 + (tAtas - 8 - tinggiBlok(hNama)) / 2, H("tinta"));
  gambar.push(kotak(X0 + GARIS, y + GARIS + tAtas, wId - 2 * GARIS, GARIS, { isi: H("abu") }));
  tulisBlok(hKelas, X0 + 4.5, y + 2 * GARIS + tAtas + 4, H("tinta"));

  gambar.push(kotak(xQr, y, LEBAR_QR_KARTU, tBaris1, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
  let yq = y + (tBaris1 - tQrTeks) / 2;
  {
    const tJudulQr = tinggiBlok(hQrJudul);
    const yIkonQr = yq + (tinggiBaris(hQrJudul.ukuran) - IKON_QR) / 2;
    if (hQrJudul.baris.length) gambar.push({ jenis: "ikon", nama: "info", x: xQr + 4.5, y: yIkonQr, ukuran: IKON_QR, warna: H("ungu") });
    tulisBlok(hQrJudul, xQr + 4.5 + IKON_QR + 1.5, yq, H("ungu"));
    yq += tJudulQr;
  }
  tulisBlok(hQrSub, xQr + 4.5, yq + 2.5, H("tinta"), { lh: 1.35 });
  const xKodeQr = xQr + LEBAR_QR_KARTU - 4.5 - SISI_QR;
  const yKodeQr = y + (tBaris1 - SISI_QR) / 2;
  if (isi.tautan && opsi.matriksQr) {
    gambar.push({ jenis: "qr", x: xKodeQr, y: yKodeQr, sisi: SISI_QR, matriks: opsi.matriksQr, isi: isi.tautan, warna: H("tinta") });
  } else {
    gambar.push(kotak(xKodeQr, yKodeQr, SISI_QR, SISI_QR, { garis: H("abu-teks"), r: 2, putus: [1, 0.8] }));
    const hGanti = pas(isi.qr.ganti, "qr_ganti", SISI_QR - 2, "label.qr_menyusul");
    tulisBlok(hGanti, xKodeQr + 1, yKodeQr + (SISI_QR - tinggiBlok(hGanti)) / 2, H("abu-teks"), { rata: "tengah", lebar: SISI_QR - 2 });
  }
  y += tBaris1 + celah;

  // ---- Pencapaian
  const lebarDalam = LEBAR_ISI - 9;
  const judulKartu = (x0, y0, lebar, ikon, latar, warnaIkon, judul, idLuber) => {
    gambar.push(...ikonKotak(x0, y0, ikon, latar, warnaIkon));
    const h = pas(judul, "judul_kartu", lebar - KOTAK_IKON - 3.5, idLuber);
    tulisBlok(h, x0 + KOTAK_IKON + 3.5, y0 + (KOTAK_IKON - tinggiBlok(h)) / 2, H("tinta"));
  };
  const p = isi.pencapaian;
  const kakiKiri = [
    { teks: p.angka, berat: 600, warna: H("tinta") },
    { teks: p.tercapai, berat: 400, warna: H("tinta"), spasi: 1 },
  ];
  const kakiKanan = [
    { teks: p.jumlahPp, berat: 600, warna: H("tinta") },
    { teks: p.perluPerhatian, berat: 400, warna: H("tinta"), spasi: 1 },
  ];
  const kk = pasBarisCampur(kakiKiri, { lebar: lebarDalam / 2 - 2, ukuran: SLOT.angka.ukuran, min: SLOT.angka.min }, ukur);
  const kn = pasBarisCampur(kakiKanan, { lebar: lebarDalam / 2 - 2, ukuran: SLOT.angka.ukuran, min: SLOT.angka.min }, ukur);
  if (kk.luber) luber.push("label.tercapai");
  if (kn.luber) luber.push("label.perlu_perhatian");
  const tKaki = tinggiBaris(SLOT.angka.ukuran);
  const tCapai = GARIS + 4.5 + KOTAK_IKON + 4.5 + TINGGI_BATANG + 3 + tKaki + 4.5 + GARIS;
  gambar.push(kotak(X0, y, LEBAR_ISI, tCapai, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
  judulKartu(X0 + 4.5, y + GARIS + 4.5, lebarDalam, "fact_check", H("ungu-muda"), H("ungu"), p.judul, "label.pencapaian");
  const yBatang = y + GARIS + 4.5 + KOTAK_IKON + 4.5;
  gambar.push(...batang(X0 + 4.5, yBatang, lebarDalam, TINGGI_BATANG, p.persen, H("ungu")));
  const yKaki = yBatang + TINGGI_BATANG + 3;
  tulisCampur(gambar, kk, X0 + 4.5, yKaki, ukur, "kiri");
  tulisCampur(gambar, kn, X0 + 4.5 + lebarDalam, yKaki, ukur, "kanan");
  y += tCapai + celah;

  // ---- Statistik x dari N (kolom 1:1)
  const wSetengah = (LEBAR_ISI - celah) / 2;
  const tStat = GARIS + 4 + KOTAK_IKON + 4 + GARIS;
  isi.statistik.forEach((s, n) => {
    const x0 = X0 + n * (wSetengah + celah);
    gambar.push(kotak(x0, y, wSetengah, tStat, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
    gambar.push(...ikonKotak(x0 + 4.5, y + GARIS + 4, s.ikon, H("abu-lembut"), H("tinta")));
    const h = pasBarisCampur(
      [
        { teks: s.tebal, berat: 600, warna: H("tinta") },
        { teks: s.ket, berat: 400, warna: H("hijau"), spasi: 2 },
      ],
      { lebar: wSetengah - 9 - KOTAK_IKON - 3.5, ukuran: SLOT.statistik.ukuran, min: SLOT.statistik.min },
      ukur,
    );
    if (h.luber) luber.push(s.slot);
    tulisCampur(gambar, h, x0 + 4.5 + KOTAK_IKON + 3.5, y + GARIS + 4 + (KOTAK_IKON - tinggiBaris(h.ukuran)) / 2, ukur, "kiri");
  });
  y += tStat + celah;

  // ---- Berita Baik | Top N (kolom 1:1)
  const bb = isi.beritaBaik;
  const hPil = pas(bb.judul, "pil", wSetengah - 9 - 8, "label.berita_baik");
  const lebarPil = (hPil.baris[0] ? ukur(hPil.baris[0], hPil.berat, hPil.ukuran) : 0) + 8;
  const tPil = tinggiBaris(hPil.ukuran) + 4;
  const LH_BB = 1.45;
  const hBb = pas(bb.kalimat, "berita_baik", wSetengah - 9, "berita_baik");
  const tBerita = 4.5 + tPil + 4.5 + tinggiBlok(hBb, LH_BB) + 4.5;

  const t = isi.top;
  const xTop = X0 + wSetengah + celah;
  const lebarTop = wSetengah - 9;
  const butirTop = t.daftar.map((k, n) => {
    const hAngka = pas(k.angka, "top_nama", lebarTop / 2, null, { berat: 600 });
    const wAngka = hAngka.baris[0] ? ukur(hAngka.baris[0], 600, hAngka.ukuran) : 0;
    const hNamaK = pas(k.nama, "top_nama", lebarTop - wAngka - 3, `top.${n}`);
    const hKet = pas(k.ket, "top_ket", lebarTop - LEBAR_BATANG_MINI - 3, "label.n_indikator");
    const t1 = tinggiBaris(SLOT.top_nama.ukuran);
    const t2 = Math.max(tinggiBaris(SLOT.top_ket.ukuran), TINGGI_BATANG_MINI);
    return { k, hAngka, wAngka, hNamaK, hKet, t1, t2, tinggi: t1 + 1 + t2 };
  });
  const hTopKosong = t.daftar.length ? null : pas(t.kosong, "kosong", lebarTop, "label.nilai_belum_dinilai");
  const tDaftarTop = t.daftar.length
    ? butirTop.reduce((j, b) => j + b.tinggi, 0) + 3.2 * (butirTop.length - 1)
    : tinggiBlok(hTopKosong);
  const tKepalaTop = 4 + KOTAK_IKON + 4;
  const tTop = GARIS + tKepalaTop + GARIS + 3 + tDaftarTop + 4 + GARIS;
  const tBaris3 = Math.max(tBerita, tTop);

  gambar.push(kotak(X0, y, wSetengah, tBaris3, { isi: H("ungu-muda"), r: RADIUS_KARTU }));
  gambar.push(kotak(X0 + 4.5, y + 4.5, lebarPil, tPil, { isi: H("ungu"), r: tPil / 2 }));
  tulisBlok(hPil, X0 + 4.5 + 4, y + 4.5 + 2, H("putih"));
  tulisBlok(hBb, X0 + 4.5, y + 4.5 + tPil + 4.5, H("ungu-tinta"), { lh: LH_BB });

  gambar.push(kotak(xTop, y, wSetengah, tBaris3, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
  judulKartu(xTop + 4.5, y + GARIS + 4, wSetengah - 9, "favorite", H("ungu-muda"), H("ungu"), t.judul, "label.top_karakter");
  gambar.push(kotak(xTop + GARIS, y + GARIS + tKepalaTop, wSetengah - 2 * GARIS, GARIS, { isi: H("abu") }));
  let yt = y + 2 * GARIS + tKepalaTop + 3;
  if (!t.daftar.length) tulisBlok(hTopKosong, xTop + 4.5, yt, H("tinta-2"));
  for (const b of butirTop) {
    const hk = heksKategori(warnaOrangTua(b.k.warna));
    const warna = hk.isi;
    // Oranye di atas putih terlalu pucat untuk angka (2,6:1); angka memakai oranye tua.
    const warnaAngka = warnaOrangTua(b.k.warna) === "oranye" ? hk.teks : warna;
    tulisBlok(b.hNamaK, xTop + 4.5, yt, H("ungu"));
    // Belum dinilai: teks abu seperti rapor web (isi abu kategori terlalu pucat untuk teks).
    tulisBlok(b.hAngka, xTop + 4.5 + lebarTop - b.wAngka, yt, b.k.warna === "abu" ? H("abu-teks") : warnaAngka);
    const y2 = yt + b.t1 + 1;
    tulisBlok(b.hKet, xTop + 4.5, y2 + (b.t2 - tinggiBlok(b.hKet)) / 2, H("tinta-2"));
    gambar.push(...batang(xTop + 4.5 + lebarTop - LEBAR_BATANG_MINI, y2 + (b.t2 - TINGGI_BATANG_MINI) / 2, LEBAR_BATANG_MINI, TINGGI_BATANG_MINI, b.k.persen, warna));
    yt += b.tinggi + 3.2;
  }
  y += tBaris3 + celah;

  // ---- Perilaku yang paling perlu perhatian
  // Tiap butir: label karakter (abu, ikon hati) dan label kategori (warna kategori, ikon bendera)
  // berdampingan, teks indikator di bawahnya, garis putus-putus di antara butir. Tanpa persen.
  const pp = isi.perluPerhatian;
  const LH_PP = 1.3;
  const IKON_LABEL = 4;
  const PAD_LABEL = 2.6;
  const RADIUS_LABEL = 1.6;
  const tLabel = tinggiBaris(SLOT.pp_karakter.ukuran) + Math.min(3.6, rapat.pp);
  const lebarLabelMaks = (lebarDalam - 3) / 2;
  const JARAK_TEKS_PP = Math.min(2.6, rapat.pp * 0.8);
  const butirPp = pp.daftar.map((d, n) => {
    const peran = tokenKategori(warnaOrangTua(d.warna));
    const lebarTeksLabel = lebarLabelMaks - 2 * PAD_LABEL - IKON_LABEL - 1.6;
    const hKar = pas(d.karakter, "pp_karakter", lebarTeksLabel, `perlu_perhatian.${n}`);
    const hKat = pas(d.kategori, "pp_kategori", lebarTeksLabel, `perlu_perhatian.${n}`);
    const lebarLabel = (h) => 2 * PAD_LABEL + IKON_LABEL + 1.6 + (h.baris[0] ? ukur(h.baris[0], h.berat, h.ukuran) : 0);
    const hTeks = pas(d.teks, "pp_teks", lebarDalam, `perlu_perhatian.${n}`);
    const tinggi = tLabel + JARAK_TEKS_PP + tinggiBlok(hTeks, LH_PP);
    return { d, peran, hKar, hKat, wKar: lebarLabel(hKar), wKat: lebarLabel(hKat), hTeks, tinggi };
  });
  const JARAK_PP = rapat.pp;
  const hPpKosong = pp.daftar.length ? null : pas(pp.kosong, "kosong", lebarDalam, "label.perlu_perhatian_kosong");
  const tDaftarPp = pp.daftar.length
    ? 4 + butirPp.reduce((j, b) => j + b.tinggi, 0) + (2 * JARAK_PP + GARIS) * (butirPp.length - 1)
    : 3 + tinggiBlok(hPpKosong);
  const tPp = GARIS + 4.5 + KOTAK_IKON + tDaftarPp + 4.5 + GARIS;
  gambar.push(kotak(X0, y, LEBAR_ISI, tPp, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
  judulKartu(X0 + 4.5, y + GARIS + 4.5, lebarDalam, "eco", H("oranye-muda"), H("oranye-tua"), pp.judul, "label.perlu_perhatian_pdf");
  let yp = y + GARIS + 4.5 + KOTAK_IKON;
  if (!pp.daftar.length) tulisBlok(hPpKosong, X0 + 4.5, yp + 3, H("tinta-2"));
  else yp += 4;
  const labelPdf = (x0, y0, w, h, ikon, latar, warnaIkon, warnaTeks) => {
    gambar.push(kotak(x0, y0, w, tLabel, { isi: latar, r: RADIUS_LABEL }));
    gambar.push({ jenis: "ikon", nama: ikon, x: x0 + PAD_LABEL, y: y0 + (tLabel - IKON_LABEL) / 2, ukuran: IKON_LABEL, warna: warnaIkon });
    tulisBlok(h, x0 + PAD_LABEL + IKON_LABEL + 1.6, y0 + (tLabel - tinggiBlok(h)) / 2, warnaTeks);
  };
  butirPp.forEach((b, n) => {
    if (n > 0) {
      yp += JARAK_PP;
      // Garis putus-putus: deret ruas 1,2 mm berjarak 0,9 mm.
      for (let xr = X0 + 4.5; xr < X0 + 4.5 + lebarDalam - 0.01; xr += 2.1) {
        gambar.push(kotak(xr, yp, Math.min(1.2, X0 + 4.5 + lebarDalam - xr), GARIS * 1.2, { isi: H("abu") }));
      }
      yp += GARIS + JARAK_PP;
    }
    const x1 = X0 + 4.5;
    labelPdf(x1, yp, b.wKar, b.hKar, "favorite", H("abu-lembut"), H("abu-teks"), H("tinta"));
    labelPdf(x1 + b.wKar + 3, yp, b.wKat, b.hKat, "flag", H(b.peran.latar), H(b.peran.isi === "abu" ? "abu-teks" : b.peran.isi), H(b.peran.isi === "abu" ? "tinta-2" : b.peran.isi === "oranye" ? b.peran.teks : b.peran.isi));
    tulisBlok(b.hTeks, x1, yp + tLabel + JARAK_TEKS_PP, H("tinta"), { lh: LH_PP });
    yp += b.tinggi;
  });
  y += tPp;

  // ---- Tanda tangan, menempel di bawah halaman
  const kolomTtd = isi.ttd.length;
  const wTtd = (LEBAR_ISI - (kolomTtd - 1) * celah) / kolomTtd;
  // Tanda tangan digital: wali kelas di kolom wali kelas pertama (pemilik akun wali kelas kelas
  // itu), kepala sekolah di kolom kepala sekolah. Kolom tanpa gambar tetap kosong untuk tanda tangan basah.
  const ukuranSah = (u) => (u && u.lebar > 0 && u.tinggi > 0 ? u : null);
  const gambarKolom = new Map();
  for (const [slot, ukuran, sumber] of [["wali_kelas", ukuranSah(opsi.ttd), "walas"], ["kepala_sekolah", ukuranSah(opsi.ttdKepsek), "kepsek"]]) {
    const n = ukuran ? isi.ttd.findIndex((c) => c.slot === slot) : -1;
    if (n >= 0) gambarKolom.set(n, { ukuran, sumber });
  }
  const ruangKolom = (n) => (gambarKolom.has(n) ? Math.max(rapat.ruang, rapat.gambarTtd) : rapat.ruang);
  const ttd = isi.ttd.map((c) => {
    const hLabel = pas(c.label, "ttd_label", wTtd - 6, c.idLabel);
    const hNm = pas(c.nama, "ttd_nama", wTtd - 6, c.slot);
    return { hLabel, hNm };
  });
  const tTtd = Math.max(rapat.ttd, ...ttd.map((c, n) => 5 + tinggiBlok(c.hLabel) + ruangKolom(n) + tinggiBlok(c.hNm) + 4.5 + 2 * GARIS));
  const yTtd = HALAMAN.tinggi - TEPI.bawah - tTtd;
  ttd.forEach((c, n) => {
    const x0 = X0 + n * (wTtd + celah);
    gambar.push(kotak(x0, yTtd, wTtd, tTtd, { isi: H("putih"), garis: H("abu"), r: RADIUS_KARTU }));
    tulisBlok(c.hLabel, x0 + 3, yTtd + GARIS + 5, H("tinta"), { rata: "tengah", lebar: wTtd - 6 });
    const yNama = yTtd + tTtd - GARIS - 4.5 - tinggiBlok(c.hNm);
    tulisBlok(c.hNm, x0 + 3, yNama, H("tinta"), { rata: "tengah", lebar: wTtd - 6 });
    const gk = gambarKolom.get(n);
    if (gk) {
      const ttdGambar = gk.ukuran;
      const hB = rapat.gambarTtd;
      const wB = Math.min(wTtd - 6, hB * RASIO_TTD);
      const skala = Math.min(wB / ttdGambar.lebar, hB / ttdGambar.tinggi);
      const w = ttdGambar.lebar * skala;
      const h = ttdGambar.tinggi * skala;
      // Bawah bingkai menempel di atas nama, bingkai di tengah kolom. Tinggi bingkai tidak pernah
      // melebihi ruang kolom ini, jadi gambar tidak menimpa label di atasnya.
      gambar.push({ jenis: "ttd", sumber: gk.sumber, x: x0 + (wTtd - w) / 2, y: yNama - h, w, h });
    }
  });

  // Isi di atas tanda tangan wajib menyisakan dua celah (sebelum dan sesudah ruang kosong).
  const tinggiIsi = y - TEPI.atas + 2 * celah + tTtd;
  const muat = y + 2 * celah <= yTtd + 1e-6;
  return { gambar, luber, tinggiIsi, muat };
}

/** Tulis potongan baris campuran mulai `y` (atas kotak baris). */
function tulisCampur(gambar, h, x, y, ukur, rata) {
  const s = h.ukuran;
  const lebar = h.potongan.reduce((j, p) => j + lebarPotongan(p, s, ukur), 0);
  let xx = rata === "kanan" ? x - lebar : x;
  const dasar = y + garisDasar(s);
  for (const p of h.potongan) {
    if (p.spasi) xx += p.spasi * ukur(" ", p.berat, s);
    if (!p.teks) continue;
    gambar.push(teks(xx, dasar, p.teks, s, p.berat, p.warna));
    xx += ukur(p.teks, p.berat, s);
  }
}

