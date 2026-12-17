// Pratinjau dev ?preview=nir-cms (arsitektur 8.4): seluruh CMS Rapor Karakter di atas Supabase
// tiruan di memori dan Superhuman tiruan, dari template sampai terbit. Hanya didaftarkan main.jsx
// di dalam blok import.meta.env.DEV, jadi berkas ini dan fixture-nya tidak masuk build produksi.
//
// Parameter:
//   &data=telkom|variasi-a|variasi-b|bundle   sumber data (bundle = data asli di web/nir-data-lokal/,
//                                             dibaca lewat plugin dev /__nir-bundle/, tidak disalin)
//   &mulai=awal|siap                          awal: template masih draf, sekolah belum diatur, master
//                                             tindak lanjut kosong. siap: semua siap, tinggal tarik periode.
//   &layar=integrasi|template|sekolah|periode|tindak-lanjut|akun

import { useEffect, useMemo, useState } from "react";
import { buatSupabaseTiruan } from "../../../nir/bersama/supabaseTiruan.js";
import { ADMIN_TIRUAN, LOGO_TIRUAN } from "../../../nir/bersama/semaiTiruan.js";
import { buatTiruanSuperhuman, ruangDariCsv } from "../../../nir/lib/superhuman/tiruan.js";
import { permintaanSidik, pilihTabelSiswa, semuaPeranKolom } from "../../../nir/lib/superhuman/bentukSumber.js";
import { sidikFormulaDokumen, strukturDokumen } from "../../../nir/lib/superhuman/klien.js";
import { bacaMasterTindakLanjut } from "../../../nir/lib/sumber.js";
import { terapkanSidik } from "./alat.js";
import { LABEL_BUNDLE, muatBundleDev } from "../../../nir/bersama/bundleDev.js";
import { Pilih } from "../katalogBuku/Pilih";
import { NirCms } from "./NirCms.jsx";
import { Bidang } from "./ui.jsx";
import c from "./nirCms.module.css";

import templateTelkom from "../../../nir/lib/__fixtures__/template-telkom.json";
import templateVariasiA from "../../../nir/lib/__fixtures__/template-variasi-a.json";
import templateVariasiB from "../../../nir/lib/__fixtures__/template-variasi-b.json";
import kelTelkom from "../../../nir/lib/__fixtures__/telkom-sintetis.kelengkapan.json";
import kelVariasiA from "../../../nir/lib/__fixtures__/variasi-a.kelengkapan.json";
import kelVariasiB from "../../../nir/lib/__fixtures__/variasi-b.kelengkapan.json";
import tlTelkom from "../../../nir/lib/__fixtures__/telkom-sintetis.tindak-lanjut.json";
import tlVariasiA from "../../../nir/lib/__fixtures__/variasi-a.tindak-lanjut.json";
import tlVariasiB from "../../../nir/lib/__fixtures__/variasi-b.tindak-lanjut.json";
import csvTelkomX from "../../../nir/lib/__fixtures__/telkom-sintetis-X.csv?raw";
import csvTelkomXI from "../../../nir/lib/__fixtures__/telkom-sintetis-XI.csv?raw";
import csvTelkomP2X from "../../../nir/lib/__fixtures__/telkom-sintetis-p2-X.csv?raw";
import csvTelkomP2XI from "../../../nir/lib/__fixtures__/telkom-sintetis-p2-XI.csv?raw";
import csvVariasiA from "../../../nir/lib/__fixtures__/variasi-a.csv?raw";
import csvVariasiB from "../../../nir/lib/__fixtures__/variasi-b.csv?raw";
import { NAMA_FUNGSI_SHEET, POLA_SHEET } from "./sheetGoogle.js";

const SEKOLAH = "SMA-PRATINJAU";
const DATA = [
  { nilai: "telkom", label: "Contoh Telkom (sintetis)", keterangan: "data contoh, template Telkom, X dan XI" },
  { nilai: "variasi-a", label: "Variasi A", keterangan: "data contoh, tiga karakter, CSV" },
  { nilai: "variasi-b", label: "Variasi B", keterangan: "data contoh, satu master menunggu persetujuan" },
  { nilai: "bundle", label: "Bundle lokal", keterangan: "data asli di web/nir-data-lokal/, hanya di dev" },
];
const MULAI = [
  { nilai: "siap", label: "Siap tarik periode", keterangan: "template aktif, sekolah dan master siap" },
  { nilai: "awal", label: "Dari awal", keterangan: "template draf, sekolah dan master kosong" },
];
const LAYAR = [
  { nilai: "integrasi", label: "Integrasi Superhuman" },
  { nilai: "template", label: "Template Laporan" },
  { nilai: "sekolah", label: "Sekolah" },
  { nilai: "periode", label: "Penarikan Periode" },
  { nilai: "tindak-lanjut", label: "Tindak Lanjut" },
  { nilai: "akun", label: "Akun & Tautan" },
];

function tanpaKeterangan(fixture) {
  const { keterangan: _k, ...isi } = fixture;
  return isi;
}

function barisMaster(mentah, template) {
  return mentah[0]?.indikator ? mentah : bacaMasterTindakLanjut(mentah, template).baris;
}

/** Buku kerja xlsx (ArrayBuffer) dari baris objek, untuk tombol "Pakai berkas pratinjau". */
async function bukuKerja(namaSheet, baris) {
  const XLSX = await import("xlsx");
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(baris), namaSheet.slice(0, 31));
  return XLSX.write(wb, { type: "array", bookType: "xlsx" });
}

/** Sheet KELENGKAPAN dari objek kelengkapan fixture, dengan kolom template (atau kolom bawaan CMS). */
function barisKelengkapan(kel, template) {
  const k = template.sumber?.kelengkapan ?? {};
  const kol = k.jalur === "xlsx" && k.kolom ? k.kolom : { kelas: "Kelas", wali_kelas: "Wali Kelas", kepala_sekolah: "Kepala Sekolah", tempat: "Tempat", tanggal: "Tanggal" };
  const akhiran = k.label_kelas_buang_akhiran ?? "";
  // Template Telkom menurunkan kunci dari label; template lain memakai kunci data apa adanya.
  const xlsx = k.jalur === "xlsx";
  return kel.kelas.map((x) => ({
    [kol.kelas]: xlsx ? `${x.label}${akhiran}` : x.kunci, [kol.wali_kelas]: x.wali_kelas,
    [kol.kepala_sekolah]: kel.periode.kepala_sekolah, [kol.tempat]: kel.periode.tempat, [kol.tanggal]: kel.periode.tanggal,
  }));
}

async function rencanaFixture(data) {
  if (data === "variasi-a") {
    return {
      template: templateVariasiA, nama: "SMP Contoh Nusantara", kodeAkun: "smpcn", kel: tanpaKeterangan(kelVariasiA),
      master: tlVariasiA, csv: [{ nama: "variasi-a.csv", teks: csvVariasiA }], label: "variasi A",
    };
  }
  if (data === "variasi-b") {
    return {
      template: templateVariasiB, nama: "SMP Contoh Cendekia", kodeAkun: "smpcc", kel: tanpaKeterangan(kelVariasiB),
      master: tlVariasiB, csv: [{ nama: "variasi-b.csv", teks: csvVariasiB }], label: "variasi B",
    };
  }
  return {
    // Data sintetis memakai nama sekolah fiktif supaya angkanya tidak terbaca sebagai milik sekolah sungguhan.
    template: templateTelkom, nama: "SMA Contoh Telkom", kodeAkun: "smact", kel: tanpaKeterangan(kelTelkom),
    master: barisMaster(tlTelkom, templateTelkom), masterSheet: tlTelkom,
    csv: [{ nama: "telkom-sintetis-X.csv", teks: csvTelkomX }, { nama: "telkom-sintetis-XI.csv", teks: csvTelkomXI }], label: "contoh Telkom sintetis",
    // Periode kedua dengan siswa pindah kelas, ganti ejaan, baru, dan hilang untuk layar identitas.
    csvKedua: [{ nama: "telkom-sintetis-p2-X.csv", teks: csvTelkomP2X }, { nama: "telkom-sintetis-p2-XI.csv", teks: csvTelkomP2XI }],
  };
}

/**
 * Bundle data asli lewat pemuat bersama nir/bersama/bundleDev.js (RA12). null bila tidak ada. Isinya tetap di memori
 * halaman. Nama sekolah dan kode akun sengaja netral; kode tidak menyebut sekolah mana pun.
 */
async function rencanaBundle() {
  const b = await muatBundleDev(templateTelkom);
  if (!b) return null;
  return {
    template: templateTelkom, nama: "Sekolah Bundle Lokal", kodeAkun: "bundle", kel: null,
    master: b.masterBaris.length ? bacaMasterTindakLanjut(b.masterBaris, templateTelkom).baris : [],
    csv: b.csv.map(([teks, nama]) => ({ nama, teks })),
    kelengkapanXlsx: b.berkas.kelengkapan.isi, masterXlsx: b.berkas.master?.isi ?? null, label: LABEL_BUNDLE.toLowerCase(), asli: true,
  };
}

async function siapkan(data, mulai) {
  let r = null;
  let catatan = null;
  if (data === "bundle") {
    r = await rencanaBundle().catch(() => null);
    if (!r) catatan = "Bundle tidak ditemukan di web/nir-data-lokal/; memakai fixture Telkom sintetis.";
  }
  r = r ?? (await rencanaFixture(data));
  const { template } = r;

  const ruang = ruangDariCsv({ template, berkas: r.csv, folder: { nama: `Folder ${r.nama} (tiruan)` } });
  if (r.csvKedua) {
    const kedua = ruangDariCsv({ template, berkas: r.csvKedua, folder: { id: "fl-tiruan002", nama: `Folder ${r.nama} periode berikutnya (tiruan)` }, diperbarui_pada: "2026-12-31T00:00:00.000Z" });
    for (const d of kedua.folder[0].dokumen) d.id = d.id.replace("tiruanDok", "tiruanDokB");
    ruang.folder.push(kedua.folder[0]);
  }
  let klien = null;
  // Google Sheet tiruan: id apa pun yang sah dijawab dengan berkas master pratinjau.
  let masterSheetTiruan = null;
  const sheetTindakLanjut = async (body) => {
    if (!POLA_SHEET.test(String(body?.sheet_id ?? ""))) return { status: 400, badan: { ok: false, kode: "masukan_salah", error: "Permintaan tidak sah." } };
    if (!masterSheetTiruan) return { status: 404, badan: { ok: false, kode: "tidak_ada", error: "Pratinjau ini tidak punya berkas master." } };
    const bita = new Uint8Array(masterSheetTiruan);
    let biner = "";
    for (let i = 0; i < bita.length; i += 0x8000) biner += String.fromCharCode(...bita.subarray(i, i + 0x8000));
    return { ok: true, xlsx_base64: btoa(biner), ukuran: bita.length };
  };
  const adminActions = async (body) => {
    const t = klien.tiruan;
    if (body?.action === "toggle-module") {
      const ada = t.db.school_modules.find((m) => m.school_id === body.schoolId && m.modul === body.modul);
      if (ada) ada.aktif = !!body.aktif;
      else t.tanam("school_modules", { school_id: body.schoolId, modul: body.modul, aktif: !!body.aktif });
      return { ok: true };
    }
    if (body?.action === "edit-school") {
      const s = t.db.schools.find((x) => x.id === body.schoolId);
      if (!s) return { status: 404, badan: { error: "Sekolah tidak ditemukan." } };
      // Tiruan tidak punya Storage: logo dicatat sebagai URL berbentuk bucket school-logos proyek
      // (lolos K26, jadi syarat logo wajib terpenuhi), tetapi berkasnya tidak ada.
      if (body.logoBase64) s.logo_url = LOGO_TIRUAN.replace("contoh-nir.png", `pratinjau-${s.id}.png`);
      if (body.removeLogo) s.logo_url = null;
      return { ok: true, logo_url: s.logo_url };
    }
    return { status: 400, badan: { error: `aksi tiruan tidak dikenal: ${body?.action}` } };
  };
  klien = buatSupabaseTiruan({
    pengguna: ADMIN_TIRUAN,
    fungsi: { "nir-superhuman": buatTiruanSuperhuman(ruang), "admin-actions": adminActions, [NAMA_FUNGSI_SHEET]: sheetTindakLanjut },
  });
  const t = klien.tiruan;
  t.tanam("schools", [{ id: SEKOLAH, nama: r.nama, logo_url: LOGO_TIRUAN }, { id: "SD-PRATINJAU-LAIN", nama: "SD Pratinjau Lain", logo_url: null }]);

  // Template: pada mode siap sidik formula direkam dari Superhuman tiruan lalu diaktifkan.
  let isi = template;
  if (mulai === "siap" && (template.sumber?.jalur ?? []).includes("superhuman")) {
    const dok = ruang.folder[0].dokumen[0];
    const st = await strukturDokumen(klien, dok.id);
    const tabel = st.ok ? pilihTabelSiswa(st, template)?.tabel : null;
    if (tabel) {
      const s = await sidikFormulaDokumen(klien, { dokumen_id: dok.id, ...permintaanSidik(template, tabel.id) });
      if (s.ok) isi = terapkanSidik(template, s, semuaPeranKolom(template), `pratinjau, dokumen ${dok.judul}`);
    }
  }
  t.tanam("nir_template", { kode: isi.kode, versi: isi.versi, nama: isi.nama, status: mulai === "siap" ? "aktif" : "draf", isi, diaktifkan_pada: mulai === "siap" ? new Date().toISOString() : null });

  if (mulai === "siap") {
    // Template aktif kedua yang bukan bawaan sekolah, supaya pilihan Template per periode
    // (sekolah dengan dua rubrik) bisa dicoba di langkah Sumber.
    const lain = isi.kode === templateVariasiA.kode ? templateVariasiB : templateVariasiA;
    t.tanam("nir_template", { kode: lain.kode, versi: lain.versi, nama: lain.nama, status: "aktif", isi: lain, diaktifkan_pada: new Date().toISOString() });
    t.tanam("school_modules", { school_id: SEKOLAH, modul: "nir", aktif: true });
    const kb = r.kel ? { periode: { tempat: r.kel.periode.tempat, tanggal: r.kel.periode.tanggal, kepala_sekolah: r.kel.periode.kepala_sekolah }, kelas: r.kel.kelas.map((k) => ({ kunci: k.kunci, label: k.label, wali_kelas: k.wali_kelas })) } : {};
    t.tanam("nir_sekolah", { school_id: SEKOLAH, template_kode: isi.kode, template_versi: isi.versi, kode_akun: r.kodeAkun, identitas: { nama_tampil: r.nama }, kelengkapan_bawaan: kb });
    const sekarang = new Date().toISOString();
    t.tanam("nir_tindak_lanjut", r.master.map((m) => ({
      template_kode: isi.kode, school_id: null, indikator: m.indikator, kategori: m.kategori, versi: 1, tahap: m.tahap,
      status: m.status ?? "disetujui", sumber: "xlsx", ditinjau_pada: (m.status ?? "disetujui") === "disetujui" ? sekarang : null,
    })));
  }

  const berkasContoh = {
    label: r.label,
    csv: r.csv,
    masterBaris: mulai === "awal" ? r.master : null,
    kelengkapanXlsx: r.kelengkapanXlsx ?? (r.kel ? await bukuKerja(template.sumber?.kelengkapan?.sheet ?? "KELENGKAPAN", barisKelengkapan(r.kel, template)) : null),
    masterXlsx: r.masterXlsx ?? (r.masterSheet ? await bukuKerja(template.sumber.tindak_lanjut.sheet, r.masterSheet) : null),
  };
  masterSheetTiruan = berkasContoh.masterXlsx;
  const catatanMaster = mulai === "awal" && template.sumber?.tindak_lanjut?.jalur !== "xlsx"
    ? "Template ini mengisi tindak lanjut lewat CMS; isi manual di layar Tindak Lanjut." : null;
  const catatanB = data === "variasi-b" && mulai === "siap" ? "Satu master tindak lanjut variasi B sengaja masih menunggu persetujuan, sehingga terbit diblokir sampai disetujui." : null;
  return { klien, berkasContoh, contoh: !r.asli, catatan: [catatan, catatanMaster, catatanB].filter(Boolean).join(" ") || null };
}

function bacaUrl() {
  const q = new URLSearchParams(window.location.search);
  const ambil = (k, daftar, bawaan) => (daftar.some((x) => x.nilai === q.get(k)) ? q.get(k) : bawaan);
  return { data: ambil("data", DATA, "telkom"), mulai: ambil("mulai", MULAI, "siap"), layar: ambil("layar", LAYAR, "periode") };
}

export default function NirCmsPreview() {
  const [pilih, setPilih] = useState(bacaUrl);
  const [hasil, setHasil] = useState(null);
  const kunci = `${pilih.data}|${pilih.mulai}`;

  useEffect(() => {
    let batal = false;
    siapkan(pilih.data, pilih.mulai)
      .then((h) => { if (!batal) setHasil({ ...h, kunci }); })
      .catch((e) => { if (!batal) setHasil({ galat: String(e?.message ?? e), kunci }); });
    return () => { batal = true; };
  }, [pilih.data, pilih.mulai, kunci]);

  function ubah(k, v) {
    const baru = { ...pilih, [k]: v };
    const q = new URLSearchParams(window.location.search);
    q.set("data", baru.data);
    q.set("mulai", baru.mulai);
    q.set("layar", baru.layar);
    window.history.replaceState(null, "", `${window.location.pathname}?${q}`);
    setPilih(baru);
  }

  const siap = hasil?.kunci === kunci ? hasil : null;
  const kelas = useMemo(() => ({ background: "var(--purple-050)", padding: "12px 16px", display: "flex", gap: 12, flexWrap: "wrap", alignItems: "flex-end" }), []);

  return (
    <div className="admin-cms-root" style={{ minHeight: "100vh", background: "var(--bg)" }}>
      <div style={kelas}>
        <span className={c.chip} data-nada="ungu">Pratinjau dev, data tiruan di memori</span>
        {siap?.contoh && <span className={c.chip} data-nada="peringatan">Data contoh</span>}
        {siap && !siap.galat && !siap.contoh && <span className={c.chip}>Data asli lokal, hanya di dev</span>}
        <div style={{ minWidth: 220 }}><Bidang label="Data" id="nir-pratinjau-data"><Pilih id="nir-pratinjau-data" label="Data" nilai={pilih.data} pilihan={DATA} onUbah={(v) => ubah("data", v)} /></Bidang></div>
        <div style={{ minWidth: 220 }}><Bidang label="Mulai" id="nir-pratinjau-mulai"><Pilih id="nir-pratinjau-mulai" label="Mulai" nilai={pilih.mulai} pilihan={MULAI} onUbah={(v) => ubah("mulai", v)} /></Bidang></div>
        <div style={{ minWidth: 200 }}><Bidang label="Layar awal" id="nir-pratinjau-layar"><Pilih id="nir-pratinjau-layar" label="Layar awal" nilai={pilih.layar} pilihan={LAYAR} onUbah={(v) => ubah("layar", v)} /></Bidang></div>
        {siap?.catatan && <span className={c.kecil} style={{ flexBasis: "100%" }}>{siap.catatan}</span>}
      </div>
      <div style={{ padding: "16px clamp(12px, 3vw, 32px)" }}>
        {!siap && <p className={c.redup}>Menyiapkan data tiruan...</p>}
        {siap?.galat && <p className={c.redup}>Gagal menyiapkan pratinjau: {siap.galat}</p>}
        {siap?.klien && (
          <NirCms key={`${kunci}|${pilih.layar}`} klien={siap.klien} layarAwal={pilih.layar} sekolahAwal={SEKOLAH} berkasContoh={siap.berkasContoh} />
        )}
      </div>
    </div>
  );
}
