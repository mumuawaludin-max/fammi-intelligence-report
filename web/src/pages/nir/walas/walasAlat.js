// Alat murni dashboard wali kelas (arsitektur 9.4). Tanpa React dan tanpa DOM supaya bisa diuji
// `node --test`. Tidak menurunkan nilai: ringkasan, badge, dan warna bar dibaca dari data;
// yang dikerjakan di sini hanya saringan, halaman, dan hitung baris (C15).

import { tokenSah } from "../bersama/tautan.js";
import { NAMA_MAKS } from "../lib/teks.js";

export { NAMA_MAKS };

/** Urutan tampil lencana; kode lain dari data diabaikan. */
export const URUTAN_LENCANA = ["terbaik", "perlu_perhatian", "belum_lengkap"];

/** Label lencana di salinan template. */
export const LABEL_LENCANA = Object.freeze({
  terbaik: "badge_terbaik",
  perlu_perhatian: "badge_perlu_perhatian",
  belum_lengkap: "badge_belum_lengkap",
});

/**
 * Peta tindak lanjut 'indikator|kategori' -> tahap. Baris milik sekolah menang atas baris umum
 * (school_id null). Hanya baris yang sudah disaring `status = 'disetujui'` di query yang masuk.
 * @param {Array<{ school_id: string|null, indikator: string, kategori: string, tahap: string[] }>} baris
 * @param {string|null} schoolId
 */
export function petaTindakLanjut(baris, schoolId) {
  const peta = {};
  const milikSekolah = new Set();
  for (const b of baris ?? []) {
    const kunci = `${b.indikator}|${b.kategori}`;
    const sekolah = b.school_id != null && b.school_id === schoolId;
    if (b.school_id != null && !sekolah) continue;
    if (milikSekolah.has(kunci) && !sekolah) continue;
    peta[kunci] = [...(b.tahap ?? [])];
    if (sekolah) milikSekolah.add(kunci);
  }
  return peta;
}

/** Normalisasi untuk cari nama: huruf kecil, spasi tunggal, tanpa spasi tepi. */
export function normalCari(teks) {
  return String(teks ?? "").toLocaleLowerCase("id").replace(/\s+/g, " ").trim();
}

/** Saring siswa menurut nama (tidak peka huruf besar). Kata kunci kosong = semua. */
export function saringSiswa(siswa, cari) {
  const q = normalCari(cari);
  if (!q) return siswa ?? [];
  return (siswa ?? []).filter((s) => normalCari(s.nama).includes(q));
}

/**
 * Potong satu halaman. Halaman dibatasi ke rentang yang ada; daftar kosong tetap satu halaman.
 * @returns {{ isi: any[], halaman: number, totalHalaman: number, awal: boolean, akhir: boolean }}
 */
export function potongHalaman(daftar, halaman, perHalaman) {
  const per = Math.max(1, Number(perHalaman) || 1);
  const totalHalaman = Math.max(1, Math.ceil((daftar?.length ?? 0) / per));
  const h = Math.min(totalHalaman, Math.max(1, Number(halaman) || 1));
  return {
    isi: (daftar ?? []).slice((h - 1) * per, h * per),
    halaman: h,
    totalHalaman,
    awal: h <= 1,
    akhir: h >= totalHalaman,
  };
}

/** Tautan siswa bisa dibagikan: token berbentuk sah dan murid tidak dinonaktifkan. */
export function bolehBagikan(s) {
  return tokenSah(s?.token) && s?.aktif !== false;
}

/** PDF bisa dibuat: bisa dibagikan dan tidak ditahan. */
export function bolehPdf(s) {
  return bolehBagikan(s) && !s?.pdf_ditahan;
}

/**
 * Jumlah PDF dan PDF ditahan dihitung dari baris yang dimuat (C15), bukan dari ringkasan yang
 * terkunci, karena admin boleh mengubah tahan PDF setelah terbit. Jumlah PDF memakai syarat yang
 * sama dengan `bolehPdf` dan isi ZIP (`saringSiswaZip` di pdf/berkas.js): token sah, murid
 * tidak dinonaktifkan, dan tidak ditahan. Angka di tombol Download All jadi sama dengan isi ZIP.
 */
export function hitungPdf(siswa) {
  let jumlahPdf = 0;
  let jumlahPdfDitahan = 0;
  for (const s of siswa ?? []) {
    if (s.pdf_ditahan) jumlahPdfDitahan += 1;
    else if (bolehPdf(s)) jumlahPdf += 1;
  }
  return { jumlahPdf, jumlahPdfDitahan };
}

/** Kode warna bar nilai dari bendera C8 `nilai_tercapai`; nilai kosong jadi abu. */
export function warnaNilai(data) {
  if (typeof data?.nilai_akhir_persen !== "number") return "abu";
  return data.nilai_tercapai ? "hijau" : "merah";
}

/** Lencana siswa dalam urutan tetap, hanya kode yang dikenal. */
export function lencanaSiswa(data) {
  const ada = new Set(data?.badge ?? []);
  return URUTAN_LENCANA.filter((k) => ada.has(k));
}

/**
 * Kalimat alasan PDF ditahan untuk wali kelas. Kode alasan_tahan (kolom nir_siswa_periode) tidak
 * pernah tampil mentah. Template boleh memberi label `alasan_tahan_<kode>`; tanpa itu dipakai
 * kalimat cadangan di bawah. Kode yang tidak dikenal tidak memberi keterangan.
 */
export const ALASAN_TAHAN = Object.freeze({
  proporsi_dinilai: "Terlalu sedikit indikator yang dinilai.",
  tanpa_nilai_akhir: "Belum ada nilai akhir.",
  manual: "Ditahan oleh admin.",
});

/** @returns {string|null} */
export function teksAlasanTahan(kode, label = {}) {
  if (!kode || !Object.hasOwn(ALASAN_TAHAN, kode)) return null;
  const dariTemplate = label?.[`alasan_tahan_${kode}`];
  return typeof dariTemplate === "string" && dariTemplate.trim() ? dariTemplate : ALASAN_TAHAN[kode];
}

/** Pesan galat Supabase yang aman ditampilkan (tanpa detail teknis). */
export function pesanGalat(error, cadangan = "Terjadi kendala. Coba lagi beberapa saat lagi.") {
  const kode = String(error?.message ?? "");
  if (kode === "nir:tidak_berizin") return "Anda tidak berwenang untuk aksi ini.";
  if (error?.code === "23514") return "Pesan wajib memuat [NAMA_SISWA] dan [LINK_LAPORAN], tanpa [USERNAME] atau [PASSWORD], paling panjang 2.000 karakter.";
  return cadangan;
}


/**
 * Rapikan dan periksa nama yang diketik sendiri oleh wali kelas atau kepala sekolah. Aturannya
 * sama dengan fungsi nir_nama_sah di Postgres (yang tetap memeriksa ulang): spasi dirapikan,
 * 1 sampai 80 karakter, tanpa titik koma, " & ", atau tanda < >, karena tiga yang pertama
 * dibaca sebagai pemisah dua wali kelas.
 * @param {string} teks
 * @returns {{ ok: true, nama: string } | { ok: false, pesan: string }}
 */
export function periksaNama(teks) {
  const nama = String(teks ?? "").trim().replace(/\s+/g, " ");
  if (!nama) return { ok: false, pesan: "Nama belum diisi." };
  if (nama.length > NAMA_MAKS) return { ok: false, pesan: `Nama paling panjang ${NAMA_MAKS} karakter.` };
  if (/;|\s&\s/.test(nama)) return { ok: false, pesan: "Tulis satu nama saja, tanpa titik koma atau tanda &." };
  if (/[<>]/.test(nama)) return { ok: false, pesan: "Nama tidak boleh memuat tanda < atau >." };
  return { ok: true, nama };
}
