-- Fammi Penerbit: katalog buku publik di fammi.id/buku (2026-12-10).
--
-- Halaman /buku dibuka TANPA login, jadi anon boleh membaca, tapi hanya baris yang sudah
-- `terbit = true`. Admin Fammi menulis langsung dari Admin CMS > Katalog Buku lewat RLS, bukan
-- lewat Edge Function admin-actions: berkas PDF bisa puluhan MB dan tidak layak dikirim sebagai
-- base64 ke Edge Function, jadi unggahan memakai Supabase Storage langsung dari browser admin.
--
-- Isi buku tidak menyangkut data sekolah atau siswa. Bucket `buku` publik (seperti
-- `school-logos`): PDF yang sudah ditautkan bisa diunduh siapa pun yang memegang URL-nya. Kalau
-- nanti ada judul berbayar yang isinya tidak boleh terbuka, judul itu butuh bucket privat +
-- signed URL dari Edge Function; jangan menaruh PDF berbayar di bucket ini.

-- Helper izin. is_admin_fammi() produksi ikut search_path pemanggil (lihat migration
-- 20261111120000), dan layanan Storage memanggil policy dengan search_path miliknya sendiri,
-- jadi semua policy di berkas ini lewat pembungkus ber-search_path tetap.
create or replace function public.buku_boleh_kelola()
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select coalesce(public.is_admin_fammi(), false);
$$;

revoke all on function public.buku_boleh_kelola() from public;
grant execute on function public.buku_boleh_kelola() to anon, authenticated;

-- ---------- Seri (lini terbitan) ----------
create table if not exists public.buku_seri (
  kode        text primary key,
  nama        text not null,
  deskripsi   text,
  -- Warna sampul dan kartu, salah satu warna modul deck Fammi.
  warna       text not null default 'ungu'
              check (warna in ('ungu', 'merah', 'biru', 'jingga', 'teal')),
  urutan      int not null default 0,
  created_at  timestamptz not null default now()
);

-- ---------- Buku ----------
create table if not exists public.buku (
  id           uuid primary key default gen_random_uuid(),
  -- Tautan tetap halaman katalog: fammi.id/buku/<slug>. Jangan diubah setelah terbit,
  -- tautan ini yang dicantumkan saat pengajuan ISBN.
  slug         text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  judul        text not null,
  seri_kode    text references public.buku_seri(kode) on update cascade on delete set null,
  bagian       int,
  sinopsis     text,
  penulis      text not null default 'Tim Fammi',
  format       text not null default 'Ebook PDF',
  halaman      int check (halaman is null or halaman > 0),
  -- null = harga belum ditetapkan, 0 = gratis.
  harga        int check (harga is null or harga >= 0),
  isbn         text,
  -- Tampil kalau isbn masih kosong, mis. "Dalam proses pengajuan ISBN".
  status_isbn  text,
  tahun_terbit int,
  cover_path   text,   -- path di bucket `buku`, mis. sampul/<slug>.webp
  pdf_path     text,   -- path di bucket `buku`, mis. pdf/<slug>.pdf
  boleh_unduh  boolean not null default true,
  terbit       boolean not null default false,
  urutan       int not null default 0,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index if not exists buku_terbit_urutan_idx on public.buku (terbit, urutan);

create or replace function public.buku_sentuh_updated_at()
returns trigger
language plpgsql
set search_path = public, pg_temp
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists buku_sentuh on public.buku;
create trigger buku_sentuh before update on public.buku
for each row execute function public.buku_sentuh_updated_at();

-- ---------- RLS ----------
alter table public.buku_seri enable row level security;
alter table public.buku enable row level security;

grant select on public.buku_seri, public.buku to anon, authenticated;
grant insert, update, delete on public.buku_seri, public.buku to authenticated;

drop policy if exists buku_seri_baca on public.buku_seri;
create policy buku_seri_baca on public.buku_seri
for select to anon, authenticated using (true);

drop policy if exists buku_seri_kelola on public.buku_seri;
create policy buku_seri_kelola on public.buku_seri
for all to authenticated
using ((select public.buku_boleh_kelola()))
with check ((select public.buku_boleh_kelola()));

-- Pengunjung hanya melihat judul yang sudah terbit; admin melihat semuanya (termasuk draf).
drop policy if exists buku_baca on public.buku;
create policy buku_baca on public.buku
for select to anon, authenticated
using (terbit or (select public.buku_boleh_kelola()));

drop policy if exists buku_kelola on public.buku;
create policy buku_kelola on public.buku
for all to authenticated
using ((select public.buku_boleh_kelola()))
with check ((select public.buku_boleh_kelola()));

-- ---------- Storage ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('buku', 'buku', true, 104857600, array['application/pdf', 'image/png', 'image/jpeg', 'image/webp'])
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

-- Bucket publik disajikan tanpa policy SELECT; policy di bawah hanya untuk tulis.
drop policy if exists buku_storage_tulis on storage.objects;
create policy buku_storage_tulis on storage.objects
for insert to authenticated
with check (bucket_id = 'buku' and (select public.buku_boleh_kelola()));

drop policy if exists buku_storage_ubah on storage.objects;
create policy buku_storage_ubah on storage.objects
for update to authenticated
using (bucket_id = 'buku' and (select public.buku_boleh_kelola()))
with check (bucket_id = 'buku' and (select public.buku_boleh_kelola()));

drop policy if exists buku_storage_hapus on storage.objects;
create policy buku_storage_hapus on storage.objects
for delete to authenticated
using (bucket_id = 'buku' and (select public.buku_boleh_kelola()));

-- Upsert (x-upsert) di Storage memeriksa SELECT juga, jadi admin perlu bisa membaca objeknya.
drop policy if exists buku_storage_baca_admin on storage.objects;
create policy buku_storage_baca_admin on storage.objects
for select to authenticated
using (bucket_id = 'buku' and (select public.buku_boleh_kelola()));

-- ---------- Isi awal dari wireframe "Fammi Penerbit – Landing Page ISBN" ----------
-- Langsung terbit supaya katalog tidak kosong; selama PDF belum diunggah, kartunya bertuliskan
-- "PDF segera tersedia". Admin mengunggah PDF + sampul lewat Admin CMS > Katalog Buku.
insert into public.buku_seri (kode, nama, deskripsi, warna, urutan) values
  ('komunikasi', 'Seri Komunikasi', 'Melatih anak memahami pentingnya komunikasi dan menyampaikan pikiran serta pendapat dengan bijak.', 'biru', 1),
  ('bullying', 'Seri Bullying', 'Bagian dari seri Masalah Kesehatan dan Keselamatan Anak: memahami, mengenali, dan mencegah perundungan.', 'merah', 2),
  ('pubertas', 'Seri Pubertas', 'Membekali orang tua memahami fase pubertas dan mendampingi perubahan fisik serta psikologis anak.', 'teal', 3)
on conflict (kode) do nothing;

insert into public.buku (slug, judul, seri_kode, bagian, sinopsis, halaman, status_isbn, tahun_terbit, urutan, terbit) values
  ('memahami-apa-itu-komunikasi', 'Memahami Apa Itu Komunikasi', 'komunikasi', 1,
   'Mengenalkan arti kemampuan komunikasi dan mengapa keterampilan ini penting bagi tumbuh kembang serta keterampilan sosial anak, lengkap dengan panduan praktik dan PR untuk anak.',
   11, 'Dalam proses pengajuan ISBN', 2026, 1, true),
  ('menyampaikan-isi-kepala', 'Menyampaikan Isi Kepala', 'komunikasi', 2,
   'Panduan melatih anak menyampaikan pikiran dan pendapat secara bijak: berbahasa positif, berani berpendapat, serta memperhatikan intonasi, ekspresi, dan bahasa tubuh.',
   13, 'Dalam proses pengajuan ISBN', 2026, 2, true),
  ('jangan-berasumsi-pahami-bullying', 'Jangan Berasumsi: Ini Pentingnya Pahami Bullying', 'bullying', 1,
   'Membahas pengertian bullying, empat jenisnya (fisik, verbal, relasional, dan siber), faktor penyebab, serta dampaknya bagi anak, disertai praktik diskusi dan latihan empati.',
   9, 'Dalam proses pengajuan ISBN', 2026, 3, true),
  ('jangan-telat-sadari-ciri-anak-alami-bullying', 'Jangan Telat Sadari Ciri Anak Alami Bullying', 'bullying', 2,
   'Membantu orang tua mengenali tanda-tanda anak yang mengalami perundungan sejak dini, dari perubahan perilaku, emosi, hingga tanda fisik, beserta langkah pengecekannya.',
   6, 'Dalam proses pengajuan ISBN', 2026, 4, true),
  ('pubertas-adalah-fase', 'Pubertas adalah Fase', 'pubertas', 1,
   'Meluruskan salah kaprah seputar pubertas dan menjelaskan perubahan fisik serta psikologis pada anak perempuan dan laki-laki, termasuk pubertas dini dan terlambat.',
   9, 'Dalam proses pengajuan ISBN', 2026, 5, true),
  ('jadi-pendidik-pendamping-evaluator-anak-puber', 'Jadi Pendidik, Pendamping, Evaluator Anak Puber', 'pubertas', 2,
   'Peran orang tua mendampingi anak melewati pubertas: menjaga kebersihan diri, pola makan dan aktivitas fisik, citra tubuh, hingga menghadapi perubahan suasana hati.',
   10, 'Dalam proses pengajuan ISBN', 2026, 6, true)
on conflict (slug) do nothing;
