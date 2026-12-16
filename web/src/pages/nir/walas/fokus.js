// Pemulihan fokus setelah dialog ditutup. Dialog nir ditutup dengan melepasnya dari DOM (lihat
// Dialog.jsx), jadi browser tidak mengembalikan fokus ke tombol pemicu seperti saat close();
// tanpa ini fokus jatuh ke <body> dan pengguna keyboard kehilangan posisinya di daftar siswa.

/**
 * Kembalikan fokus ke pemicu bila fokus sedang hilang (body/null) dan pemicu masih terpasang.
 * Fokus yang sudah dipindah ke tempat lain dengan sengaja tidak direbut.
 * @param {any} pemicu elemen yang aktif saat dialog dibuka
 * @param {{ activeElement: any, body: any }} dokumen
 * @returns {boolean} true bila fokus dipindah
 */
export function pulihkanFokus(pemicu, dokumen) {
  if (!pemicu || typeof pemicu.focus !== "function" || pemicu === dokumen?.body) return false;
  if (pemicu.isConnected === false) return false;
  const aktif = dokumen?.activeElement;
  if (aktif && aktif !== dokumen.body) return false;
  pemicu.focus();
  return true;
}
