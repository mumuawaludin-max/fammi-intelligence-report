// Aturan murni akun kepala sekolah rapor (dipakai KartuKepsek.jsx, diuji kepsekAkun.test.js).

export const CAKUPAN_KEPSEK = Object.freeze(["nir:kepsek"]);

/** Username akun kepala sekolah; dengan akhiran angka bila username dasar sudah dipakai akun lain. */
export function usernameKepsek(kodeAkun, urutan = 1) {
  return `${kodeAkun}.kepsek${urutan > 1 ? urutan : ""}`;
}

/** Profil boleh dipakai ulang sebagai akun kepala sekolah sekolah ini. */
export function profilKepsekSah(p, schoolId) {
  return !!p && p.peran === "WaliKelas" && p.school_id === schoolId
    && Array.isArray(p.cakupan) && p.cakupan.length === 1 && p.cakupan[0] === CAKUPAN_KEPSEK[0];
}
