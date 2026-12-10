// Menyusun SQL untuk SQL Editor Supabase: akun Yayasan Assa'adah + dataset rapor asli.
//
//   npm run assaadah:hitung   (menulis assaadah-data-lokal/rapor-assaadah.json)
//   npm run assaadah:sql      (menulis assaadah-data-lokal/rapor-assaadah.sql)
//
// Prasyarat: migration 20261210120000_rapor_yayasan_assaadah.sql sudah jalan.
// Berkas SQL hasilnya gitignored. Kata sandi TIDAK dibuat skrip ini: SQL berisi penanda
// ISI_KATA_SANDI yang wajib diganti sebelum dijalankan, dan SQL menolak jalan bila belum diganti.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { periksaLaporan } from "../../src/pages/assaadah/raporAturan.js";

export const YAYASAN_ID = "YAY-ASSAADAH";
export const USERNAME = "yayasanassaadah";
export const PENANDA_SANDI = "ISI_KATA_SANDI";

// Penanda ditulis sebagai dua potong di SQL agar muncul utuh hanya sekali.
function pecahPenanda() {
  const tengah = Math.floor(PENANDA_SANDI.length / 2);
  return `'${PENANDA_SANDI.slice(0, tengah)}' || '${PENANDA_SANDI.slice(tengah)}'`;
}

/** Literal teks SQL dengan dollar quoting bertanda unik, aman untuk JSON yang memuat kutip tunggal. */
export function literal(teks) {
  let tag = "rapor";
  while (teks.includes(`$${tag}$`)) tag += "_";
  return `$${tag}$${teks}$${tag}$`;
}

export function susunSql(data) {
  const masalah = periksaLaporan(data);
  if (masalah.length) throw new Error(`Dataset tidak lolos periksaLaporan: ${masalah.join("; ")}`);
  if (data.contoh) throw new Error("Dataset masih bertanda contoh; jalankan npm run assaadah:hitung dulu.");
  const email = `${USERNAME}@fammi.internal`;
  const { id, label } = data.periode;
  return `-- Rapor Yayasan Islam Assa'adah: akun + dataset asli periode ${label}.
-- Dibuat npm run assaadah:sql pada ${new Date().toISOString().slice(0, 10)}. JANGAN di-commit.
-- Prasyarat: migration 20261210120000_rapor_yayasan_assaadah.sql sudah jalan.
-- Langkah: isi kata sandi pilihan Anda (minimal 10 karakter) di baris "sandi text :=" di bawah,
-- cukup di baris itu saja (penandanya sengaja hanya ada sekali), lalu jalankan seluruhnya.
-- Aman dijalankan ulang: akun yang sudah ada hanya diperbarui sandinya, dataset periode ditimpa.

do $$
declare
  sandi text := '${PENANDA_SANDI}';
  uid uuid;
begin
  -- Penanda dipecah supaya Replace All di editor tidak ikut mengubah pemeriksaan ini.
  if sandi = (${pecahPenanda()}) or length(sandi) < 10 then
    raise exception 'Kata sandi belum diisi atau kurang dari 10 karakter. Isi di baris "sandi text :=" di awal SQL.';
  end if;
  if not exists (select 1 from public.schools where id = 'SD-ASSAADAH') then
    raise exception 'Sekolah SD-ASSAADAH belum ada. Jalankan migration 20261210120000 dulu.';
  end if;

  select id into uid from auth.users where email = '${email}';
  if uid is null then
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change, email_change_token_new
    ) values (
      '00000000-0000-0000-0000-000000000000', gen_random_uuid(), 'authenticated', 'authenticated',
      '${email}', extensions.crypt(sandi, extensions.gen_salt('bf')), now(),
      '{"provider":"email","providers":["email"]}'::jsonb, '{}'::jsonb, now(), now(), '', '', '', ''
    ) returning id into uid;

    insert into auth.identities (id, user_id, identity_data, provider, provider_id, last_sign_in_at, created_at, updated_at)
    values (gen_random_uuid(), uid, jsonb_build_object('sub', uid::text, 'email', '${email}'),
            'email', uid::text, now(), now(), now());
  else
    update auth.users set encrypted_password = extensions.crypt(sandi, extensions.gen_salt('bf')), updated_at = now()
    where id = uid;
  end if;

  -- school_id hanya jangkar (kolom NOT NULL); cakupan[1] = id yayasan yang menentukan akses.
  insert into public.profiles (id, username, nama, peran, school_id, cakupan)
  values (uid, '${USERNAME}', 'Yayasan Islam Assa''adah', 'Yayasan', 'SD-ASSAADAH', array['${YAYASAN_ID}'])
  on conflict (id) do update
    set username = excluded.username, nama = excluded.nama, peran = excluded.peran,
        school_id = excluded.school_id, cakupan = excluded.cakupan;

  raise notice 'Akun % siap.', '${USERNAME}';
end $$;

insert into public.rapor_yayasan (yayasan_id, periode_id, label, data, sumber, dihitung)
values (
  '${YAYASAN_ID}', '${id}', ${literal(label)},
  ${literal(JSON.stringify(data))}::jsonb,
  ${literal(data.sumber ?? "")}, ${data.dihitung ? `'${data.dihitung}'` : "null"}
)
on conflict (yayasan_id, periode_id) do update
  set label = excluded.label, data = excluded.data, sumber = excluded.sumber,
      dihitung = excluded.dihitung, diperbarui = now();

-- Periksa:
select yayasan_id, periode_id, label, dihitung, data->>'contoh' as contoh from public.rapor_yayasan where yayasan_id = '${YAYASAN_ID}';
`;
}

const jalanLangsung = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (jalanLangsung) {
  const folder = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../assaadah-data-lokal");
  const data = JSON.parse(fs.readFileSync(path.join(folder, "rapor-assaadah.json"), "utf8"));
  const keluar = path.join(folder, "rapor-assaadah.sql");
  fs.writeFileSync(keluar, susunSql(data));
  console.log(`Tertulis: ${keluar}`);
  console.log(`Ganti ${PENANDA_SANDI} di baris "sandi text :=" (cukup satu tempat itu), lalu tempel ke SQL Editor Supabase.`);
}
