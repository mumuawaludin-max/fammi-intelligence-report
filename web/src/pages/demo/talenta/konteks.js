import { createContext, useContext } from "react";

/**
 * Konteks prototipe Talent & Life Design. Isinya (lihat TalentLifeDesign.jsx):
 *   k, kirim            keadaan bersama dan pengirim aksi (keadaan.js)
 *   peran, gantiPeran   peran yang sedang dipakai: ortu, anak, walas, kepsek, yayasan
 *   layar, param, buka, kembali   navigasi aplikasi keluarga untuk peran yang sedang dipakai
 *   nav, setNav         navigasi dashboard sekolah
 *   toast               pesan singkat di bawah layar
 */
export const TalentaKonteks = createContext(null);

export function useTalenta() {
  return useContext(TalentaKonteks);
}
