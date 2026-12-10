import { test } from "node:test";
import assert from "node:assert/strict";
import { literal, susunSql, PENANDA_SANDI, USERNAME, YAYASAN_ID } from "./sql-rapor.mjs";
import { RAPOR_CONTOH } from "../../src/pages/assaadah/raporContoh.js";

test("literal dollar-quote tahan kutip tunggal dan tag bentrok", () => {
  assert.equal(literal("Assa'adah"), "$rapor$Assa'adah$rapor$");
  assert.equal(literal("a $rapor$ b"), "$rapor_$a $rapor$ b$rapor_$");
});

test("dataset contoh ditolak, dataset asli menghasilkan SQL dengan penanda sandi", () => {
  assert.throws(() => susunSql(RAPOR_CONTOH), /contoh/);
  const asli = { ...structuredClone(RAPOR_CONTOH), contoh: false, dihitung: "2026-12-10" };
  const sql = susunSql(asli);
  assert.ok(sql.includes(`sandi text := '${PENANDA_SANDI}'`));
  // Penanda utuh hanya sekali, supaya Replace All tidak merusak pemeriksaan sandi.
  assert.equal(sql.split(PENANDA_SANDI).length - 1, 1);
  assert.ok(sql.includes("if sandi = ('ISI_KAT' || 'A_SANDI')"));
  assert.ok(sql.includes(`${USERNAME}@fammi.internal`));
  assert.ok(sql.includes(`array['${YAYASAN_ID}']`));
  // JSON di dalam literal harus utuh dan bisa dibaca balik.
  const m = sql.match(/\$rapor\$(\{.*\})\$rapor\$::jsonb/s);
  assert.ok(m, "literal jsonb tidak ditemukan");
  assert.deepEqual(JSON.parse(m[1]), asli);
});

test("dataset rusak ditolak sebelum jadi SQL", () => {
  const rusak = { ...structuredClone(RAPOR_CONTOH), contoh: false };
  delete rusak.halaman.risiko;
  assert.throws(() => susunSql(rusak), /periksaLaporan/);
});
