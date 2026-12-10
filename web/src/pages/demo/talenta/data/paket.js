/**
 * Paket dan harga simulasi demo Talent & Life Design. Semua harga fiktif, tidak ada pembayaran
 * sungguhan: tombol bayar hanya mengubah akses di prototipe.
 */

export const PAKET = {
  screening: {
    id: "screening",
    label: "Screening Saja",
    ringkas: "Hasil lengkap dan rekomendasi kegiatan.",
    harga: 149000,
    isi: [
      "Hasil lengkap minat bakat dan Big Five",
      "Perbandingan jawaban anak dan pengamatan ortu",
      "Rekomendasi kegiatan tindak lanjut",
      "Screening ulang setiap enam bulan",
    ],
  },
  pendampingan: {
    id: "pendampingan",
    label: "Screening + Pendampingan",
    ringkas: "Hasil lengkap, lalu misi nyata dengan dukungan ortu.",
    isi: [
      "Semua isi Screening Saja",
      "Kesepakatan fokus dan misi personal",
      "Checkpoint harian dan proyek",
      "Panduan ortu sesuai tahap misi",
      "Psikoedukasi dan Zoom bulanan",
      "Refleksi dan portofolio",
    ],
  },
};

/** Durasi pendampingan dalam bulan, masing-masing dengan harga demo sendiri. */
export const DURASI = [
  { bulan: 3, label: "3 bulan", harga: 449000, catatan: "Mencoba satu fokus" },
  { bulan: 6, label: "6 bulan", harga: 799000, catatan: "Sampai screening ulang pertama" },
  { bulan: 12, label: "1 tahun", harga: 1449000, catatan: "Dua kali screening ulang" },
];

export const CATATAN_LANJUTAN = "Program bisa dilanjutkan sampai 3 tahun.";

export function cariDurasi(bulan) {
  return DURASI.find((d) => d.bulan === bulan) || null;
}

export function hargaPaket(paket) {
  if (!paket) return 0;
  if (paket.jenis === "screening") return PAKET.screening.harga;
  return cariDurasi(paket.durasi)?.harga || 0;
}

export function labelPaket(paket) {
  if (!paket) return "Belum memilih paket";
  if (paket.jenis === "screening") return PAKET.screening.label;
  return `${PAKET.pendampingan.label} · ${cariDurasi(paket.durasi)?.label || ""}`;
}

export function rupiah(angka) {
  return `Rp ${Number(angka || 0).toLocaleString("id-ID")}`;
}
