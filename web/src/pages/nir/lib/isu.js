// Bentuk isu validasi bersama: { kode, pesan, lokasi }.
// lokasi memuat kunci yang dipakai fixture untuk mencocokkan detail (analisis.md 5.2):
// dokumen, baris, kolom, kunci_sumber, kelas, kunci_nama, label_kelas, murid_id.

/** Buat satu isu. Kunci lokasi bernilai undefined dibuang. */
export function buatIsu(kode, pesan, lokasi) {
  const isu = { kode, pesan };
  if (lokasi) {
    const bersih = {};
    for (const [k, v] of Object.entries(lokasi)) if (v !== undefined) bersih[k] = v;
    if (Object.keys(bersih).length) isu.lokasi = bersih;
  }
  return isu;
}

/**
 * Cocokkan isu dengan penanda fixture `kode` atau `kode:detail`.
 * Detail cocok bila sama dengan salah satu nilai di lokasi (dibandingkan sebagai teks).
 */
export function isuCocok(isu, penanda) {
  const titik = penanda.indexOf(":");
  const kode = titik < 0 ? penanda : penanda.slice(0, titik);
  if (isu.kode !== kode) return false;
  if (titik < 0) return true;
  const detail = penanda.slice(titik + 1);
  return Object.values(isu.lokasi ?? {}).some((v) => String(v) === detail);
}

/** Apakah daftar isu memuat penanda itu. */
export function adaIsu(daftar, penanda) {
  return daftar.some((i) => isuCocok(i, penanda));
}
