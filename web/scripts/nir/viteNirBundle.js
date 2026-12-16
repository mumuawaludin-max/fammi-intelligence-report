// Plugin Vite khusus dev server: menyajikan berkas bundle lokal web/nir-data-lokal/2_data_masukan/
// di /__nir-bundle/ untuk berkas *Preview. Hanya GET, hanya dari loopback, hanya .csv .xlsx .json,
// tanpa keluar dari folder akar, tanpa cache, dan tanpa mencatat nama berkas atau isinya.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
export const AKAR_BUNDLE = path.resolve(DIR, "..", "..", "nir-data-lokal", "2_data_masukan");
export const AWALAN = "/__nir-bundle/";
const EKSTENSI = new Set([".csv", ".xlsx", ".json"]);
const ALAMAT_LOOPBACK = new Set(["127.0.0.1", "::1", "::ffff:127.0.0.1"]);
const JENIS = { ".csv": "text/csv; charset=utf-8", ".json": "application/json; charset=utf-8", ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" };

/** Daftar berkas relatif (garis miring maju) yang boleh disajikan. */
export function daftarBerkas(akar = AKAR_BUNDLE) {
  if (!fs.existsSync(akar)) return [];
  const hasil = [];
  const jelajah = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name);
      if (e.isDirectory()) jelajah(p);
      else if (EKSTENSI.has(path.extname(e.name).toLowerCase())) hasil.push(path.relative(akar, p).split(path.sep).join("/"));
    }
  };
  jelajah(akar);
  return hasil.sort();
}

/**
 * Putuskan satu permintaan tanpa menyentuh jaringan. Diuji langsung oleh viteNirBundle.test.js.
 * @returns {{ status: number, berkas?: string, json?: object, jenis?: string }}
 */
export function putuskan({ method, url, alamat }, akar = AKAR_BUNDLE) {
  if (!ALAMAT_LOOPBACK.has(String(alamat ?? ""))) return { status: 403 };
  if (method !== "GET") return { status: 405 };
  const jalur = String(url ?? "").split("?")[0];
  if (!jalur.startsWith(AWALAN)) return { status: 404 };
  let rel;
  try {
    rel = decodeURIComponent(jalur.slice(AWALAN.length));
  } catch {
    return { status: 400 };
  }
  if (rel === "daftar") {
    const ada = fs.existsSync(akar);
    return { status: 200, json: { ada, berkas: ada ? daftarBerkas(akar) : [] } };
  }
  // eslint-disable-next-line no-control-regex
  if (!rel || rel.includes("..") || rel.includes("\\") || /[\u0000-\u001f\u007f]/.test(rel) || path.isAbsolute(rel)) return { status: 400 };
  if (!EKSTENSI.has(path.extname(rel).toLowerCase())) return { status: 404 };
  const penuh = path.resolve(akar, rel);
  if (penuh !== akar && !penuh.startsWith(akar + path.sep)) return { status: 400 };
  if (!fs.existsSync(penuh) || !fs.statSync(penuh).isFile()) return { status: 404 };
  return { status: 200, berkas: penuh, jenis: JENIS[path.extname(rel).toLowerCase()] };
}

/** Plugin Vite; hanya aktif saat `vite serve`. */
export function nirBundleDev() {
  return {
    name: "nir-bundle-dev",
    apply: "serve",
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (!String(req.url ?? "").startsWith(AWALAN)) return next();
        const keputusan = putuskan({ method: req.method, url: req.url, alamat: req.socket?.remoteAddress });
        res.setHeader("Cache-Control", "no-store");
        res.setHeader("X-Content-Type-Options", "nosniff");
        if (keputusan.status !== 200) {
          res.statusCode = keputusan.status;
          res.end();
          return;
        }
        res.statusCode = 200;
        if (keputusan.json) {
          res.setHeader("Content-Type", "application/json; charset=utf-8");
          res.end(JSON.stringify(keputusan.json));
          return;
        }
        res.setHeader("Content-Type", keputusan.jenis);
        fs.createReadStream(keputusan.berkas).pipe(res);
      });
    },
  };
}
