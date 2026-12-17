import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { ambilSheetGoogle, daftarPerubahan, idSheetDariTautan, POLA_SHEET, simpanSumberSheet, tautanDariIdSheet } from "./sheetGoogle.js";
import { buatSupabaseTiruan } from "../../../nir/bersama/supabaseTiruan.js";
import { ADMIN_TIRUAN } from "../../../nir/bersama/semaiTiruan.js";

const AKAR = join(import.meta.dirname, "..", "..", "..", "..", "..", "..");
const baca = (...p) => readFileSync(join(AKAR, ...p), "utf8").replace(/\r\n/g, "\n");
const kodeFungsi = baca("supabase", "functions", "nir-sheet-tindak-lanjut", "index.ts");
const kodeCreateUser = baca("supabase", "functions", "create-user", "index.ts");
const ID = "1AbCdEfGhIjKlMnOpQrStUvWxYz0123456789";

test("id spreadsheet dikenali dari link Sheets, link Drive, dan id saja", () => {
  assert.equal(idSheetDariTautan(`https://docs.google.com/spreadsheets/d/${ID}/edit?gid=1189743791#gid=1189743791`), ID);
  assert.equal(idSheetDariTautan(`https://drive.google.com/file/d/${ID}/view?usp=sharing`), ID);
  assert.equal(idSheetDariTautan(`https://drive.google.com/open?id=${ID}`), ID);
  assert.equal(idSheetDariTautan(`  ${ID}  `), ID);
  assert.equal(idSheetDariTautan("https://contoh.com/bukan/sheet"), null);
  assert.equal(idSheetDariTautan("https://docs.google.com/spreadsheets/d/pendek/edit"), null);
  assert.equal(idSheetDariTautan(""), null);
  assert.equal(tautanDariIdSheet(ID), `https://docs.google.com/spreadsheets/d/${ID}/edit`);
  assert.equal(idSheetDariTautan(tautanDariIdSheet(ID)), ID);
});

test("daftar perubahan untuk dialog: baru atau berubah, dipotong dengan sisa", () => {
  const indikator = new Map([["K1P1", { teks: "Menyelesaikan tugas tepat waktu." }]]);
  const kategori = new Map([["KONSISTEN MUNCUL", { label: "Konsisten Muncul" }]]);
  const tulis = [
    { indikator: "K1P1", kategori: "KONSISTEN MUNCUL", versi: 1 },
    { indikator: "K1P1", kategori: "LAIN", versi: 3 },
    { indikator: "K9", kategori: "LAIN", versi: 1 },
  ];
  assert.deepEqual(daftarPerubahan(tulis, indikator, kategori, 2), [
    "Baru: Menyelesaikan tugas tepat waktu. (Konsisten Muncul)",
    "Berubah: Menyelesaikan tugas tepat waktu. (LAIN)",
    "dan 1 lainnya.",
  ]);
});

test("ambil sheet lewat Edge Function: berkas dikembalikan utuh, galat membawa pesan fungsi", async () => {
  const isi = new Uint8Array([0x50, 0x4b, 3, 4, 255, 0, 7]);
  const klien = buatSupabaseTiruan({
    pengguna: ADMIN_TIRUAN,
    fungsi: {
      "nir-sheet-tindak-lanjut": async (b) => (b.sheet_id === ID
        ? { ok: true, xlsx_base64: btoa(String.fromCharCode(...isi)), ukuran: isi.length }
        : { status: 422, badan: { ok: false, kode: "privat", error: "Spreadsheet masih privat." } }),
    },
  });
  assert.deepEqual(new Uint8Array(await ambilSheetGoogle(klien, ID)), isi);
  await assert.rejects(ambilSheetGoogle(klien, `${ID}x`), /masih privat/);
});

test("link tersimpan per template dan cakupan, ditimpa bila ditarik ulang", async () => {
  const klien = buatSupabaseTiruan({ pengguna: ADMIN_TIRUAN });
  await simpanSumberSheet(klien, "mcp-karakter", "umum", ID, false);
  await simpanSumberSheet(klien, "mcp-karakter", "umum", ID.replace("A", "B"), true);
  const baris = klien.tiruan.db.nir_sumber_sheet;
  assert.equal(baris.length, 1);
  assert.equal(baris[0].sheet_id, ID.replace("A", "B"));
  assert.ok(baris[0].ditarik_pada);
});

// ---------------------------------------------------------------- uji statis Edge Function

function blokCors(teks) {
  const awal = teks.indexOf("const PROD_ORIGINS");
  const fungsi = teks.indexOf("function buildCorsHeaders", awal);
  const akhir = teks.indexOf("\n}\n", fungsi);
  assert.ok(awal >= 0 && fungsi > awal && akhir > fungsi, "blok CORS ditemukan");
  return teks.slice(awal, akhir + 2);
}

test("Edge Function nir-sheet-tindak-lanjut: CORS sama dengan create-user, pola id sama dengan browser", () => {
  assert.equal(blokCors(kodeFungsi), blokCors(kodeCreateUser));
  assert.ok(kodeFungsi.includes(`const POLA_SHEET = ${POLA_SHEET.toString()};`));
});

test("Edge Function nir-sheet-tindak-lanjut: hanya Admin Fammi, host tetap, tanpa service role", () => {
  const tanpaKomentar = kodeFungsi.replace(/^\s*\/\/.*$/gm, "");
  assert.ok(!/SUPABASE_SERVICE_ROLE_KEY/.test(tanpaKomentar), "tidak membaca service role");
  assert.ok(/\.from\("profiles"\)\.select\("peran"\)/.test(kodeFungsi), "peran dibaca dari profiles");
  assert.ok(kodeFungsi.includes('profil?.peran !== "AdminFammi"'));
  assert.ok(!/user_metadata/.test(tanpaKomentar));
  // Satu-satunya URL keluar dibentuk dari host tetap dan id yang sudah lolos POLA_SHEET.
  const url = tanpaKomentar.match(/https:\/\/[^\s"'`]+/g) ?? [];
  assert.deepEqual(url.filter((u) => !u.includes("vercel.app")), ["https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx"]);
  assert.ok(tanpaKomentar.indexOf("POLA_SHEET.test(sheetId)") < tanpaKomentar.indexOf("await ambilXlsx(sheetId)"));
  assert.equal((tanpaKomentar.match(/console\.[a-z]+\(/g) ?? []).length, 1, "satu-satunya log ada di catat()");
  assert.ok(!/from\s+["'][^"']*_shared/.test(kodeFungsi), "tanpa impor _shared, bisa ditempel di editor Dashboard");
});

test("migration nir_sumber_sheet: RLS aktif, hanya Admin Fammi, anon dicabut", () => {
  const sql = baca("supabase", "migrations", "20261217140000_nir_sumber_sheet.sql");
  assert.match(sql, /alter table public\.nir_sumber_sheet enable row level security;/);
  assert.match(sql, /revoke all on public\.nir_sumber_sheet from anon, authenticated;/);
  const policy = sql.match(/create policy [\s\S]*?;/g) ?? [];
  assert.equal(policy.length, 1);
  assert.match(policy[0], /using \(\(select public\.nir_boleh_kelola\(\)\)\)/);
  assert.match(policy[0], /with check \(\(select public\.nir_boleh_kelola\(\)\)\)/);
  assert.match(sql, /sheet_id\s+text not null check \(sheet_id ~ '\^\[A-Za-z0-9_-\]\{25,100\}\$'\)/);
});

test("Edge Function yang belum di-deploy memberi pesan yang menunjuk runbook", async () => {
  const klien = buatSupabaseTiruan({ pengguna: ADMIN_TIRUAN });
  await assert.rejects(ambilSheetGoogle(klien, ID), /belum dipasang/);
});
