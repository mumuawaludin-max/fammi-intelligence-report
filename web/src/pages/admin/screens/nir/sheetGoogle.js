// Tarik master tindak lanjut dari Google Sheet (permintaan pemilik produk 2026-12-17).
// Edge Function nir-sheet-tindak-lanjut mengunduh spreadsheet sebagai xlsx; berkas itu lalu
// dibaca LayarTindakLanjut dengan jalur yang sama seperti unggah Excel. Link-nya disimpan per
// (template, cakupan) di tabel nir_sumber_sheet (migration 20261217140000).

import { pastikan } from "./data.js";

export const NAMA_FUNGSI_SHEET = "nir-sheet-tindak-lanjut";

// Sama persis dengan POLA_SHEET di supabase/functions/nir-sheet-tindak-lanjut/index.ts (diuji).
export const POLA_SHEET = /^[A-Za-z0-9_-]{25,100}$/;

/**
 * Id spreadsheet dari link yang ditempel admin: link Google Sheet (/spreadsheets/d/<id>), link
 * berkas Drive (/file/d/<id>, ?id=<id>), atau id-nya saja. Null bila tidak dikenali.
 */
export function idSheetDariTautan(teks) {
  const t = String(teks ?? "").trim();
  if (!t) return null;
  if (POLA_SHEET.test(t)) return t;
  const cocok = /\/(?:spreadsheets|file)\/d\/([A-Za-z0-9_-]+)/.exec(t) ?? /[?&]id=([A-Za-z0-9_-]+)/.exec(t);
  return cocok && POLA_SHEET.test(cocok[1]) ? cocok[1] : null;
}

/** Link yang ditampilkan kembali di isian, dari id yang tersimpan. */
export function tautanDariIdSheet(id) {
  return id ? `https://docs.google.com/spreadsheets/d/${id}/edit` : "";
}

function dariBase64(teks) {
  const biner = atob(teks);
  const bita = new Uint8Array(biner.length);
  for (let i = 0; i < biner.length; i += 1) bita[i] = biner.charCodeAt(i);
  return bita.buffer;
}

/** Unduh spreadsheet lewat Edge Function. Melempar Error berpesan siap tampil. */
export async function ambilSheetGoogle(klien, sheetId) {
  const { data, error } = await klien.functions.invoke(NAMA_FUNGSI_SHEET, { body: { sheet_id: sheetId } });
  if (error) {
    let pesan = null;
    let belumAda = false;
    try {
      const badan = await error.context?.json?.();
      pesan = badan?.error ?? null;
      // Fungsi yang belum di-deploy dijawab gateway Supabase: {code: "NOT_FOUND", message: "Requested function was not found"}.
      belumAda = !badan?.kode && (badan?.code === "NOT_FOUND" || /function was not found/i.test(String(badan?.message ?? "")));
    } catch {
      // badan bukan JSON
    }
    if (!pesan && belumAda) {
      pesan = "Edge Function nir-sheet-tindak-lanjut belum dipasang. Lihat runbook pemasangan, bagian Tarik dari Google Sheet.";
    }
    throw new Error(pesan ?? "Spreadsheet gagal ditarik. Coba lagi sebentar.");
  }
  if (!data?.ok || typeof data.xlsx_base64 !== "string") throw new Error("Balasan Edge Function tidak sah.");
  return dariBase64(data.xlsx_base64);
}

export async function muatSumberSheet(klien, templateKode, cakupan) {
  const baris = await pastikan(klien.from("nir_sumber_sheet").select("sheet_id, ditarik_pada")
    .eq("template_kode", templateKode).eq("cakupan", cakupan));
  return baris?.[0] ?? null;
}

export async function simpanSumberSheet(klien, templateKode, cakupan, sheetId, ditarik) {
  const isi = { template_kode: templateKode, cakupan, sheet_id: sheetId, ...(ditarik ? { ditarik_pada: new Date().toISOString() } : {}) };
  await pastikan(klien.from("nir_sumber_sheet").upsert(isi, { onConflict: "template_kode,cakupan" }));
}

/**
 * Tab yang dibaca saat menarik dari Google Sheet. Berbeda dari pilihSheet (unggah Excel), tidak ada
 * cadangan "tab pertama": spreadsheet master memuat satu tab per sekolah dan banyak sekolah memakai
 * teks indikator yang sama, jadi tab sekolah lain bisa terbaca tanpa galat.
 * @param {string[]} daftar nama tab di spreadsheet
 * @param {string|null|undefined} diminta sumber.tindak_lanjut.sheet dari template
 * @returns {{ nama: string } | { galat: string }}
 */
export function tabSheetGoogle(daftar, diminta) {
  const tab = daftar ?? [];
  const cari = String(diminta ?? "").trim();
  if (!cari) {
    if (tab.length === 1) return { nama: tab[0] };
    return { galat: `Template belum menyebut nama tab, sedangkan spreadsheet ini punya ${tab.length} tab. Isi nama sheet tindak lanjut di template (Versi baru dari ini), lalu tarik lagi.` };
  }
  if (tab.includes(cari)) return { nama: cari };
  const mirip = tab.find((t) => t.trim().toLowerCase() === cari.toLowerCase());
  if (mirip) return { nama: mirip };
  const awal = tab.slice(0, 5).map((t) => `"${t}"`).join(", ");
  const sebut = tab.length > 5 ? `${awal}, dan ${tab.length - 5} lainnya` : awal || "(kosong)";
  return { galat: `Tab "${cari}" tidak ada di spreadsheet ini, jadi tidak ada yang dibaca. Tab yang ada: ${sebut}. Samakan nama tab di spreadsheet atau di template, lalu tarik lagi.` };
}

/**
 * Daftar perubahan untuk dialog konfirmasi: satu baris per kunci yang baru atau teksnya berubah,
 * paling banyak `maks` baris lalu "dan N lainnya".
 * @param {Array<{indikator, kategori, versi}>} tulis keluaran masterPerluDitulis
 * @param {Map<string,{teks:string}>} indikator peta kode -> indikator template
 * @param {Map<string,{label:string}>} kategori peta kode -> tingkat template
 */
export function daftarPerubahan(tulis, indikator, kategori, maks = 8) {
  const baris = tulis.slice(0, maks).map((b) => {
    const teks = indikator.get(b.indikator)?.teks ?? b.indikator;
    const label = kategori.get(b.kategori)?.label ?? b.kategori;
    const pendek = teks.length > 70 ? `${teks.slice(0, 67).trimEnd()}...` : teks;
    return `${Number(b.versi) > 1 ? "Berubah" : "Baru"}: ${pendek} (${label})`;
  });
  if (tulis.length > maks) baris.push(`dan ${tulis.length - maks} lainnya.`);
  return baris;
}
