-- Fammi Penerbit: enam judul bawaan langsung punya PDF dan sampul (2026-12-10).
--
-- Berkasnya disajikan sebagai berkas statis situs, bukan dari bucket `buku`:
--   web/public/buku-bawaan/pdf/<slug>.pdf     (PDF asli dari tim konten, Ebook Premium 1.1 sampai 3.2)
--   web/public/buku-bawaan/sampul/<slug>.webp (halaman 1 PDF, dirender 640 px)
-- Path yang diawali "/" dibaca React apa adanya (urlBerkas di bukuData.js); path tanpa "/"
-- tetap berarti objek di bucket `buku`. Admin masih bisa mengganti PDF atau sampul lewat
-- Admin CMS > Katalog Buku; unggahan baru masuk bucket dan menimpa path di baris ini.
--
-- Hanya mengisi baris yang PDF-nya masih kosong, supaya unggahan admin tidak tertimpa bila
-- migration ini dijalankan sesudah ada PDF di bucket. Jumlah halaman mengikuti PDF (termasuk sampul).

update public.buku as b
set pdf_path   = '/buku-bawaan/pdf/' || b.slug || '.pdf',
    cover_path = coalesce(b.cover_path, '/buku-bawaan/sampul/' || b.slug || '.webp'),
    halaman    = v.halaman
from (values
  ('memahami-apa-itu-komunikasi', 12),
  ('menyampaikan-isi-kepala', 14),
  ('jangan-berasumsi-pahami-bullying', 10),
  ('jangan-telat-sadari-ciri-anak-alami-bullying', 7),
  ('pubertas-adalah-fase', 10),
  ('jadi-pendidik-pendamping-evaluator-anak-puber', 11)
) as v(slug, halaman)
where b.slug = v.slug
  and b.pdf_path is null;
