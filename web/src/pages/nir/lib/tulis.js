// Penyusun baris untuk nir_simpan_draf_batch (arsitektur.md 9.1, keputusan C1).
// Tiap kunci keluaran = p_baris untuk p_jenis bernama sama. Baris tidak membawa periode_id,
// school_id, atau muat_id; fungsi database mengisinya dari muat_id.

import { kunciNama, namaTanpaGelar, waliKelasUtama } from "./teks.js";

const KUNCI_RINGKASAN_KELAS = [
  "total_siswa", "jumlah_bernilai", "rata_rata", "rata_rata_persen", "persen_tertinggi", "jumlah_terbaik",
  "jumlah_perlu_perhatian", "jumlah_belum_lengkap", "jumlah_pdf_ditahan", "jumlah_pdf",
  "jumlah_tindak_lanjut", "jumlah_siswa_tindak_lanjut",
];

/** Kunci yang disimpan sebagai kolom tabel, bukan di `data`. */
const KUNCI_KOLOM_SISWA = ["murid_id", "kunci_sumber", "pdf_ditahan", "alasan_tahan"];

/** walas_kunci = kunciNama(nama tanpa gelar). */
export function walasKunci(nama) {
  // Kelas dengan dua wali kelas: akun dan kuncinya milik wali kelas pertama.
  return kunciNama(namaTanpaGelar(waliKelasUtama(nama)));
}

/**
 * @param {object} dataset keluaran bangunDataset (validasi.galat wajib kosong)
 * @param {object} hasilKeputusan keluaran terapkanKeputusan (sisa_antrian wajib 0)
 * @param {{ kelengkapan: object, kelas_lama?: Record<string,string>, buatId?: () => string }} konteks
 */
export function siapkanTulis(dataset, hasilKeputusan, konteks = {}) {
  // Database tidak memeriksa galat validasi saat terbit, jadi dataset bergalat (baris dibuang,
  // nilai tak terbaca, kolom hilang) tidak boleh sampai jadi baris draf.
  if ((dataset?.validasi?.galat?.length ?? 0) > 0) throw new Error("nir:dataset_bergalat");
  if ((hasilKeputusan?.sisa_antrian ?? 0) > 0) throw new Error("nir:antrian_identitas_belum_kosong");
  const buatId = konteks.buatId ?? (() => globalThis.crypto.randomUUID());
  const kelasLama = konteks.kelas_lama ?? {};
  const peta = hasilKeputusan?.peta ?? {};

  const kelas = dataset.kelas.map((k) => {
    const ringkasan = {};
    for (const kunci of KUNCI_RINGKASAN_KELAS) ringkasan[kunci] = k[kunci] ?? null;
    return {
      id: kelasLama[k.kelas_kunci] ?? buatId(),
      kelas_kunci: k.kelas_kunci,
      jenjang: k.jenjang,
      label: k.kelas_label,
      urutan: k.urutan,
      wali_kelas_nama: k.wali_kelas,
      walas_kunci: walasKunci(k.wali_kelas),
      ringkasan,
    };
  });
  const idKelas = new Map(kelas.map((k) => [k.kelas_kunci, k.id]));

  const siswa_periode = dataset.siswa.map((s) => {
    const murid_id = peta[s.kunci_sumber];
    if (!murid_id) throw new Error(`nir:siswa_tanpa_murid ${s.kelas_kunci}`);
    const data = {};
    for (const [k, v] of Object.entries(s)) if (!KUNCI_KOLOM_SISWA.includes(k)) data[k] = v;
    return {
      murid_id,
      kelas_id: idKelas.get(s.kelas_kunci),
      kunci_sumber: s.kunci_sumber,
      no: s.no,
      data,
      pdf_ditahan: !!s.pdf_ditahan,
      alasan_tahan: s.alasan_tahan ?? null,
    };
  });

  const { template, sumber, sidik_formula_hasil, validasi, ...ringkasan } = dataset.periode;
  return {
    periode_admin: [{
      template,
      sumber,
      sidik_formula_hasil,
      validasi,
      ringkasan,
      identitas_keputusan: hasilKeputusan?.keputusan ?? [],
      kelengkapan: konteks.kelengkapan ?? null,
    }],
    kelas,
    murid_baru: hasilKeputusan?.murid_baru ?? [],
    murid_ubah_nama: hasilKeputusan?.murid_ubah_nama ?? [],
    alias: hasilKeputusan?.alias_baru ?? [],
    siswa_periode,
  };
}
