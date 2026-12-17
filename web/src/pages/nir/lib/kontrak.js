// Kontrak bersama modul New Intelligence Report (arsitektur.md bagian 9.1).
// Daftar di berkas ini dipakai mesin, tampilan, dan uji statis migration. Mengubah satu
// daftar berarti mengubah padanannya di SQL (nir_data_publik, check constraint pesan WA)
// dalam perubahan yang sama.

/** Token tautan orang tua: base64url 22 karakter (16 byte acak dari Postgres). */
export const POLA_TOKEN = /^[A-Za-z0-9_-]{22}$/;

/** Kunci data siswa yang boleh sampai ke orang tua lewat nir_rapor_publik. */
export const KUNCI_DATA_PUBLIK = [
  "nama",
  "nilai_akhir_persen",
  "karakter",
  "indikator",
  "top_karakter",
  "urutan_karakter",
  "karakter_tercapai",
  "total_karakter",
  "indikator_tercapai",
  "total_indikator",
  "perlu_perhatian",
  "berita_baik",
  "penilaian_belum_lengkap",
  "tindak_lanjut",
];

/** Sub-kunci yang ikut di tiap butir karakter dan indikator data publik. */
export const KUNCI_KARAKTER_PUBLIK = ["kode", "persen", "jumlah_indikator", "jumlah_dinilai", "tercapai"];
export const KUNCI_INDIKATOR_PUBLIK = ["kode", "karakter", "persen", "kategori", "tercapai", "perlu_perhatian", "belum_dinilai"];

/** Placeholder pesan WhatsApp wali kelas, urutan tetap. */
export const PLACEHOLDER_WA = ["[NAMA_SISWA]", "[LINK_LAPORAN]"];
/** Placeholder yang selalu wajib walau template tidak mencantumkannya. */
export const PLACEHOLDER_WA_SELALU = "[LINK_LAPORAN]";
/** Placeholder akun yang dilarang di pesan untuk orang tua. */
export const PLACEHOLDER_WA_TERLARANG = ["[USERNAME]", "[PASSWORD]"];
/** Batas panjang teks pesan WhatsApp setelah placeholder diisi. */
export const BATAS_PESAN_WA = 4000;

export const KODE_GALAT_PUBLIK = ["tidak_berlaku", "batas_laju"];
export const VERSI_RAPOR_PUBLIK = 1;
export const SKEMA_TEMPLATE = "nir-template/1";

/** Asal tetap tautan rapor (arsitektur bagian 5). Dipakai datasetEkstrem saja. */
export const ASAL_RAPOR = "https://fammi.id";

/**
 * Batas atas yang dikunci mesin (analisis.md bagian 2.9). Bukan isi template: template yang
 * melanggar ditolak validasiTemplate, dan datasetEkstrem memakai panjang maksimum ini.
 */
/** Panjang teks indikator yang dijamin muat di PDF tanpa melihat isi teksnya (lihat BATAS). */
export const PANJANG_INDIKATOR_AMAN = 140;

export const BATAS = Object.freeze({
  top_n: { min: 1, maks: 3 },
  maks_perlu_perhatian_pdf: { min: 1, maks: 3 },
  jumlah_karakter: { min: 1, maks: 8 },
  indikator_per_karakter: { min: 1, maks: 10 },
  total_indikator: { min: 1, maks: 40 },
  tingkat_bernilai: { min: 2, maks: 6 },
  jumlah_tahap: { min: 1, maks: 5 },
  panjang_nama_karakter: 40,
  // Batas keras 170 sejak 2026-12-17: rubrik ABK TK Ashfiya memuat indikator 168 karakter (sebelumnya
  // 140 untuk PAUD GISPI). Kalimat biasa sampai PANJANG_INDIKATOR_AMAN (140) selalu muat di PDF untuk 4
  // sampai 8 karakter (uji di pdf/gambarPdf.test.js). Di atas itu muat-tidaknya bergantung pada teks
  // dan ruang yang tersisa, jadi "Uji teks terpanjang" per template (wajib sebelum aktif, juga dijalankan
  // nir:seed-paket) yang menjadi gerbangnya.
  panjang_teks_indikator: 170,
  panjang_label_tingkat: 20,
  panjang_keterangan_tingkat: 40,
  panjang_nama_siswa: 60,
  panjang_nama_orang: 50,
  // Slot data untuk uji ekstrem (arsitektur 9.1 datasetEkstrem).
  panjang_label_kelas: 80,
  panjang_nama_orang_ekstrem: 80,
  panjang_tempat: 60,
  panjang_tanggal: 40,
  panjang_label_periode: 60,
  panjang_nama_sekolah: 120,
  panjang_tahap: 600,
});

/** Toleransi perbandingan nilai untuk seri (analisis.md 1.5). */
export const TOLERANSI_SERI = 1e-9;
