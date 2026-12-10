// Aturan murni halaman Fammi Penerbit (fammi.id/buku). Tanpa React dan tanpa Supabase supaya
// bisa diuji dengan node --test (bukuAlat.test.js).

export const BUCKET_BUKU = "buku";

/** Warna seri yang sah, sama dengan check constraint buku_seri.warna. */
export const WARNA_SERI = ["ungu", "merah", "biru", "jingga", "teal"];

/**
 * Rute halaman dari pathname.
 *   /buku                -> { halaman: "katalog" }
 *   /buku/<slug>         -> { halaman: "detail", slug }
 *   /buku/<slug>/baca    -> { halaman: "detail", slug, baca: true }
 */
export function bacaRute(pathname) {
  const bagian = String(pathname || "")
    .replace(/\/+$/, "")
    .split("/")
    .filter(Boolean);
  if (bagian[0] !== "buku") return null;
  if (bagian.length === 1) return { halaman: "katalog" };
  const slug = decodeURIComponent(bagian[1]).toLowerCase();
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) return { halaman: "katalog" };
  return { halaman: "detail", slug, baca: bagian[2] === "baca" };
}

export function urlRute(rute) {
  if (!rute || rute.halaman === "katalog") return "/buku";
  return `/buku/${rute.slug}${rute.baca ? "/baca" : ""}`;
}

/** null = belum ditetapkan, 0 = gratis. */
export function formatHarga(harga) {
  if (harga === null || harga === undefined || harga === "") return "Harga menyusul";
  const n = Number(harga);
  if (!Number.isFinite(n) || n < 0) return "Harga menyusul";
  if (n === 0) return "Gratis";
  return "Rp" + new Intl.NumberFormat("id-ID").format(n);
}

export function formatFormat(buku) {
  const hlm = Number(buku?.halaman) > 0 ? ` · ${buku.halaman} hlm.` : "";
  return `${buku?.format || "Ebook PDF"}${hlm}`;
}

/** Teks ISBN: nomornya kalau sudah ada, kalau belum status pengajuannya. */
export function teksIsbn(buku) {
  if (buku?.isbn) return { teks: buku.isbn, ada: true };
  return { teks: buku?.status_isbn || "Belum ada ISBN", ada: false };
}

export function labelBagian(buku, seri) {
  const nama = seri?.nama || "";
  if (nama && buku?.bagian) return `${nama} · Bagian ${buku.bagian}`;
  return nama || (buku?.bagian ? `Bagian ${buku.bagian}` : "");
}

export function warnaSeri(seri) {
  return WARNA_SERI.includes(seri?.warna) ? seri.warna : "ungu";
}

/** Huruf kecil tanpa diakritik, untuk pencarian. */
function normal(teks) {
  return String(teks || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/**
 * Saring katalog menurut seri dan kata kunci. Kata kunci dicocokkan ke judul, sinopsis, nama
 * seri, penulis, dan ISBN; setiap kata harus muncul (urutan bebas).
 */
export function saringBuku(daftar, { seri = null, cari = "" } = {}, petaSeri = {}) {
  const kata = normal(cari).split(/\s+/).filter(Boolean);
  return (daftar || []).filter((b) => {
    if (seri && b.seri_kode !== seri) return false;
    if (!kata.length) return true;
    const isi = normal([b.judul, b.sinopsis, petaSeri[b.seri_kode]?.nama, b.penulis, b.isbn].join(" "));
    return kata.every((k) => isi.includes(k));
  });
}

/** Urutan tampil: urutan admin, lalu seri, lalu bagian, lalu judul. */
export function urutkanBuku(daftar) {
  return [...(daftar || [])].sort(
    (a, b) =>
      (a.urutan ?? 0) - (b.urutan ?? 0) ||
      String(a.seri_kode || "").localeCompare(String(b.seri_kode || "")) ||
      (a.bagian ?? 0) - (b.bagian ?? 0) ||
      String(a.judul).localeCompare(String(b.judul), "id"),
  );
}

/** Judul lain di seri yang sama, tanpa buku itu sendiri. */
export function judulSeriLain(daftar, buku) {
  if (!buku?.seri_kode) return [];
  return urutkanBuku((daftar || []).filter((b) => b.seri_kode === buku.seri_kode && b.slug !== buku.slug));
}

/** Slug dari judul, untuk formulir admin. */
export function slugDariJudul(judul) {
  return normal(judul)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/g, "");
}
