import { useEffect, useState, useSyncExternalStore } from "react";
import { URL_RENDERER, URL_WORKER } from "./pdfPekerja";

/**
 * Simpan offline ala YouTube untuk Fammi Penerbit: buku disimpan DI DALAM aplikasi (Cache
 * Storage browser), bukan diunduh sebagai berkas. Buku tersimpan tetap bisa dibuka dari
 * fammi.id/buku tanpa internet, lewat service worker /buku-sw.js yang menyajikan kerangka
 * halaman dari cache.
 *
 * Yang disimpan hanya data publik: PDF dan sampul yang sama dengan yang dibaca siapa pun, plus
 * daftar judul tersimpan dan salinan katalog di localStorage. Tidak ada data pengguna.
 */

export const CACHE_BERKAS = "fammi-buku-berkas-v1";   // PDF dan sampul buku tersimpan
export const CACHE_APLIKASI = "fammi-buku-aplikasi-v1"; // kerangka halaman: HTML, JS, CSS, font
const KUNCI_DAFTAR = "fammi.buku.tersimpan.v1";
const KUNCI_KATALOG = "fammi.buku.katalog.v1";
const PERISTIWA = "fammi-buku-tersimpan";

/** Browser mendukung simpan offline (Cache Storage dan service worker). */
export function bisaOffline() {
  return typeof window !== "undefined" && "caches" in window && "serviceWorker" in navigator;
}

/* ---------------- Daftar buku tersimpan ---------------- */

function bacaDaftar() {
  try {
    return JSON.parse(localStorage.getItem(KUNCI_DAFTAR)) || {};
  } catch {
    return {};
  }
}

function tulisDaftar(daftar) {
  localStorage.setItem(KUNCI_DAFTAR, JSON.stringify(daftar));
  cacheDaftar = null;
  window.dispatchEvent(new Event(PERISTIWA));
}

let cacheDaftar = null;
function ambilDaftar() {
  if (!cacheDaftar) cacheDaftar = bacaDaftar();
  return cacheDaftar;
}

function langganan(ulang) {
  const tiap = () => { cacheDaftar = null; ulang(); };
  window.addEventListener(PERISTIWA, tiap);
  window.addEventListener("storage", tiap); // tab lain menyimpan atau menghapus
  return () => {
    window.removeEventListener(PERISTIWA, tiap);
    window.removeEventListener("storage", tiap);
  };
}

/** Peta slug -> { slug, judul, ukuran, disimpan, versi, urlPdf, urlSampul } buku yang tersimpan. */
export function useTersimpan() {
  return useSyncExternalStore(langganan, ambilDaftar, () => ({}));
}

/** Status jaringan. `false` saat perangkat offline. */
export function useDaring() {
  const [daring, setDaring] = useState(() => (typeof navigator === "undefined" ? true : navigator.onLine));
  useEffect(() => {
    const naik = () => setDaring(true);
    const turun = () => setDaring(false);
    window.addEventListener("online", naik);
    window.addEventListener("offline", turun);
    return () => {
      window.removeEventListener("online", naik);
      window.removeEventListener("offline", turun);
    };
  }, []);
  return daring;
}

/* ---------------- Simpan dan hapus ---------------- */

/** Galat yang pesannya bisa langsung ditampilkan: "penuh" atau "gagal". */
export function jenisGalat(e) {
  if (e?.name === "QuotaExceededError" || /quota/i.test(e?.message || "")) return "penuh";
  return "gagal";
}

/**
 * Simpan satu buku ke perangkat. `onProgres(persen)` dipanggil selama PDF diambil; `signal`
 * dari AbortController untuk membatalkan. Melempar galat bila gagal; batal melempar AbortError.
 */
export async function simpanOffline(buku, { urlPdf, urlSampul }, { onProgres, signal } = {}) {
  if (!bisaOffline()) throw new Error("tidak didukung");
  if (navigator.storage?.persist) navigator.storage.persist().catch(() => {});

  const respons = await fetch(urlPdf, { signal, cache: "no-store" });
  if (!respons.ok) throw new Error(`PDF ${respons.status}`);
  const total = Number(respons.headers.get("content-length")) || 0;

  // Baca bertahap supaya kemajuan bisa ditampilkan.
  const bagian = [];
  let terima = 0;
  const pembaca = respons.body?.getReader();
  if (pembaca) {
    for (;;) {
      const { done, value } = await pembaca.read();
      if (done) break;
      bagian.push(value);
      terima += value.length;
      if (total) onProgres?.(Math.min(99, Math.round((terima / total) * 100)));
    }
  } else {
    bagian.push(new Uint8Array(await respons.arrayBuffer()));
  }
  const isi = new Blob(bagian, { type: "application/pdf" });

  const berkas = await caches.open(CACHE_BERKAS);
  await berkas.put(urlPdf, new Response(isi, {
    headers: { "content-type": "application/pdf", "content-length": String(isi.size) },
  }));
  if (urlSampul) {
    try {
      const sampul = await fetch(urlSampul, { signal });
      if (sampul.ok) await berkas.put(urlSampul, sampul);
    } catch (e) {
      if (e?.name === "AbortError") throw e;
      /* sampul opsional; tanpa sampul, kartu memakai warna seri */
    }
  }

  await simpanKerangka();

  const daftar = { ...bacaDaftar() };
  daftar[buku.slug] = {
    slug: buku.slug,
    judul: buku.judul,
    ukuran: isi.size,
    disimpan: new Date().toISOString(),
    versi: buku.updated_at || null,
    urlPdf,
    urlSampul: urlSampul || null,
  };
  tulisDaftar(daftar);
  onProgres?.(100);
}

/** Hapus buku dari perangkat. */
export async function hapusOffline(slug) {
  const daftar = { ...bacaDaftar() };
  const data = daftar[slug];
  delete daftar[slug];
  tulisDaftar(daftar);
  if (!data || !bisaOffline()) return;
  const berkas = await caches.open(CACHE_BERKAS);
  await berkas.delete(data.urlPdf);
  if (data.urlSampul) await berkas.delete(data.urlSampul);
  // Tidak ada lagi buku tersimpan: kerangka halaman offline tidak dibutuhkan.
  if (Object.keys(daftar).length === 0) await caches.delete(CACHE_APLIKASI);
}

/** Isi PDF tersimpan sebagai Uint8Array, atau null bila belum disimpan. */
export async function pdfTersimpan(slug) {
  const data = bacaDaftar()[slug];
  if (!data || !bisaOffline()) return null;
  const respons = await (await caches.open(CACHE_BERKAS)).match(data.urlPdf);
  if (!respons) return null;
  return new Uint8Array(await respons.arrayBuffer());
}

/**
 * Simpan kerangka halaman supaya fammi.id/buku terbuka tanpa internet: HTML (/buku), lalu semua
 * berkas /assets/ yang sudah dimuat halaman ini, termasuk bagian pembaca PDF dan worker pdf.js.
 * Hanya di build produksi; di dev server berkasnya bukan /assets/ dan service worker tidak dipasang.
 */
async function simpanKerangka() {
  if (!import.meta.env.PROD) return;
  // Muat bagian pembaca lebih dulu supaya JS dan CSS-nya tercatat dan ikut tersimpan.
  await import("./PembacaPdf.jsx");
  const asal = window.location.origin;
  const url = new Set(["/buku", URL_WORKER, URL_RENDERER]);
  for (const r of performance.getEntriesByType("resource")) {
    if (!r.name.startsWith(asal)) continue;
    const jalur = new URL(r.name).pathname;
    if (jalur.startsWith("/assets/") || /^\/(favicon|logo)[^/]*\.(png|svg)$/.test(jalur)) url.add(jalur);
  }
  // Mulai dari cache kosong supaya berkas build lama tidak menumpuk antar-rilis.
  await caches.delete(CACHE_APLIKASI);
  const aplikasi = await caches.open(CACHE_APLIKASI);
  await Promise.all([...url].map(async (u) => {
    try {
      const r = await fetch(u, { cache: "no-cache" });
      if (r.ok) await aplikasi.put(u, r);
    } catch { /* satu berkas gagal tidak menggagalkan penyimpanan buku */ }
  }));
}

/** Daftarkan service worker halaman buku (produksi saja). */
export function pasangServiceWorker() {
  if (!import.meta.env.PROD || !bisaOffline()) return;
  navigator.serviceWorker.register("/buku-sw.js", { scope: "/buku" }).catch(() => {});
}

/* ---------------- Salinan katalog untuk dibuka offline ---------------- */

export function simpanSalinanKatalog(buku, seri) {
  try {
    localStorage.setItem(KUNCI_KATALOG, JSON.stringify({ buku, seri, waktu: Date.now() }));
  } catch { /* penyimpanan penuh: katalog tetap jalan saat daring */ }
}

export function bacaSalinanKatalog() {
  try {
    const data = JSON.parse(localStorage.getItem(KUNCI_KATALOG));
    return data?.buku ? data : null;
  } catch {
    return null;
  }
}

/** "9,8 MB" */
export function formatUkuran(byte) {
  if (!byte) return "";
  const mb = byte / 1024 / 1024;
  return `${mb.toLocaleString("id-ID", { maximumFractionDigits: mb < 10 ? 1 : 0 })} MB`;
}

/* ---------------- Proses simpan yang sedang berjalan ---------------- */

// Satu proses per buku, hidup di luar komponen supaya kemajuan tetap berjalan saat pengguna
// pindah dari halaman detail ke pembaca (seperti unduhan di YouTube).
const proses = new Map(); // slug -> { persen, galat, pengendali }
const pendengarProses = new Set();
let potretProses = {};

function umumkanProses() {
  potretProses = Object.fromEntries([...proses].map(([k, v]) => [k, { persen: v.persen, galat: v.galat }]));
  pendengarProses.forEach((f) => f());
}

/** Peta slug -> { persen, galat } untuk buku yang sedang (atau gagal) disimpan. */
export function useProsesSimpan() {
  return useSyncExternalStore(
    (ulang) => { pendengarProses.add(ulang); return () => pendengarProses.delete(ulang); },
    () => potretProses,
    () => potretProses,
  );
}

/** Mulai menyimpan buku. Proses yang sama tidak dijalankan dua kali. */
export function mulaiSimpan(buku, berkas) {
  if (proses.get(buku.slug)?.pengendali) return;
  const pengendali = new AbortController();
  const p = { persen: 0, galat: null, pengendali };
  proses.set(buku.slug, p);
  umumkanProses();
  simpanOffline(buku, berkas, {
    signal: pengendali.signal,
    onProgres: (n) => { p.persen = n; umumkanProses(); },
  })
    .then(() => { proses.delete(buku.slug); umumkanProses(); })
    .catch((e) => {
      if (e?.name === "AbortError") proses.delete(buku.slug);
      else proses.set(buku.slug, { persen: 0, galat: jenisGalat(e), pengendali: null });
      umumkanProses();
    });
}

export function batalSimpan(slug) {
  const p = proses.get(slug);
  if (p?.pengendali) p.pengendali.abort();
  else { proses.delete(slug); umumkanProses(); }
}
