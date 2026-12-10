import { supabase } from '../../../../lib/supabase';
import { BUCKET_BUKU } from '../../../buku/bukuAlat';

// Alat bersama layar Admin CMS > Katalog Buku.

export const MAKS_PDF = 100 * 1024 * 1024;
export const MAKS_SAMPUL = 5 * 1024 * 1024;
export const TIPE_SAMPUL = { 'image/png': 'png', 'image/jpeg': 'jpg', 'image/webp': 'webp' };
export const LABEL_WARNA = { ungu: 'Ungu', merah: 'Merah', biru: 'Biru', jingga: 'Jingga', teal: 'Teal' };
export const LABEL_ANGKA = { bagian: 'Nomor bagian', halaman: 'Jumlah halaman', harga: 'Harga', tahun_terbit: 'Tahun terbit', urutan: 'Urutan tampil' };
export const KOLOM = 'id, slug, judul, seri_kode, bagian, sinopsis, penulis, format, halaman, harga, isbn, status_isbn, tahun_terbit, cover_path, pdf_path, boleh_unduh, terbit, urutan, updated_at';

export const KOSONG = {
  id: null, slug: '', judul: '', seri_kode: '', bagian: '', sinopsis: '', penulis: 'Tim Fammi', format: 'Ebook PDF',
  halaman: '', harga: '', isbn: '', status_isbn: 'Dalam proses pengajuan ISBN', tahun_terbit: String(new Date().getFullYear()),
  cover_path: null, pdf_path: null, boleh_unduh: true, terbit: false, urutan: '0',
};

export function pesanGalat(error, cadangan) {
  const teks = error?.message || '';
  if (/relation .*buku.* does not exist|schema cache|Bucket not found/i.test(teks)) {
    return 'Tabel dan penyimpanan buku belum dibuat. Jalankan migration 20261210100000_penerbit_buku.sql di SQL Editor Supabase, lalu muat ulang.';
  }
  if (/duplicate key.*slug/i.test(teks)) return 'Slug ini sudah dipakai judul lain. Pakai slug yang berbeda.';
  if (/duplicate key.*buku_seri_pkey/i.test(teks)) return 'Kode seri ini sudah dipakai. Pakai kode lain, atau pilih seri itu di daftar untuk mengubahnya.';
  if (/row-level security|permission denied|Unauthorized/i.test(teks)) return 'Akun ini tidak punya akses untuk mengubah katalog. Masuk dengan akun Admin Fammi.';
  if (/maximum allowed size|payload too large|entity too large|413/i.test(teks)) {
    return 'Berkas melebihi batas unggah proyek Supabase. Perkecil PDF-nya, atau naikkan batas di Supabase > Storage > Settings > Upload file size limit.';
  }
  if (/violates foreign key|buku_seri_kode_fkey/i.test(teks)) return 'Seri yang dipilih sudah tidak ada. Muat ulang halaman, lalu pilih seri lagi.';
  return teks || cadangan;
}

// Judul bawaan disajikan dari folder situs (web/public/buku-bawaan/), path-nya diawali "/".
// Berkas itu bukan milik bucket, jadi tidak pernah dihapus lewat Storage.
export const diStorage = (path) => Boolean(path) && !path.startsWith('/');

export function urlPublik(path, versi) {
  if (!path) return null;
  const url = path.startsWith('/') ? path : supabase.storage.from(BUCKET_BUKU).getPublicUrl(path).data.publicUrl;
  return versi ? `${url}?v=${encodeURIComponent(versi)}` : url;
}

/** Path unik per unggahan; penanda waktu membuat URL baru sehingga cache lama tidak pernah tertukar. */
export function pathBaru(folder, slug, ext) {
  return `${folder}/${slug}-${Date.now().toString(36)}.${ext}`;
}

/** Tautan halaman publik; judul Draf dibuka dalam mode pratinjau (hanya terlihat oleh Admin Fammi). */
export function tautanPublik(b) {
  return b.terbit ? `/buku/${b.slug}` : `/buku/${b.slug}?pratinjau=1`;
}

export function ukuranMb(byte) {
  if (byte < 1024 * 1024) return `${Math.max(1, Math.round(byte / 1024))} KB`;
  return `${(byte / 1024 / 1024).toFixed(1)} MB`;
}

/** Nama berkas dari path Storage atau path situs, untuk ditampilkan. */
export const namaBerkas = (path) => (path ? path.split('/').pop() : '');

/** Harga kosong = menyusul, 0 = gratis, selebihnya berbayar (sama dengan formatHarga di katalog). */
export function modeHargaDari(harga) {
  const t = String(harga ?? '').trim();
  if (t === '') return 'menyusul';
  return Number(t) === 0 ? 'gratis' : 'berbayar';
}

export function keFormulir(b) {
  const teks = (v) => (v === null || v === undefined ? '' : String(v));
  return {
    ...KOSONG, ...b,
    seri_kode: b.seri_kode || '', bagian: teks(b.bagian), halaman: teks(b.halaman), harga: teks(b.harga),
    isbn: teks(b.isbn), status_isbn: teks(b.status_isbn), tahun_terbit: teks(b.tahun_terbit), urutan: teks(b.urutan),
    sinopsis: teks(b.sinopsis),
  };
}
