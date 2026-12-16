// ZIP Download All satu kelas (arsitektur 9.5, pustaka fflate, MIT). PDF sudah terkompresi,
// jadi entri disimpan tanpa kompresi (level 0). Nama entri disaring ulang (daftar putih, batas
// panjang, nama perangkat Windows) lalu dibuat unik bila kembar (K28).

import { zipSync } from "fflate";
import { namaBerkasAman, namaEntriUnik } from "../lib/tampil.js";
import { rapikanNamaBerkas } from "./berkas.js";

/**
 * @param {Array<{ nama: string, isi: Uint8Array }>} entri
 * @returns {Promise<Blob>}
 */
export async function buatZip(entri) {
  const daftar = entri ?? [];
  const nama = namaEntriUnik(daftar.map((e) => rapikanNamaBerkas(namaBerkasAman(e.nama), ".pdf")));
  const isi = {};
  daftar.forEach((e, i) => {
    isi[nama[i]] = [e.isi, { level: 0 }];
  });
  return new Blob([zipSync(isi, { level: 0 })], { type: "application/zip" });
}
