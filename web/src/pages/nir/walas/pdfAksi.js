// Unduh PDF satu siswa dan Download All satu kelas lewat API pages/nir/pdf/ (arsitektur 9.5,
// milik nir-pdf-qr). Modul PDF dimuat lazy lewat glob, jadi pustaka PDF, QR, dan ZIP tidak masuk
// bundle awal dashboard, dan dashboard tetap jalan (tombol PDF memberi pesan) bila modul itu
// tidak ada di build.
//
// Yang dipakai dari pages/nir/pdf/index.js:
//   unduhPdf(siswa, konteks) -> { ok, nama, luber } | { ok: false, kode }
//   unduhZipKelas(daftarSiswa, konteks, { onKemajuan }) -> { ok, nama, jumlah, dilewati } | { ok: false, kode }
//   unduhPdfKelas(daftarSiswa, konteks, { onKemajuan }) -> sama, satu PDF berisi semua siswa (versi cetak)
// konteks = { template, periode: { label, tempat, tanggal, kepala_sekolah, identitas }, kelas, tindakLanjut,
//   ttdWaliKelas, ttdKepalaSekolah } (data URL PNG tanda tangan akun ini dan kepala sekolah, atau null)

const MODUL_PDF = import.meta.glob("../pdf/index.js");

/** Benar bila modul PDF ada di build ini. */
export const PDF_TERSEDIA = Object.keys(MODUL_PDF).length > 0;

async function muatModul() {
  const muat = Object.values(MODUL_PDF)[0];
  if (!muat) throw new Error("nir:pdf_belum_tersedia");
  return muat();
}

/** Konteks PDF dari periode dan kelas dashboard (bentuk DashboardWalas, arsitektur 9.4). */
export function konteksPdf(periode, kelas, tindakLanjut, ttdWaliKelas = null, ttdKepalaSekolah = null) {
  return {
    template: periode.template,
    periode: {
      label: periode.label, tempat: periode.tempat, tanggal: periode.tanggal, kepala_sekolah: periode.kepala_sekolah,
      identitas: { sekolah_nama: periode.identitas?.sekolah_nama ?? "", logo_url: periode.identitas?.logo_url ?? null },
    },
    kelas: { label: kelas.label, wali_kelas_nama: kelas.wali_kelas_nama },
    tindakLanjut: tindakLanjut ?? {},
    ttdWaliKelas,
    ttdKepalaSekolah,
  };
}

/** Buat dan unduh PDF satu siswa. */
export async function unduhPdfSiswa({ periode, kelas, siswa, tindakLanjut, ttd, ttdKepsek }) {
  const m = await muatModul();
  return m.unduhPdf(siswa, konteksPdf(periode, kelas, tindakLanjut, ttd, ttdKepsek));
}

/** Download All versi cetak: semua siswa satu kelas dalam satu PDF, satu halaman per siswa. */
export async function unduhCetakKelas({ periode, kelas, siswa, tindakLanjut, ttd, ttdKepsek }, kemajuan) {
  const m = await muatModul();
  return m.unduhPdfKelas(siswa, konteksPdf(periode, kelas, tindakLanjut, ttd, ttdKepsek), { onKemajuan: kemajuan });
}

/**
 * Download All versi kirim ke orang tua: PDF dibuat satu per satu lalu satu ZIP. Siswa yang PDF-nya ditahan atau tanpa
 * tautan dilewati oleh modul PDF.
 * @param {(k: { selesai: number, total: number, tahap: string }) => void} [kemajuan]
 */
export async function unduhZipKelas({ periode, kelas, siswa, tindakLanjut, ttd, ttdKepsek }, kemajuan) {
  const m = await muatModul();
  return m.unduhZipKelas(siswa, konteksPdf(periode, kelas, tindakLanjut, ttd, ttdKepsek), { onKemajuan: kemajuan });
}
