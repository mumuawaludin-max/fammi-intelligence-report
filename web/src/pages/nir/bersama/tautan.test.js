import test from "node:test";
import assert from "node:assert/strict";
import { ASAL_SUPABASE, ATRIBUT_TAUTAN_KELUAR, logoAman, tautanRapor, tokenDariPath, tokenSah } from "./tautan.js";
import { datasetEkstrem, TOKEN_EKSTREM } from "../lib/wizard.js";
import { bacaJson } from "../lib/__uji__/bantu.js";

const TOKEN = "AbCdEfGhIjKlMnOpQrSt-_";
const ASAL = "https://hypzmczwpigkyomzgjdb.supabase.co";
const LOGO = `${ASAL}/storage/v1/object/public/school-logos/SMA-TELKOM/logo.png`;

test("tautanRapor: asal tetap fammi.id, path /r/<token>, tanpa parameter (K02)", () => {
  assert.equal(tautanRapor(TOKEN), `https://fammi.id/r/${TOKEN}`);
  assert.equal(tautanRapor(TOKEN_EKSTREM), `https://fammi.id/r/${TOKEN_EKSTREM}`);
  const u = new URL(tautanRapor(TOKEN));
  assert.equal(u.search, "");
  assert.equal(u.hash, "");
});

test("tautanRapor menolak token salah bentuk", () => {
  for (const t of [null, undefined, "", "pendek", `${TOKEN}x`, TOKEN.slice(1), "AbCdEfGhIjKlMnOpQrSt+/", "AbCdEfGhIjKlMnOpQrSt=="," AbCdEfGhIjKlMnOpQrSt-", 12345]) {
    assert.throws(() => tautanRapor(t), /nir:token_tidak_sah/, String(t));
    assert.equal(tokenSah(t), false, String(t));
  }
});

test("tautanRapor cocok dengan datasetEkstrem (dipakai uji ekstrem CMS)", () => {
  const e = datasetEkstrem(bacaJson("template-telkom.json"), { tautanRapor });
  assert.equal(e.tautan, `https://fammi.id/r/${TOKEN_EKSTREM}`);
});

test("tokenDariPath: hanya /r/<token> yang sah", () => {
  assert.equal(tokenDariPath(`/r/${TOKEN}`), TOKEN);
  assert.equal(tokenDariPath(`/r/${TOKEN}/`), TOKEN);
  assert.equal(tokenDariPath("/r/pendek"), null);
  assert.equal(tokenDariPath(`/r/${TOKEN}/lain`), null);
  assert.equal(tokenDariPath(`/buku/${TOKEN}`), null);
  assert.equal(tokenDariPath("/r/"), null);
  assert.equal(tokenDariPath(undefined), null);
});

test("logoAman: hanya https dari bucket school-logos proyek ini (K26)", () => {
  assert.equal(ASAL_SUPABASE, ASAL);
  assert.equal(logoAman(LOGO), LOGO);
  assert.equal(logoAman(`${ASAL}/storage/v1/object/public/school-logos/a_b-c.1.jpeg`), `${ASAL}/storage/v1/object/public/school-logos/a_b-c.1.jpeg`);
  const tolak = [
    null, undefined, "", 42,
    LOGO.replace("https://", "http://"),
    "https://abcdefghijabcdefghij.supabase.co/storage/v1/object/public/school-logos/logo.png",
    `${ASAL}/storage/v1/object/public/lain/logo.png`,
    `${ASAL}/storage/v1/object/public/school-logos/`,
    `${ASAL}/storage/v1/object/public/school-logos/../rahasia.png`,
    `${ASAL}/storage/v1/object/public/school-logos/a/../../b.png`,
    `${LOGO}?x=1`,
    `${LOGO}#x`,
    `${ASAL}/storage/v1/object/public/school-logos/logo%2e.png`,
    `${ASAL}/storage/v1/object/public/school-logos/logo .png`,
    `${ASAL}.evil.test/storage/v1/object/public/school-logos/logo.png`,
    `https://user@hypzmczwpigkyomzgjdb.supabase.co/storage/v1/object/public/school-logos/logo.png`,
    "javascript:alert(1)",
    "data:image/png;base64,AAAA",
    `${ASAL}/storage/v1/object/public/school-logos/${"a".repeat(201)}`,
  ];
  for (const u of tolak) assert.equal(logoAman(u), null, String(u));
});

test("logoAman memakai asal yang diberikan dan menolak asal bukan https", () => {
  const asal = "https://abcdefghijabcdefghij.supabase.co";
  const url = `${asal}/storage/v1/object/public/school-logos/x.png`;
  assert.equal(logoAman(url, asal), url);
  assert.equal(logoAman(url, `${asal}/`), url);
  assert.equal(logoAman(LOGO, asal), null);
  assert.equal(logoAman("http://localhost:54321/storage/v1/object/public/school-logos/x.png", "http://localhost:54321"), null);
});

test("ATRIBUT_TAUTAN_KELUAR memuat noopener noreferrer (K10)", () => {
  assert.deepEqual({ ...ATRIBUT_TAUTAN_KELUAR }, { target: "_blank", rel: "noopener noreferrer" });
  assert.ok(Object.isFrozen(ATRIBUT_TAUTAN_KELUAR));
});

test("pages/nir tidak merujuk import.meta.env utuh (variabel VITE_* tidak ikut tertanam ke bundle)", async () => {
  const fs = await import("node:fs");
  const path = await import("node:path");
  const akar = path.resolve(import.meta.dirname, "..");
  const berkas = fs.readdirSync(akar, { recursive: true })
    .map(String)
    .filter((f) => /\.(m?js|jsx)$/.test(f) && !/\.test\.m?js$/.test(f) && !f.split(/[\\/]/).includes("node_modules"));
  assert.ok(berkas.length > 0);
  const pelanggar = [];
  for (const f of berkas) {
    // Komentar dibuang dulu supaya penjelasan di komentar tidak terhitung.
    const kode = fs.readFileSync(path.join(akar, f), "utf8")
      .replace(/\/\*[\s\S]*?\*\//g, "")
      .replace(/(^|[^:"'`])\/\/.*$/gm, "$1");
    // Sah: import.meta.env.KUNCI atau import.meta.env?.KUNCI. Selain itu (objek utuh) dilarang.
    if (/import\.meta\.env(?!\??\.[A-Za-z_$])/.test(kode)) pelanggar.push(f);
  }
  assert.deepEqual(pelanggar, []);
});
