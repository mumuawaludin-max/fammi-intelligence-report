import { supabase } from '../../../lib/supabase';
import '../admin.css';
import { CmsProvider } from '../store/CmsStore';
import { ToastHost } from '../components/ToastHost';
import { KatalogBuku } from './KatalogBuku';
import { BUKU_CONTOH, SERI_CONTOH } from '../../buku/bukuContoh.js';

/**
 * Pratinjau layar Admin CMS > Katalog Buku, HANYA di dev server (?preview=katalog-buku).
 *
 * Klien Supabase diganti tiruan di memori supaya semua alur (tambah, ubah, unggah PDF dan sampul,
 * terbitkan, hapus, kelola seri) bisa diuji tanpa akun Admin Fammi dan sebelum migration
 * 20261210100000 dijalankan. Tiruan meniru aturan tabel yang dipakai layar ini: slug unik, kode
 * seri unik, hapus seri mengosongkan seri_kode, updated_at disentuh tiap ubah, dan Storage menolak
 * menimpa path yang sudah ada tanpa upsert. Isi tiruan bisa diperiksa di window.__katalogTiruan;
 * window.__katalogTiruan.gagalSimpan = true membuat simpan berikutnya gagal (uji pembersihan).
 * Tidak ada data yang dikirim ke Supabase sungguhan.
 */

const db = {
  buku_seri: SERI_CONTOH.map((s) => ({ ...s })),
  buku: BUKU_CONTOH.map((b, i) => ({ ...b, id: `b${i + 1}`, terbit: true, updated_at: '2026-12-10T00:00:00Z' })),
};
const berkas = new Map(); // path -> object URL
const tiruan = { db, berkas, gagalSimpan: false, log: [] };
window.__katalogTiruan = tiruan;

const galat = (message) => ({ data: null, error: { message } });

function kueri(tabel) {
  const q = { aksi: 'select', saring: [], urut: [], batas: null, nilai: null };
  const api = {
    select: () => api,
    order: (k) => { q.urut.push(k); return api; },
    eq: (k, v) => { q.saring.push((r) => r[k] === v); return api; },
    neq: (k, v) => { q.saring.push((r) => r[k] !== v); return api; },
    in: (k, vs) => { q.saring.push((r) => vs.includes(r[k])); return api; },
    limit: (n) => { q.batas = n; return api; },
    range: () => api, is: () => api, gte: () => api, lte: () => api, not: () => api, ilike: () => api,
    single: () => api, maybeSingle: () => api,
    insert: (v) => { q.aksi = 'insert'; q.nilai = v; return api; },
    update: (v) => { q.aksi = 'update'; q.nilai = v; return api; },
    delete: () => { q.aksi = 'delete'; return api; },
    then: (ok, gagal) => Promise.resolve().then(() => jalankan(tabel, q)).then(ok, gagal),
  };
  return api;
}

function jalankan(tabel, q) {
  const baris = db[tabel];
  if (!baris) return { data: [], error: null }; // tabel admin lain: kosong
  const cocok = (r) => q.saring.every((f) => f(r));
  tiruan.log.push(`${q.aksi} ${tabel}`);

  if (q.aksi === 'select') {
    let hasil = baris.filter(cocok);
    for (const k of [...q.urut].reverse()) hasil = [...hasil].sort((a, b) => String(a[k] ?? '').localeCompare(String(b[k] ?? ''), 'id', { numeric: true }));
    if (q.batas !== null) hasil = hasil.slice(0, q.batas);
    return { data: hasil.map((r) => ({ ...r })), error: null };
  }
  if ((q.aksi === 'insert' || q.aksi === 'update') && tabel === 'buku' && tiruan.gagalSimpan) {
    tiruan.gagalSimpan = false;
    return galat('Koneksi terputus (gagal buatan pratinjau).');
  }
  if (q.aksi === 'insert') {
    const v = { ...q.nilai };
    if (tabel === 'buku') {
      if (baris.some((r) => r.slug === v.slug)) return galat('duplicate key value violates unique constraint "buku_slug_key"');
      v.id = `b${Date.now()}`;
      v.updated_at = new Date().toISOString();
    } else if (baris.some((r) => r.kode === v.kode)) {
      return galat('duplicate key value violates unique constraint "buku_seri_pkey"');
    }
    baris.push(v);
    return { data: null, error: null };
  }
  if (q.aksi === 'update') {
    for (const r of baris.filter(cocok)) {
      const kodeLama = r.kode;
      if (tabel === 'buku' && q.nilai.slug && baris.some((x) => x !== r && x.slug === q.nilai.slug)) {
        return galat('duplicate key value violates unique constraint "buku_slug_key"');
      }
      Object.assign(r, q.nilai);
      if (tabel === 'buku') r.updated_at = new Date().toISOString();
      // on update cascade
      if (tabel === 'buku_seri' && q.nilai.kode && q.nilai.kode !== kodeLama) {
        db.buku.filter((b) => b.seri_kode === kodeLama).forEach((b) => { b.seri_kode = q.nilai.kode; });
      }
    }
    return { data: null, error: null };
  }
  if (q.aksi === 'delete') {
    const dibuang = baris.filter(cocok);
    db[tabel] = baris.filter((r) => !cocok(r));
    // on delete set null
    if (tabel === 'buku_seri') dibuang.forEach((s) => db.buku.filter((b) => b.seri_kode === s.kode).forEach((b) => { b.seri_kode = null; }));
    return { data: null, error: null };
  }
  return { data: null, error: null };
}

const storageTiruan = {
  from: () => ({
    async upload(path, file, { upsert = false } = {}) {
      tiruan.log.push(`upload ${path}`);
      if (berkas.has(path) && !upsert) return galat('The resource already exists');
      // Akhiran # supaya penanda versi ?v= dari layar jatuh ke fragmen dan URL blob tetap sah.
      berkas.set(path, `${URL.createObjectURL(file)}#`);
      return { data: { path }, error: null };
    },
    async remove(paths) {
      tiruan.log.push(`remove ${paths.join(', ')}`);
      paths.forEach((p) => berkas.delete(p));
      return { data: paths.map((name) => ({ name })), error: null };
    },
    getPublicUrl(path) {
      return { data: { publicUrl: berkas.get(path) || `https://tiruan.invalid/storage/v1/object/public/buku/${path}` } };
    },
  }),
};

supabase.from = kueri;
supabase.storage = storageTiruan;
Object.defineProperty(supabase, 'functions', {
  configurable: true,
  value: { invoke: async () => galat('Edge Function tidak tersedia di pratinjau.') },
});

export default function KatalogBukuPreview() {
  return (
    <CmsProvider session={{ peran: 'AdminFammi', username: 'pratinjau' }}>
      <div className="admin-cms-root" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
        <div style={{ padding: '10px 24px', fontSize: 12.5, background: 'var(--purple-050)', color: 'var(--ink-2)' }}>
          Pratinjau dev: Supabase diganti tiruan di memori, tidak ada data yang tersimpan sungguhan.
        </div>
        <KatalogBuku />
        <ToastHost />
      </div>
    </CmsProvider>
  );
}
