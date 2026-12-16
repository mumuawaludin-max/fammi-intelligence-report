// Data pratinjau dev untuk ?preview=nir-rapor dan ?preview=nir-walas (arsitektur 8.4). Hanya
// diimpor berkas *Preview, yang hanya didaftarkan main.jsx di dalam blok import.meta.env.DEV,
// jadi berkas ini dan fixture-nya tidak pernah masuk build produksi.
//
// Sumber data (&data=):
//   telkom     fixture sintetis template Telkom, dua periode (November dan Desember)
//   variasi-a  template tiga karakter, skala lima tingkat, tindak lanjut dua tahap
//   variasi-b  template enam karakter, skala tiga tingkat, tindak lanjut satu tahap
//   bundle     data asli lokal lewat bundleDev.js dan plugin dev /__nir-bundle/ (berisi nama siswa;
//              hanya terbaca dari loopback di dev server dan tidak pernah disalin ke berkas lain)
//
// Isi Supabase tiruan dibentuk lewat alur CMS yang sama dengan produksi (semaiTiruan), jadi pratinjau
// membaca lewat grant, RLS, dan fungsi tiruan yang sama dengan database.

import { buatSupabaseTiruan } from "./supabaseTiruan.js";
import { semaiTiruan } from "./semaiTiruan.js";
import { bangunDataset } from "../lib/dataset.js";
import { sumberDokumenCsv } from "../lib/csv.js";
import { bacaKelengkapan, bacaMasterTindakLanjut } from "../lib/sumber.js";
import { muatBundleDev } from "./bundleDev.js";
import { catatanMasterDibuang, saringMasterPratinjau } from "./masterPratinjau.js";

import templateTelkom from "../lib/__fixtures__/template-telkom.json";
import templateVariasiA from "../lib/__fixtures__/template-variasi-a.json";
import templateVariasiB from "../lib/__fixtures__/template-variasi-b.json";
import kelTelkom from "../lib/__fixtures__/telkom-sintetis.kelengkapan.json";
import kelTelkomP2 from "../lib/__fixtures__/telkom-sintetis-p2.kelengkapan.json";
import kelVariasiA from "../lib/__fixtures__/variasi-a.kelengkapan.json";
import kelVariasiB from "../lib/__fixtures__/variasi-b.kelengkapan.json";
import tlTelkom from "../lib/__fixtures__/telkom-sintetis.tindak-lanjut.json";
import tlVariasiA from "../lib/__fixtures__/variasi-a.tindak-lanjut.json";
import tlVariasiB from "../lib/__fixtures__/variasi-b.tindak-lanjut.json";
import csvTelkomX from "../lib/__fixtures__/telkom-sintetis-X.csv?raw";
import csvTelkomXI from "../lib/__fixtures__/telkom-sintetis-XI.csv?raw";
import csvTelkomP2X from "../lib/__fixtures__/telkom-sintetis-p2-X.csv?raw";
import csvTelkomP2XI from "../lib/__fixtures__/telkom-sintetis-p2-XI.csv?raw";
import csvVariasiA from "../lib/__fixtures__/variasi-a.csv?raw";
import csvVariasiB from "../lib/__fixtures__/variasi-b.csv?raw";

export const SUMBER_PRATINJAU = ["telkom", "variasi-a", "variasi-b", "bundle"];

/**
 * Nama sekolah fixture sintetis. Sengaja fiktif: angka fixture bukan temuan sekolah mana pun, jadi
 * kop rapor, dashboard, dan PDF pratinjau tidak boleh memuat nama sekolah asli. Hanya sumber
 * bundle (data asli lokal) yang berbeda, dengan label netral dari bundleDev.js.
 */
const NAMA_SEKOLAH_CONTOH = "SMA Contoh (template Telkom)";

/** school_id tiruan. Logo sengaja kosong: pratinjau tidak memanggil Storage sungguhan. */
const SEKOLAH = "SMA-PRATINJAU";

function kelengkapan(fixture) {
  const { keterangan: _k, ...isi } = fixture;
  return isi;
}

function dokumen(daftar) {
  return daftar.map(([teks, petunjuk]) => sumberDokumenCsv(teks, petunjuk));
}

/** Baris master tindak lanjut: fixture Telkom berbentuk baris sheet, fixture variasi sudah baris master. */
function barisMaster(mentah, template) {
  return mentah[0]?.indikator ? mentah : bacaMasterTindakLanjut(mentah, template).baris;
}

function periodeFixture() {
  return {
    telkom: {
      sekolah: { kode_akun: "smat" },
      periode: [
        {
          kode: "2026-11", tanggal_acuan: "2026-11-30", template: templateTelkom,
          dokumen: [[csvTelkomX, "telkom-sintetis-X.csv"], [csvTelkomXI, "telkom-sintetis-XI.csv"]],
          kelengkapan: kelengkapan(kelTelkom), opsi: { sekolah_nama: NAMA_SEKOLAH_CONTOH },
          master: barisMaster(tlTelkom, templateTelkom),
        },
        {
          kode: "2026-12", tanggal_acuan: "2026-12-31", template: templateTelkom,
          dokumen: [[csvTelkomP2X, "telkom-sintetis-p2-X.csv"], [csvTelkomP2XI, "telkom-sintetis-p2-XI.csv"]],
          kelengkapan: kelengkapan(kelTelkomP2), opsi: { sekolah_nama: NAMA_SEKOLAH_CONTOH },
          master: [],
        },
      ],
    },
    "variasi-a": {
      sekolah: { kode_akun: "smpcn" },
      nama: "variasi A",
      periode: [{
        kode: "2027-01", tanggal_acuan: "2027-01-31", template: templateVariasiA,
        dokumen: [[csvVariasiA, "variasi-a.csv"]], kelengkapan: kelengkapan(kelVariasiA),
        opsi: { sekolah_nama: "SMP Contoh Nusantara" }, master: tlVariasiA,
      }],
    },
    "variasi-b": {
      sekolah: { kode_akun: "smpcc" },
      // Fixture variasi B sengaja punya satu master menunggu_persetujuan yang dipakai siswa (A4).
      // Statusnya tidak diubah: saringMasterPratinjau membuang baris itu sebelum ditanam, siswa
      // yang membutuhkannya tampil tanpa tahap itu, dan bilah pratinjau menyebutnya.
      nama: "variasi B",
      periode: [{
        kode: "2027-01", tanggal_acuan: "2027-01-31", template: templateVariasiB,
        dokumen: [[csvVariasiB, "variasi-b.csv"]], kelengkapan: kelengkapan(kelVariasiB),
        opsi: { sekolah_nama: "SMP Contoh Cendekia" }, master: tlVariasiB,
      }],
    },
  };
}

/**
 * Bundle data asli lewat pemuat dev bersama (bundleDev.js). Mengembalikan null bila bundle tidak
 * ada atau berkasnya tidak bisa dipilih menurut nama sheet template. Nama sekolah tidak ditulis di
 * kode: kop dan bilah memakai label netral.
 */
async function periodeBundle() {
  if (!import.meta.env.DEV) return null;
  const template = templateTelkom;
  const bundle = await muatBundleDev(template);
  if (!bundle) return null;
  const kel = bacaKelengkapan(bundle.kelengkapanBaris, template).kelengkapan;
  const master = bacaMasterTindakLanjut(bundle.masterBaris, template).baris;
  return {
    sekolah: { kode_akun: "lokal" },
    periode: [{
      kode: "2026-11", tanggal_acuan: "2026-11-30", template,
      dokumen: bundle.csv,
      kelengkapan: { ...kel, periode: { ...kel.periode, label: kel.periode.label || "November 2026" } },
      opsi: { sekolah_nama: `Sekolah (${bundle.label.toLowerCase()})` }, master,
    }],
  };
}

const CACHE = new Map();
/** Sumber yang sudah selesai disemai beserta apakah datanya bundle asli. */
const SELESAI = new Map();

/**
 * Penanda sumber untuk bilah pratinjau. Hanya bundle yang benar-benar termuat disebut data asli;
 * fixture, bundle yang jatuh ke fixture, dan sumber yang belum selesai disemai selalu Data contoh.
 * @param {string} sumber sumber yang diminta lewat &data=
 * @returns {{ asli: boolean, label: string }}
 */
export function penandaSumber(sumber) {
  const asli = SELESAI.get(sumber) === true;
  return { asli, label: asli ? "Data asli lokal" : "Data contoh" };
}

/**
 * Bangun Supabase tiruan berisi periode terbit untuk satu sumber pratinjau. Hasil di-cache per
 * sumber supaya StrictMode dan pindah pratinjau tidak menyemai ulang.
 * @param {string} sumber salah satu SUMBER_PRATINJAU
 * @returns {Promise<{ sumber: string, adaBundle: boolean, catatan: string|null, klien: object,
 *   school_id: string, dataset: object, template: object,
 *   periode: Array<{ periode_id: string, kode: string, murid: object, walas: object[] }> }>}
 */
export function siapkanPratinjau(sumber) {
  const kunci = SUMBER_PRATINJAU.includes(sumber) ? sumber : "telkom";
  if (!CACHE.has(kunci)) {
    CACHE.set(kunci, semai(kunci).then((h) => {
      SELESAI.set(kunci, h.adaBundle);
      return h;
    }));
  }
  return CACHE.get(kunci);
}

async function semai(sumber) {
  let rencana = null;
  let adaBundle = false;
  if (sumber === "bundle") {
    rencana = await periodeBundle().catch(() => null);
    adaBundle = !!rencana;
  }
  const dipakai = rencana ? sumber : sumber === "bundle" ? "telkom" : sumber;
  rencana = rencana ?? periodeFixture()[dipakai];

  let detik = 0;
  const klien = buatSupabaseTiruan({
    sekarang: () => new Date(Date.UTC(2026, 11, 16, 1, 0, 0) + detik++ * 1000).toISOString(),
  });
  const periode = [];
  const catatanMaster = [];
  let terakhir = null;
  for (const p of rencana.periode) {
    const mentah = bangunDataset({ jalur: "csv", dokumen: dokumen(p.dokumen), kelengkapan: p.kelengkapan }, p.template, p.opsi);
    // Hanya master disetujui yang ditanam. Teks master yang belum disetujui tidak pernah sampai ke
    // Supabase tiruan, jadi tidak bisa tampil di rapor, dashboard, atau PDF pratinjau.
    const saring = saringMasterPratinjau({ dataset: mentah, master: p.master });
    const dataset = saring.dataset;
    const catatanP = catatanMasterDibuang(saring, rencana.nama);
    if (catatanP) catatanMaster.push(catatanP);
    const hasil = await semaiTiruan(klien, {
      school_id: SEKOLAH, sekolah: rencana.sekolah, template: p.template, dataset,
      kelengkapan: p.kelengkapan, master: saring.master, kode: p.kode, tanggal_acuan: p.tanggal_acuan,
    });
    periode.push({ periode_id: hasil.periode_id, kode: p.kode, murid: hasil.murid, walas: hasil.walas });
    terakhir = { dataset, template: p.template };
  }
  const catatan = [
    sumber === "bundle" && !adaBundle ? "Bundle tidak ditemukan di web/nir-data-lokal/ atau berkasnya tidak cocok dengan sheet template; memakai fixture Telkom sintetis." : null,
    ...catatanMaster,
  ].filter(Boolean).join(" ") || null;
  return { sumber: dipakai, adaBundle, catatan, klien, school_id: SEKOLAH, ...terakhir, periode };
}
