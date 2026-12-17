-- NIR: link Google Sheet master tindak lanjut (permintaan pemilik produk 2026-12-17).
--
-- Tim konten memelihara master tindak lanjut di satu spreadsheet Google (satu sheet per sekolah).
-- Layar Admin CMS > Rapor Karakter (NIR) > Tindak Lanjut punya tombol "Tarik dari Google Sheet":
-- Edge Function nir-sheet-tindak-lanjut mengunduh spreadsheet itu sebagai xlsx, lalu browser
-- admin membacanya dengan jalur unggah Excel yang sama. Tabel ini hanya menyimpan link-nya per
-- (template, cakupan), supaya admin tidak menempel link setiap kali menarik.
--
-- Isinya id spreadsheet, bukan data siswa. Hanya Admin Fammi yang membaca dan menulis.
--
-- Prasyarat: tiga migration nir 20261216*. Aman dijalankan ulang.
-- Pembatalan: `drop table if exists public.nir_sumber_sheet;`

create table if not exists public.nir_sumber_sheet (
  template_kode    text not null check (template_kode ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and length(template_kode) <= 60),
  -- 'umum' (master untuk semua sekolah pemakai template) atau school_id (master khusus sekolah).
  cakupan          text not null check (cakupan ~ '^[A-Za-z0-9_-]{1,64}$'),
  sheet_id         text not null check (sheet_id ~ '^[A-Za-z0-9_-]{25,100}$'),
  ditarik_pada     timestamptz,
  diperbarui_pada  timestamptz not null default now(),
  primary key (template_kode, cakupan)
);

comment on table public.nir_sumber_sheet is
  'NIR: id Google Sheet master tindak lanjut per template dan cakupan, untuk tombol Tarik dari Google Sheet. Admin Fammi saja.';

alter table public.nir_sumber_sheet enable row level security;
revoke all on public.nir_sumber_sheet from anon, authenticated;
grant select, insert, update, delete on public.nir_sumber_sheet to authenticated;

drop trigger if exists nir_sentuh on public.nir_sumber_sheet;
create trigger nir_sentuh before update on public.nir_sumber_sheet
for each row execute function public.nir_sentuh();

drop policy if exists nir_sumber_sheet_admin on public.nir_sumber_sheet;
create policy nir_sumber_sheet_admin on public.nir_sumber_sheet
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

-- Pemeriksaan: kueri ini harus mengembalikan rls_aktif = true dan satu policy.
-- select relrowsecurity as rls_aktif,
--        (select count(*) from pg_policy where polrelid = 'public.nir_sumber_sheet'::regclass) as jumlah_policy
-- from pg_class where oid = 'public.nir_sumber_sheet'::regclass;
