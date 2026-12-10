// Membangun satu berkas HTML mandiri per modul demo: semua JS, CSS, font, dan gambar ditanam di
// dalam berkasnya, jadi bisa dibuka langsung dari disk tanpa server.
//   node bundel/bangun.mjs                 -> kelima modul
//   node bundel/bangun.mjs safety-crisis   -> satu modul
// Hasil: ../bundel-html/<nomor>-<id>.html
import { build } from "vite";
import react from "@vitejs/plugin-react";
import { readFileSync, writeFileSync, mkdirSync, readdirSync, rmSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { DEMO_SYSTEMS } from "../src/pages/demo/demoSystems.js";

const AKAR = dirname(fileURLToPath(import.meta.url));
const WEB = resolve(AKAR, "..");
const KELUAR = resolve(WEB, "..", "bundel-html");
const SEMENTARA = resolve(WEB, "node_modules", ".bundel-sementara");

// Isi tambahan per modul: laporan HTML (Keuangan) atau tampilan akun yang datanya direkam.
function kodeEkstra(sistemId) {
  if (sistemId === "finance-planning") {
    const html = readFileSync(resolve(WEB, "..", "supabase", "demo", "laporan-keuangan.html"), "utf8");
    return `export const laporanHtml = ${JSON.stringify(html)};\nexport const tampilanLain = {};`;
  }
  const akun = resolve(AKAR, "akun", `${sistemId}.jsx`);
  if (existsSync(akun)) {
    return `export const laporanHtml = "";\nimport T from ${JSON.stringify(akun.split("\\").join("/"))};\nexport const tampilanLain = { akun: T };`;
  }
  return `export const laporanHtml = "";\nexport const tampilanLain = {};`;
}

function pluginEkstra(sistemId) {
  const ID = "virtual:bundel-ekstra";
  const scContoh = resolve(AKAR, "akun", "useScDataContoh.js");
  return {
    name: "bundel-ekstra",
    enforce: "pre",
    resolveId(id, importer) {
      if (id === ID) return "\0" + ID;
      // Teacher Growth: hook data School Culture diganti data contoh sc.mock.ts.
      if (sistemId === "teacher-growth" && /useScData(\.js)?$/.test(id) && /[\\/]pages[\\/]sc[\\/]/.test(importer || "")) {
        return scContoh;
      }
      return null;
    },
    load: (id) => (id === "\0" + ID ? kodeEkstra(sistemId) : null),
  };
}

const MIME = { ".png": "image/png", ".svg": "image/svg+xml", ".json": "application/json", ".jpg": "image/jpeg" };

// Rujukan absolut ke berkas public/ ("/favicon-512.png") diganti data URI.
function tanamPublic(teks) {
  const pub = resolve(WEB, "public");
  for (const nama of readdirSync(pub)) {
    const ext = nama.slice(nama.lastIndexOf("."));
    if (!MIME[ext]) continue;
    const pola = new RegExp(`(["'\`(])/${nama.replace(/[.]/g, "\\.")}(["'\`)])`, "g");
    if (!pola.test(teks)) continue;
    const uri = `data:${MIME[ext]};base64,${readFileSync(join(pub, nama)).toString("base64")}`;
    teks = teks.replace(pola, (_, a, b) => `${a}${uri}${b}`);
  }
  return teks;
}

async function bangun(sistem) {
  const outDir = join(SEMENTARA, sistem.id);
  await build({
    root: AKAR,
    configFile: false,
    logLevel: "warn",
    publicDir: false,
    base: "./",
    plugins: [react(), pluginEkstra(sistem.id)],
    define: {
      __BUNDEL_MODUL__: JSON.stringify(sistem.id),
      "import.meta.env.VITE_BUNDEL": "true",
    },
    build: {
      outDir,
      emptyOutDir: true,
      assetsInlineLimit: () => true,
      cssCodeSplit: false,
      modulePreload: false,
      chunkSizeWarningLimit: 100000,
      rollupOptions: { output: { codeSplitting: false } },
    },
  });

  let html = readFileSync(join(outDir, "index.html"), "utf8");
  const aset = join(outDir, "assets");
  const berkas = existsSync(aset) ? readdirSync(aset) : [];
  const js = berkas.filter((f) => f.endsWith(".js"));
  const css = berkas.filter((f) => f.endsWith(".css"));
  if (js.length !== 1) throw new Error(`${sistem.id}: harus satu berkas JS, dapat ${js.length}`);

  html = html.replace(/<script type="module"[^>]*src="[^"]*"><\/script>/, "");
  html = html.replace(/<link rel="stylesheet"[^>]*>/g, "");
  html = html.replace(/<link rel="icon"[^>]*>/, '<link rel="icon" type="image/png" href="/favicon-512.png" />');
  const gaya = css.map((f) => readFileSync(join(aset, f), "utf8")).join("\n");
  const skrip = readFileSync(join(aset, js[0]), "utf8").replace(/<\/script/gi, "<\\/script");
  html = html.replace("</head>", () => `<style>${gaya}</style>\n</head>`);
  html = html.replace("</body>", () => `<script type="module">${skrip}</script>\n</body>`);
  html = tanamPublic(html);

  mkdirSync(KELUAR, { recursive: true });
  const nama = `${sistem.nomor}-${sistem.id}.html`;
  writeFileSync(join(KELUAR, nama), html);
  console.log(`${nama}  ${(Buffer.byteLength(html) / 1024 / 1024).toFixed(2)} MB`);
}

const pilihan = process.argv.slice(2);
const daftar = pilihan.length ? DEMO_SYSTEMS.filter((s) => pilihan.includes(s.id)) : DEMO_SYSTEMS;
for (const s of daftar) await bangun(s);
rmSync(SEMENTARA, { recursive: true, force: true });
