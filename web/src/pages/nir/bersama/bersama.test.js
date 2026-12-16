import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { PALET_NIR, WARNA_KATEGORI, heksKategori, heksNir, kodeWarna, tokenKategori, varNir, warnaKategori } from "./warna.js";
import { IKON_MATERIAL, KOTAK_IKON, NAMA_IKON, dataIkon } from "./ikonMaterial.js";

const DIR = import.meta.dirname;
const DIR_NIR = path.resolve(DIR, "..");
const DIR_IKON_BUNDLE = path.resolve(DIR, "../../../../nir-data-lokal/4_kode/aset/ikon");

function berkasDi(dir, pola) {
  const hasil = [];
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name !== "__fixtures__" && e.name !== "node_modules") hasil.push(...berkasDi(p, pola));
    } else if (pola.test(e.name)) hasil.push(p);
  }
  return hasil;
}

test("token CSS --nir-* sama persis dengan PALET_NIR, tanpa warna lain", () => {
  const css = fs.readFileSync(path.join(DIR_NIR, "nirTokens.module.css"), "utf8");
  const diCss = Object.fromEntries([...css.matchAll(/--nir-([a-z0-9-]+):\s*(#[0-9A-Fa-f]{3,8})\s*;/g)].map((m) => [m[1], m[2].toUpperCase()]));
  assert.deepEqual(diCss, Object.fromEntries(Object.entries(PALET_NIR).map(([k, v]) => [k, v.toUpperCase()])));
  // Hex di luar deklarasi token tidak boleh ada.
  const sisa = css.replace(/--nir-[a-z0-9-]+:\s*#[0-9A-Fa-f]{3,8}\s*;/g, "");
  assert.deepEqual(sisa.match(/#[0-9A-Fa-f]{3,8}\b/g) ?? [], []);
});

test("warna kategori: kode sama dengan lib/template.js, yang tidak dikenal jatuh ke abu", () => {
  // WARNA tidak diekspor lib/template.js; dibaca dari sumbernya.
  const sumber = fs.readFileSync(path.join(DIR_NIR, "lib/template.js"), "utf8");
  const WARNA = JSON.parse(/const WARNA = (\[[^\]]*\]);/.exec(sumber)[1]);
  assert.deepEqual([...WARNA_KATEGORI].sort(), [...WARNA].sort());
  for (const w of WARNA_KATEGORI) {
    const v = warnaKategori(w);
    const h = heksKategori(w);
    for (const peran of ["isi", "latar", "teks"]) {
      assert.match(v[peran], /^var\(--nir-[a-z0-9-]+\)$/);
      assert.match(h[peran], /^#[0-9A-F]{6}$/);
      assert.equal(v[peran], varNir(tokenKategori(w)[peran]));
    }
  }
  assert.equal(kodeWarna("jingga"), "abu");
  assert.equal(kodeWarna(undefined), "abu");
  assert.deepEqual(warnaKategori("tidak-ada"), warnaKategori("abu"));
  assert.throws(() => varNir("biru"));
});

test("ikon Material: data path sah, beku, dan sama dengan SVG bundle bila ada", () => {
  assert.equal(KOTAK_IKON, 24);
  assert.ok(NAMA_IKON.length > 0);
  assert.ok(Object.isFrozen(IKON_MATERIAL));
  for (const n of NAMA_IKON) {
    const ikon = dataIkon(n);
    assert.ok(Object.isFrozen(ikon), n);
    assert.match(ikon.d, /^[Mm][0-9MmLlHhVvCcSsQqTtAaZz .,-]+$/, n);
    assert.ok(ikon.aturanIsi === undefined || ikon.aturanIsi === "evenodd", n);
  }
  assert.throws(() => dataIkon("tidak_ada"), /nir:ikon_tidak_dikenal/);
  assert.ok(fs.existsSync(path.join(DIR, "LICENSE-material-design-icons.txt")));

  if (!fs.existsSync(DIR_IKON_BUNDLE)) return;
  const svg = fs.readdirSync(DIR_IKON_BUNDLE).filter((f) => f.endsWith(".svg")).map((f) => f.slice(0, -4)).sort();
  // Semua ikon bundle wajib ada; tambahan sesudah bundle (thumb_down) boleh.
  for (const n of svg) assert.ok(NAMA_IKON.includes(n), n);
  for (const n of svg) {
    const teks = fs.readFileSync(path.join(DIR_IKON_BUNDLE, `${n}.svg`), "utf8");
    const d = [...teks.matchAll(/<path[^>]*\sd="([^"]+)"/g)].map((m) => m[1]).join("");
    assert.equal(dataIkon(n).d, d, n);
    assert.equal(dataIkon(n).aturanIsi, /fill-rule="evenodd"/.test(teks) ? "evenodd" : undefined, n);
  }
});

test("K10: setiap target=_blank di modul nir memakai rel noopener noreferrer", () => {
  for (const f of berkasDi(DIR_NIR, /\.(jsx?|tsx?)$/)) {
    const teks = fs.readFileSync(f, "utf8");
    for (const m of teks.matchAll(/<[A-Za-z][^>]*target\s*=\s*\{?\s*["']_blank["'][^>]*>/g)) {
      assert.match(m[0], /rel\s*=\s*\{?\s*["']noopener noreferrer["']/, `${path.relative(DIR_NIR, f)}: ${m[0].slice(0, 120)}`);
    }
    for (const m of teks.matchAll(/window\.open\(([^)]*)\)/g)) {
      assert.match(m[1], /noopener/, `${path.relative(DIR_NIR, f)}: window.open tanpa noopener`);
    }
  }
});

test("komponen nir tidak memakai dangerouslySetInnerHTML dan tidak menulis localStorage di rute rapor", () => {
  for (const f of berkasDi(DIR_NIR, /\.(jsx?|tsx?)$/)) {
    if (/\.test\.js$/.test(f)) continue;
    const teks = fs.readFileSync(f, "utf8");
    assert.ok(!teks.includes("dangerouslySetInnerHTML"), path.relative(DIR_NIR, f));
    if (f.includes(`${path.sep}rapor${path.sep}`)) assert.ok(!/localStorage|sessionStorage/.test(teks), path.relative(DIR_NIR, f));
  }
});

test("font modul ikut token global Google Sans Flex; Archivo tidak dipakai lagi", () => {
  const token = fs.readFileSync(path.join(DIR_NIR, "nirTokens.module.css"), "utf8");
  assert.match(token, /--nir-font: var\(--font-body/);
  for (const f of berkasDi(DIR_NIR, /\.(jsx?|css)$/)) {
    if (/\.test\.js$/.test(f)) continue;
    assert.ok(!/archivo/i.test(fs.readFileSync(f, "utf8")), path.relative(DIR_NIR, f));
  }
  // PDF memakai instans statis keluarga yang sama.
  assert.match(fs.readFileSync(path.join(DIR_NIR, "pdf", "fontPdf.js"), "utf8"), /@fontsource\/google-sans-flex\/files\/google-sans-flex-latin-400-normal\.woff\?url/);
});

test("pemuat bundle dev (RA12): tanpa nama berkas bundle tertulis, satu-satunya pemanggil /__nir-bundle/ di pages/nir", () => {
  const pemuat = fs.readFileSync(path.join(DIR, "bundleDev.js"), "utf8");
  // Berkas dipilih dari daftar menurut nama sheet template, jadi tidak ada literal nama .xlsx atau .csv.
  assert.doesNotMatch(pemuat, /["'`][^"'`\n]*\.(xlsx|csv)["'`]/i);
  assert.match(pemuat, /if \(!import\.meta\.env\.DEV\) return null;/);
  const pemanggil = berkasDi(DIR_NIR, /\.(m?js|jsx)$/)
    .filter((f) => !/\.test\.m?js$/.test(f))
    .filter((f) => /fetch\([^)]*__nir-bundle/.test(fs.readFileSync(f, "utf8")) || /AWALAN\s*=\s*"\/__nir-bundle\//.test(fs.readFileSync(f, "utf8")))
    .map((f) => path.basename(f));
  assert.deepEqual(pemanggil, ["bundleDev.js"]);
  const semai = fs.readFileSync(path.join(DIR, "SemaiPreview.js"), "utf8");
  assert.doesNotMatch(semai, /\.xlsx["'`]/i);
  assert.match(semai, /muatBundleDev\(/);
});

test("kontras teks label kategori di atas latarnya minimal 4,5:1 (WCAG AA teks kecil)", () => {
  const luminans = (h) => {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
      .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const kontras = (a, b) => {
    const [x, y] = [luminans(a), luminans(b)].sort((m, n) => n - m);
    return (x + 0.05) / (y + 0.05);
  };
  for (const w of WARNA_KATEGORI) {
    const h = heksKategori(w);
    assert.ok(kontras(h.teks, h.latar) >= 4.5, `${w}: ${kontras(h.teks, h.latar).toFixed(2)}`);
  }
  // Angka tahap tindak lanjut di rapor (RaporIsi.jsx WARNA_TAHAP).
  const sumber = fs.readFileSync(path.join(DIR_NIR, "rapor/RaporIsi.jsx"), "utf8");
  const tahap = [...sumber.matchAll(/\{ latar: "([a-z-]+)", teks: "([a-z-]+)" \}/g)];
  assert.ok(tahap.length >= 1);
  for (const [, latar, teks] of tahap) {
    assert.ok(kontras(heksNir(teks), heksNir(latar)) >= 4.5, `tahap ${latar}/${teks}`);
  }
});

test("teks di layar tidak memakai abu-teks (kontras 2,85:1, di bawah AA)", () => {
  // abu-teks hanya untuk unsur non-teks; teks abu memakai tinta-2. Jalur PDF (pdf/) diatur terpisah.
  const berkas = [
    ...berkasDi(path.join(DIR_NIR, "rapor"), /\.(jsx|css)$/),
    ...berkasDi(path.join(DIR_NIR, "walas"), /\.(jsx|css)$/),
    ...berkasDi(path.join(DIR_NIR, "bersama"), /\.(jsx|css)$/),
  ];
  const pelanggar = [];
  for (const b of berkas) {
    const isi = fs.readFileSync(b, "utf8");
    if (/var\(--nir-abu-teks\)|varNir\(\s*["']abu-teks["']\s*\)/.test(isi)) pelanggar.push(path.relative(DIR_NIR, b));
  }
  assert.deepEqual(pelanggar, []);
});

test("tombol aksi dashboard tidak diurutkan ulang lewat CSS, jadi fokus Tab mengikuti tampilan", () => {
  const css = fs.readFileSync(path.join(DIR_NIR, "walas", "walas.module.css"), "utf8");
  const blokAksi = [...css.matchAll(/\.aksi[^{]*\{([^}]*)\}/g)].map((m) => m[1]).join("\n");
  assert.doesNotMatch(blokAksi, /\border\s*:/);
  assert.doesNotMatch(blokAksi, /grid-row\s*:/);
  assert.doesNotMatch(blokAksi, /grid-area\s*:/);
});
