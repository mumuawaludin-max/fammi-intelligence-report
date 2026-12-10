import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";
import { BUCKET_BUKU, urutkanBuku } from "./bukuAlat";
import { bacaSalinanKatalog, pdfTersimpan, simpanSalinanKatalog } from "./bukuOffline";

// Jalur baca katalog publik. Anon membaca tabel buku dan buku_seri langsung; RLS (migration
// 20261210100000) hanya meloloskan baris terbit = true. Berkas PDF dan sampul ada di bucket
// publik `buku`, jadi URL-nya cukup getPublicUrl tanpa token. Pengecualian: enam judul bawaan
// disajikan sebagai berkas statis situs (web/public/buku-bawaan/), path-nya diawali "/".

const KOLOM_BUKU =
  "id, slug, judul, seri_kode, bagian, sinopsis, penulis, format, halaman, harga, isbn, status_isbn, tahun_terbit, cover_path, pdf_path, boleh_unduh, urutan, updated_at";

/** Data contoh hanya di dev server lewat ?contoh=1, untuk memeriksa tampilan sebelum migration jalan. */
function pakaiContoh() {
  return import.meta.env.DEV && new URLSearchParams(window.location.search).get("contoh") === "1";
}

/**
 * Pratinjau judul Draf lewat ?pratinjau=1 (tautan dari Admin CMS > Katalog Buku). Saringan terbit
 * dilepas di sini, tapi RLS tetap hanya memberi baris Draf kepada Admin Fammi yang sedang masuk;
 * pengunjung lain dengan parameter yang sama tetap hanya melihat judul Terbit.
 */
function pakaiPratinjau() {
  return new URLSearchParams(window.location.search).get("pratinjau") === "1";
}

export function urlBerkas(path, versi) {
  if (!path) return null;
  const url = path.startsWith("/") ? path : supabase.storage.from(BUCKET_BUKU).getPublicUrl(path).data.publicUrl;
  // updated_at sebagai penanda versi supaya sampul/PDF yang diganti tidak tertahan cache CDN.
  return versi ? `${url}?v=${encodeURIComponent(versi)}` : url;
}

/**
 * Sumber PDF untuk penampil: salinan di perangkat bila buku sudah disimpan offline ({ data }),
 * selain itu { url } dari Storage atau dari berkas bawaan situs.
 */
export async function sumberPdf(buku) {
  if (!buku?.pdf_path) return null;
  const data = await pdfTersimpan(buku.slug).catch(() => null);
  if (data) return { data };
  return { url: urlBerkas(buku.pdf_path, buku.updated_at) };
}

/** URL yang dipakai saat menyimpan buku offline. */
export function berkasOffline(buku) {
  return {
    urlPdf: urlBerkas(buku.pdf_path, buku.updated_at),
    urlSampul: urlBerkas(buku.cover_path, buku.updated_at),
  };
}

export function useKatalog() {
  const [keadaan, setKeadaan] = useState({ status: "memuat", buku: [], seri: [], petaSeri: {} });

  useEffect(() => {
    let batal = false;
    async function muat() {
      if (import.meta.env.DEV && pakaiContoh()) {
        const { BUKU_CONTOH, SERI_CONTOH } = await import("./bukuContoh.js");
        if (!batal) setKeadaan(rakit(BUKU_CONTOH, SERI_CONTOH));
        return;
      }
      let b; let s;
      const pratinjau = pakaiPratinjau();
      try {
        const kueri = supabase.from("buku").select(`${KOLOM_BUKU}, terbit`);
        [b, s] = await Promise.all([
          pratinjau ? kueri : kueri.eq("terbit", true),
          supabase.from("buku_seri").select("kode, nama, deskripsi, warna, urutan").order("urutan"),
        ]);
      } catch (e) {
        b = { error: e };
      }
      if (batal) return;
      if (b.error || s?.error) {
        // Tanpa internet: pakai salinan katalog terakhir supaya buku tersimpan tetap bisa dibuka.
        const salinan = bacaSalinanKatalog();
        if (salinan) { setKeadaan({ ...rakit(salinan.buku, salinan.seri), dariSalinan: true }); return; }
        setKeadaan({ status: "galat", buku: [], seri: [], petaSeri: {}, pesan: (b.error || s.error).message });
        return;
      }
      if (pratinjau) {
        // Salinan offline tidak boleh memuat Draf.
        const ada = (b.data || []).some((x) => !x.terbit);
        setKeadaan({ ...rakit(b.data || [], s.data || []), pratinjau: ada });
        return;
      }
      simpanSalinanKatalog(b.data || [], s.data || []);
      setKeadaan(rakit(b.data || [], s.data || []));
    }
    muat();
    return () => { batal = true; };
  }, []);

  return keadaan;
}

function rakit(buku, seri) {
  const petaSeri = Object.fromEntries(seri.map((x) => [x.kode, x]));
  return { status: "siap", buku: urutkanBuku(buku), seri, petaSeri };
}
