// Konteks layar CMS nir: klien Supabase (asli di produksi, tiruan di pratinjau dev), toast,
// dialog konfirmasi, dan sekolah yang sedang dipilih. Disuntik lewat konteks supaya layar
// tidak bergantung pada CmsStore dan bisa diuji dengan Supabase tiruan tanpa monkeypatch.

import { createContext, useContext } from "react";

export const KonteksNir = createContext(null);

/** @returns {{ klien, beriTahu: (teks: string, nada?: 'aman'|'bahaya'|'info') => void,
 *   tanya: (isi: object) => Promise<boolean>, sekolahId: string, setSekolahId: Function,
 *   berkasContoh: object|null, izinkanTanpaPdf: boolean, pindahLayar: (id: string) => void,
 *   aturPenjaga: (pesan: string|null) => void, bolehPindah: () => Promise<boolean> }}
 *   aturPenjaga dipasang layar yang memegang data sekali tampil (PIN): pindah layar, ganti sekolah,
 *   atau kembali ke daftar periode meminta konfirmasi dulu lewat bolehPindah. */
export function useNir() {
  const k = useContext(KonteksNir);
  if (!k) throw new Error("useNir dipakai di luar NirCms");
  return k;
}
