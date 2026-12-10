/*
 * Service worker Fammi Penerbit (fammi.id/buku), didaftarkan dengan scope /buku sehingga
 * bagian lain aplikasi FIR tidak ikut dikendalikan. Tugasnya hanya satu: membuat buku yang
 * sudah disimpan offline tetap bisa dibuka tanpa internet.
 *
 * - Navigasi /buku...: jaringan dulu; kalau gagal, kerangka halaman /buku dari cache.
 * - /assets/ (nama berkas ber-hash, tidak pernah berubah): cache dulu, dan disimpan saat lewat.
 * - Sampul dan PDF tersimpan: dari cache bila ada.
 * - Permintaan lain (API Supabase, dsb.) tidak disentuh.
 *
 * Nama cache wajib sama dengan CACHE_APLIKASI di src/pages/buku/bukuOffline.js. Sampul dan PDF
 * tersimpan ada di cache lain (CACHE_BERKAS) dan ditemukan lewat caches.match tanpa nama cache.
 */
const CACHE_APLIKASI = "fammi-buku-aplikasi-v1";

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (e) => e.waitUntil(self.clients.claim()));

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  const sendiri = url.origin === self.location.origin;

  if (req.mode === "navigate") {
    if (!sendiri || !/^\/buku(\/|$)/.test(url.pathname)) return;
    e.respondWith(navigasi(req));
    return;
  }

  if (sendiri && url.pathname.startsWith("/assets/")) {
    e.respondWith(asetTetap(req));
    return;
  }

  // Sampul (gambar, termasuk dari bucket Storage) dan berkas bawaan /buku-bawaan/.
  if (req.destination === "image" || (sendiri && url.pathname.startsWith("/buku-bawaan/"))) {
    e.respondWith(
      fetch(req).catch(async () => (await caches.match(req, { ignoreVary: true })) || Response.error()),
    );
  }
});

async function navigasi(req) {
  try {
    const r = await fetch(req);
    // Simpan kerangka terbaru hanya bila sudah ada buku tersimpan (cache aplikasi sudah dibuat).
    if (r.ok && (await caches.has(CACHE_APLIKASI))) {
      (await caches.open(CACHE_APLIKASI)).put("/buku", r.clone());
    }
    return r;
  } catch {
    const kerangka = await caches.match("/buku", { cacheName: CACHE_APLIKASI, ignoreVary: true });
    return kerangka || Response.error();
  }
}

async function asetTetap(req) {
  // ignoreVary: server mengirim "Vary: Origin" dsb., dan permintaan modul JS membawa header Origin
  // yang tidak ada saat berkas disimpan; tanpa ini salinannya tidak pernah cocok.
  const ada = await caches.match(req, { cacheName: CACHE_APLIKASI, ignoreVary: true });
  if (ada) return ada;
  const r = await fetch(req);
  if (r.ok && (await caches.has(CACHE_APLIKASI))) {
    (await caches.open(CACHE_APLIKASI)).put(req, r.clone());
  }
  return r;
}
