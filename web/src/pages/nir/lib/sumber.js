// Pembaca sheet pendukung: kelengkapan periode (C5) dan master tindak lanjut (R16).
// Masukan berupa larik baris objek berkunci judul kolom (keluaran sheet_to_json SheetJS),
// jadi modul ini tidak bergantung pada pustaka xlsx.

import { keTeks } from "./angka.js";
import { buatIsu } from "./isu.js";
import { kunciKelas } from "./kelas.js";
import { daftarIndikator, normalisasiTemplate } from "./template.js";
import { daftarWaliKelas, gabungWaliKelas, namaOrang, spasiTunggal } from "./teks.js";

function selTeks(baris, judul) {
  if (!judul) return "";
  return spasiTunggal(keTeks(baris?.[judul]));
}

function barisKosong(baris) {
  return Object.values(baris ?? {}).every((v) => keTeks(v).trim() === "");
}

/**
 * Baca sheet kelengkapan (jalur xlsx) ke bentuk tunggal C5.
 * periode.label dikosongkan; tempat, tanggal, dan kepala sekolah wajib seragam di semua baris.
 * @param {Array<Record<string, unknown>>} barisSheet
 * @param {object} template
 * @returns {{ kelengkapan: {periode: object, kelas: object[]}, galat: object[] }}
 */
export function bacaKelengkapan(barisSheet, template) {
  const t = normalisasiTemplate(template);
  const cfg = t.sumber.kelengkapan ?? {};
  const kolom = cfg.kolom ?? {};
  const caraNama = cfg.nama_orang ?? "title_case_gelar_utuh";
  const galat = [];
  const kelas = [];
  const kunciTerpakai = new Set();
  let periode = null;

  (barisSheet ?? []).forEach((baris, i) => {
    if (barisKosong(baris)) return;
    const nomor = i + 2;
    let label = selTeks(baris, kolom.kelas);
    const akhiran = cfg.label_kelas_buang_akhiran;
    if (akhiran && label.endsWith(akhiran)) label = label.slice(0, label.length - akhiran.length).trim();
    if (!label) {
      galat.push(buatIsu("kelengkapan_kelas_kosong", `Baris ${nomor} sheet kelengkapan tanpa kelas.`, { baris: nomor }));
      return;
    }
    const kunci = kunciKelas(label, t.sumber.kelas);
    if (kunciTerpakai.has(kunci)) {
      galat.push(buatIsu("kelengkapan_kelas_ganda", `Kelas ${label} muncul lebih dari sekali di sheet kelengkapan.`, { baris: nomor, kelas: kunci, label_kelas: label }));
      return;
    }
    kunciTerpakai.add(kunci);
    const isian = {
      tempat: selTeks(baris, kolom.tempat),
      tanggal: selTeks(baris, kolom.tanggal),
      kepala_sekolah: namaOrang(selTeks(baris, kolom.kepala_sekolah), caraNama),
    };
    if (!periode) {
      periode = { label: "", ...isian };
    } else if (isian.tempat !== periode.tempat || isian.tanggal !== periode.tanggal || isian.kepala_sekolah !== periode.kepala_sekolah) {
      galat.push(buatIsu("kelengkapan_tidak_seragam", `Tempat, tanggal, atau kepala sekolah di baris ${label} berbeda dari baris pertama.`, {
        baris: nomor,
        kelas: kunci,
        label_kelas: label,
      }));
    }
    // Satu kelas boleh dua wali kelas: dua nama di satu sel (dipisah titik koma, baris baru, atau
    // " & "), atau kolom kedua opsional `kolom.wali_kelas_2`. Disimpan sebagai satu teks baku.
    const sel = (judul) => (judul ? keTeks(baris?.[judul]) : "");
    const wali = [...daftarWaliKelas(sel(kolom.wali_kelas)), ...daftarWaliKelas(sel(kolom.wali_kelas_2))].map((n) => namaOrang(n, caraNama));
    if (wali.length > 2) {
      galat.push(buatIsu("kelengkapan_wali_kelas_lebih_dari_dua", `Kelas ${label} punya lebih dari dua wali kelas; rapor hanya memuat dua.`, { baris: nomor, kelas: kunci, label_kelas: label }));
      return;
    }
    kelas.push({ kunci, label, wali_kelas: gabungWaliKelas(wali) });
  });

  return {
    kelengkapan: { periode: periode ?? { label: "", tempat: "", tanggal: "", kepala_sekolah: "" }, kelas },
    galat,
  };
}

/**
 * Baca sheet master tindak lanjut (jalur xlsx) ke baris kunci indikator dan kategori.
 * Baris kosong dilewati; baris bergalat tidak masuk hasil. Nomor baris = nomor baris sheet
 * (baris judul = 1).
 * @returns {{ baris: Array<{indikator: string, kategori: string, tahap: string[]}>, galat: object[] }}
 */
export function bacaMasterTindakLanjut(barisSheet, template) {
  const t = normalisasiTemplate(template);
  const cfg = t.sumber.tindak_lanjut ?? {};
  const kolom = cfg.kolom ?? {};
  const jumlahTahap = t.tindak_lanjut.jumlah_tahap;
  const kolomTahap = kolom.tahap ?? [];
  const indikator = daftarIndikator(t);
  const tingkat = (t.skala.tingkat ?? []).filter((x) => x.label_sumber);
  const hasil = [];
  const galat = [];
  const kunciTerpakai = new Set();
  // Saringan baris (opsional): satu tab dipakai beberapa template, dibedakan nilai satu kolom
  // (mis. Kelas "KB" / "TK A"). Baris milik template lain dilewati tanpa galat.
  const saring = cfg.saring?.kolom ? new Set([cfg.saring.nilai].flat().map((v) => spasiTunggal(v).toUpperCase())) : null;

  (barisSheet ?? []).forEach((baris, i) => {
    if (barisKosong(baris)) return;
    if (saring && !saring.has(selTeks(baris, cfg.saring.kolom).toUpperCase())) return;
    const nomor = i + 2;
    let salah = false;

    const teksInd = selTeks(baris, kolom.indikator);
    const ind = cfg.cocok_indikator === "kode"
      ? indikator.find((x) => x.kode === teksInd)
      : indikator.find((x) => spasiTunggal(x.teks) === teksInd);
    if (!ind) {
      galat.push(buatIsu("indikator_master_tak_dikenal", `Indikator di baris ${nomor} tidak ada di instrumen.`, { baris: nomor }));
      salah = true;
    }

    const teksKat = selTeks(baris, kolom.kategori).toUpperCase();
    const kat = tingkat.find((x) => spasiTunggal(x.label_sumber).toUpperCase() === teksKat);
    if (!kat) {
      galat.push(buatIsu("kategori_master_tak_dikenal", `Kategori "${teksKat}" di baris ${nomor} tidak ada di skala.`, { baris: nomor }));
      salah = true;
    }

    const tahap = [];
    for (let n = 1; n <= jumlahTahap; n++) {
      const mentah = String(keTeks(baris?.[kolomTahap[n - 1]]) ?? "").trim();
      let teks = mentah;
      if (cfg.awalan_tahap) {
        // Pola awalan ditulis template sebagai regex; hanya {n} yang diganti nomor tahap.
        const pola = new RegExp(cfg.awalan_tahap.replaceAll("{n}", String(n)), "u");
        const m = pola.exec(mentah);
        if (m && m.index === 0) teks = mentah.slice(m[0].length).trim();
        else if (cfg.awalan_wajib) {
          galat.push(buatIsu("tahap_tanpa_awalan", `Tahap ${n} di baris ${nomor} tidak diawali "Tahap ${n}:".`, { baris: nomor, kolom: kolomTahap[n - 1] }));
          salah = true;
        }
      }
      if (!teks) {
        galat.push(buatIsu("tahap_kosong", `Tahap ${n} di baris ${nomor} kosong.`, { baris: nomor, kolom: kolomTahap[n - 1] }));
        salah = true;
      }
      tahap.push(teks);
    }

    if (salah) return;
    const kunci = `${ind.kode}|${kat.kode}`;
    if (kunciTerpakai.has(kunci)) {
      galat.push(buatIsu("master_ganda", `Pasangan ${kunci} muncul lebih dari sekali (baris ${nomor}).`, { baris: nomor, kolom: kunci }));
      return;
    }
    kunciTerpakai.add(kunci);
    hasil.push({ indikator: ind.kode, kategori: kat.kode, tahap });
  });

  return { baris: hasil, galat };
}

/**
 * Peta 'indikator|kategori' -> tahap dari baris master. Tertutup bila ragu (aturan 6): hanya baris
 * berstatus persis `disetujui` yang masuk. Baris tanpa status, termasuk hasil
 * bacaMasterTindakLanjut yang belum pernah melewati gerbang persetujuan, tidak pernah lolos.
 * Baris dengan kunci sama: yang terakhir menang (A5, versi terbaru).
 * @param {Array<{indikator: string, kategori: string, status?: string, tahap: string[]}>} baris
 */
export function petaMasterTindakLanjut(baris) {
  const peta = {};
  for (const b of baris ?? []) {
    if (b?.status !== "disetujui") continue;
    peta[`${b.indikator}|${b.kategori}`] = [...b.tahap];
  }
  return peta;
}

/**
 * Salinan baris master dengan status `disetujui` yang ditulis eksplisit. Hanya untuk fixture uji,
 * pratinjau dev, dan demo lokal yang sengaja memperlakukan sheet master sebagai sudah disetujui;
 * jalur produksi membaca status dari tabel nir_tindak_lanjut dan tidak memakai fungsi ini.
 * Baris yang sudah berstatus (mis. menunggu_persetujuan) tidak diubah.
 * @param {Array<object>} baris
 */
export function tandaiMasterDisetujui(baris) {
  return (baris ?? []).map((b) => (b?.status ? { ...b } : { ...b, status: "disetujui" }));
}

/** Kunci terpakai yang belum punya master disetujui (A4, penghalang tindak_lanjut_belum_disetujui). */
export function kunciBelumDisetujui(kunciTerpakai, petaDisetujui) {
  return (kunciTerpakai ?? []).filter((k) => !petaDisetujui[k]);
}
