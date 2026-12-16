// Rute publik rapor orang tua /r/<token> (arsitektur 8.1, kontrol K09/K10/K12): rewrite dan
// kelima header keamanan wajib ada dan sama di vercel.json (Vercel) dan public/.htaccess
// (Hostinger, fammi.id). Kesamaan akar rute dengan /buku dan /profil sudah dijaga
// src/pages/buku/bukuAlat.test.js; uji ini fokus pada header dan pola path rapor.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const vercel = JSON.parse(readFileSync(new URL("../../vercel.json", import.meta.url), "utf8"));
const htaccess = readFileSync(new URL("../../public/.htaccess", import.meta.url), "utf8");
const main = readFileSync(new URL("../../src/main.jsx", import.meta.url), "utf8");

const HEADER_RAPOR = {
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "X-Frame-Options": "DENY",
  "Content-Security-Policy": "frame-ancestors 'none'",
  "Cache-Control": "no-store",
};

test("vercel.json: /r/:token di-rewrite ke index.html", () => {
  assert.ok(vercel.rewrites.some((r) => r.source === "/r/:token" && r.destination === "/index.html"));
});

test("vercel.json: kelima header rapor terpasang untuk /r/", () => {
  const blok = (vercel.headers || []).find((h) => h.source === "/r/(.*)");
  assert.ok(blok, "blok headers untuk /r/(.*) wajib ada");
  const peta = Object.fromEntries(blok.headers.map((h) => [h.key, h.value]));
  assert.deepEqual(peta, HEADER_RAPOR);
});

test(".htaccess: rewrite /r/ dan penanda NIR_RAPOR", () => {
  assert.match(htaccess, /^\s*RewriteRule \^r\/ - \[E=NIR_RAPOR:1\]/m, "penanda env wajib dipasang lewat mod_rewrite");
  // Satu segmen token saja, sama dengan "/r/:token" di vercel.json, dan berkas sungguhan tidak ikut.
  const aturan = htaccess.match(/^\s*RewriteCond %\{REQUEST_FILENAME\} !-f\r?\n\s*RewriteRule \^r\/\[\^\/\]\+\/\?\$ \/index\.html \[L\]/m);
  assert.ok(aturan, "rapor /r/ wajib punya RewriteRule satu segmen sendiri dengan RewriteCond !-f");
  const re = /^r\/[^/]+\/?$/;
  for (const p of ["r/AbCdEfGhIjKlMnOpQrStUv", "r/abc/"]) assert.ok(re.test(p), p);
  for (const p of ["r", "r/", "r/a/b", "rapor/abc"]) assert.ok(!re.test(p), p);
  const bersama = htaccess.match(/^\s*RewriteRule \^\(([^)]+)\)\(\/\.\*\)\?\$ \/index\.html/m);
  assert.ok(bersama && !bersama[1].split("|").includes("r"), "akar r tidak boleh ikut aturan rute bersama yang menerima path bertingkat");
  // Penanda dipasang sebelum aturan rewrite ke index.html, kalau sesudahnya tidak pernah jalan.
  assert.ok(htaccess.indexOf("[E=NIR_RAPOR:1]") < htaccess.indexOf(aturan[0]));
});

test(".htaccess: kelima header rapor sama nilainya dengan vercel.json, untuk kedua nama env", () => {
  for (const [kunci, nilai] of Object.entries(HEADER_RAPOR)) {
    for (const env of ["NIR_RAPOR", "REDIRECT_NIR_RAPOR"]) {
      const baris = new RegExp(`Header (always )?set ${kunci} "${nilai.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}" env=${env}\\b`);
      assert.match(htaccess, baris, `${kunci} untuk env=${env}`);
    }
  }
  // Cache-Control no-store wajib di dalam FilesMatch .html, kalau di luar tertimpa no-cache.
  const blokHtml = htaccess.match(/<FilesMatch "\\\.html\$">[\s\S]*?<\/FilesMatch>/);
  assert.ok(blokHtml && blokHtml[0].includes('"no-store" env=REDIRECT_NIR_RAPOR'));
});

test("main.jsx: pola path rapor sama dengan kontrak token dan dimuat lazy", () => {
  assert.match(main, /lazy\(\(\) => import\("\.\/pages\/nir\/rapor\/RuteRapor\.jsx"\)\)/);
  const pola = main.match(/const diRapor = \/(.+)\/\.test\(pathBersih\);/);
  assert.ok(pola, "diRapor wajib ada");
  const re = new RegExp(pola[1]);
  for (const p of ["/r/AbCdEfGhIjKlMnOpQrStUv", "/r/abc"]) assert.ok(re.test(p), p);
  for (const p of ["/r", "/r/a/b", "/rapor/x", "/buku/r/x"]) assert.ok(!re.test(p), p);
});
