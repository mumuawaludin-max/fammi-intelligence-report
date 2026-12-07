/**
 * Penghubung dashboard sekolah dengan keadaan keluarga di demo. Siswa contoh (Nara atau Damar)
 * mengikuti alur keluarga: tahap perjalanan, fokus, dan progresnya dibaca dari keadaan bersama
 * begitu screening keluarga selesai. Sebelum itu barisnya memakai data contoh tetap.
 *
 * Sekolah hanya menerima ringkasan: tahap, fokus, progres, dan hasil pemetaan. Isi checkpoint dan
 * refleksi pribadi tidak pernah dibaca di sini.
 */
import { ARAH_IDS } from "../data/instrumen.js";
import { hasilPutaran, labelArah } from "../data/hasilContoh.js";
import { ID_SISWA_HIDUP, SISWA, cariKelas, cariSekolah, cariSiswa, hanyaOrtu, profilSiswa } from "../data/sekolah.js";
import { CAKUPAN } from "../layarTalenta.js";
import { anakAktif, hasilUntuk, misiAktif, progresMisi, putaranSelesai, tahapSekolah } from "../keadaan.js";

/** Siswa yang terhubung dengan alur keluarga, atau null bila keluarga belum selesai screening. */
export function siswaHidup(k) {
  const tahap = tahapSekolah(k);
  if (tahap === 0) return null;
  const misi = misiAktif(k);
  const selesai = putaranSelesai(k);
  return {
    id: k.skenario === "sd" ? ID_SISWA_HIDUP.damar : ID_SISWA_HIDUP.nara,
    tahap,
    nama: anakAktif(k).nama,
    fokus: misi ? misi.fokus : null,
    misi: misi ? misi.judul : null,
    progres: misi ? progresMisi(k).persen : null,
    putaran: selesai.length,
    hasil: hasilUntuk(k, selesai[selesai.length - 1].ke),
  };
}

/** Daftar siswa dengan tahap siswa hidup diterapkan. */
export function denganHidup(daftar, hidup) {
  if (!hidup) return daftar;
  return daftar.map((x) => {
    if (x.id !== hidup.id) return x;
    const utama = hidup.hasil.arahUtama.anak || hidup.hasil.arahUtama.ortu;
    return { ...x, nama: hidup.nama, tahap: hidup.tahap, hidup: true, utama, ortu: hidup.hasil.arahUtama.anak ? hidup.hasil.arahUtama.ortu : undefined };
  });
}

export function semuaSiswa(hidup) {
  return denganHidup(SISWA, hidup);
}

// Nara dan Damar memakai hasil contoh skenario demo, bukan angka turunan.
const HASIL_TETAP = { [ID_SISWA_HIDUP.nara]: ["berbeda", 1], [ID_SISWA_HIDUP.damar]: ["sd", 1] };

/** Profil yang ditampilkan untuk satu siswa: skor arah, arah utama, Big Five, dan label sumber. */
export function profilTampil(siswa, hidup) {
  const dariHasil = hidup?.id === siswa.id ? hidup.hasil : HASIL_TETAP[siswa.id] ? hasilPutaran(...HASIL_TETAP[siswa.id]) : null;
  if (dariHasil) {
    return {
      anak: dariHasil.anak,
      ortu: dariHasil.ortu,
      arahUtama: dariHasil.arahUtama,
      bigFive: dariHasil.bigFive.anak || dariHasil.bigFive.ortu,
      label: labelArah(dariHasil),
    };
  }
  const p = profilSiswa(siswa);
  const label = hanyaOrtu(siswa.jenjang) ? "ortu" : p.arahUtama.anak === p.arahUtama.ortu ? "sejalan" : "berbeda";
  return { ...p, label };
}

/** Persen siswa yang arah utama atau keduanya di tiap arah, untuk jaring bentuk minat kelompok. */
export function bentukMinat(daftar) {
  const jelas = daftar.filter((x) => x.perhatian?.jenis !== "belum-menonjol");
  const n = Math.max(jelas.length, 1);
  return Object.fromEntries(ARAH_IDS.map((id) => [id, Math.round((jelas.filter((x) => x.utama === id || x.kedua === id).length / n) * 100)]));
}

export function persen(bagian, total) {
  return total ? Math.round((bagian / total) * 100) : 0;
}

/**
 * Posisi yang sedang dibuka menurut cakupan peran: wali kelas terkunci di kelasnya, kepala sekolah
 * di sekolahnya, yayasan bisa menelusuri dari yayasan sampai siswa. Pilihan kelas dan siswa hanya
 * navigasi; peran sekolah tidak mengubah data apa pun.
 */
export function posisi(peran, nav) {
  const c = CAKUPAN[peran];
  let siswa = cariSiswa(nav.siswaId);
  if (siswa && ((c.kelasId && siswa.kelasId !== c.kelasId) || (c.sekolahId && siswa.sekolahId !== c.sekolahId))) siswa = null;
  let kelas = cariKelas(siswa ? siswa.kelasId : c.kelasId || nav.kelasId);
  if (kelas && c.sekolahId && kelas.sekolahId !== c.sekolahId) kelas = null;
  const sekolah = cariSekolah(kelas ? kelas.sekolahId : c.sekolahId || nav.sekolahId);
  const tingkat = siswa ? "siswa" : kelas ? "kelas" : sekolah ? "sekolah" : "yayasan";
  return { sekolah, kelas, siswa, tingkat };
}

/** Siswa dalam cakupan peran (bukan cakupan penelusuran), dipakai tab Siswa yang Perlu Perhatian. */
export function siswaCakupan(peran, daftar) {
  const c = CAKUPAN[peran];
  if (c.kelasId) return daftar.filter((x) => x.kelasId === c.kelasId);
  if (c.sekolahId) return daftar.filter((x) => x.sekolahId === c.sekolahId);
  return daftar;
}
