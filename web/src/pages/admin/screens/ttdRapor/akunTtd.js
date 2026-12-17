// Aturan murni akun sekolah Tempel TTD Rapor (dipakai AkunSekolah.jsx, diuji akunTtd.test.js).
// Satu akun per sekolah, peran OperatorTtd (migration 20261217130000), tanpa school_id dan cakupan,
// jadi akun ini tidak membaca data sekolah apa pun. Nama sekolah disimpan di profiles.nama.

export const PERAN_TTD = 'OperatorTtd';
export const AKHIRAN_USERNAME = '.ttd';
const PANJANG_DASAR = 24;

/** Rapikan nama sekolah: spasi ganda dibuang, tepi dipangkas. */
export function rapikanNamaSekolah(nama) {
  return String(nama ?? '').replace(/\s+/g, ' ').trim();
}

/** Bagian dasar username dari nama sekolah: huruf kecil dan angka saja, paling panjang 24. */
export function dasarUsername(namaSekolah) {
  const dasar = rapikanNamaSekolah(namaSekolah)
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, PANJANG_DASAR);
  return dasar || 'sekolah';
}

/** Calon username berurutan: <dasar>.ttd, <dasar>2.ttd, dst. */
export function calonUsername(namaSekolah, jumlah = 6) {
  const dasar = dasarUsername(namaSekolah);
  return Array.from({ length: jumlah }, (_, i) => `${dasar}${i ? i + 1 : ''}${AKHIRAN_USERNAME}`);
}

/** Username pertama yang belum dipakai, atau null bila semua calon sudah terpakai. */
export function pilihUsername(namaSekolah, terpakai) {
  const ada = new Set([...(terpakai ?? [])].map((u) => String(u).toLowerCase()));
  return calonUsername(namaSekolah).find((u) => !ada.has(u)) ?? null;
}

/** Nama sekolah yang sudah punya akun (pembanding tanpa beda huruf besar dan spasi). */
export function sekolahSudahAda(namaSekolah, akun) {
  const kunci = rapikanNamaSekolah(namaSekolah).toLowerCase();
  return !!kunci && (akun ?? []).some((a) => rapikanNamaSekolah(a.nama).toLowerCase() === kunci);
}

/** Teks yang disalin admin untuk dikirim ke sekolah. */
export function teksKirim({ nama, username, pin, alamat }) {
  return [
    `Akun Tempel TTD Rapor, ${nama}`,
    `Alamat: ${alamat}`,
    `Username: ${username}`,
    `PIN: ${pin}`,
    'PDF dan tanda tangan diproses di browser Anda dan tidak disimpan di server.',
  ].join('\n');
}
