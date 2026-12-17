-- NIR: akun kepala sekolah, serta nama dan tanda tangan yang diatur pemiliknya sendiri
-- (permintaan pemilik produk 2026-12-17).
--
-- 1. Akun kepala sekolah. Satu akun per sekolah, dibuat Admin Fammi di CMS tab Sekolah lewat
--    Edge Function create-user (username <kode_akun>.kepsek, PIN acak 6 angka yang tampil sekali),
--    lalu diikat lewat nir_ikat_kepsek. Akunnya SENGAJA berperan 'WaliKelas' dengan cakupan
--    {nir:kepsek}, bukan 'KepalaSekolah': peran KepalaSekolah membuka baca seluruh sekolah di
--    belasan tabel modul lain (karakter_skor, mi_hasil, tindak_lanjut, dst), sedangkan akun
--    WaliKelas bercakupan nir: hanya mewarisi akses akun wali kelas rapor yang sudah ditinjau RA2
--    (nir_akun_rapor_saja). Label "Kepala Sekolah" datang dari ikatan di tabel nir_kepsek.
--    Dashboard-nya sederhana: nama, tanda tangan, dan daftar periode terbit (nir_kepsek_saya).
--
-- 2. Ganti nama sendiri. Kepala sekolah mengganti namanya di nir_periode (semua periode sekolah
--    yang masih memakai nama lama) dan isian bawaan sekolah. Wali kelas mengganti namanya di
--    nir_kelas kelas-kelas terbitnya (nama wali kelas kedua tidak disentuh), peta akun
--    nir_sekolah.wali_kelas, dan isian bawaan. Kunci akun wali kelas (walas_kunci) tidak berubah;
--    bila nama baru menghasilkan kunci baru, kunci itu ditambahkan sebagai alias ke akun yang sama
--    supaya periode berikutnya tetap memakai akun ini. Rapor web dan PDF membaca nama dari
--    nir_periode.kepala_sekolah dan nir_kelas.wali_kelas_nama, jadi perubahan langsung terlihat.
--    nir_kelas milik periode terbit dikunci trigger nir_jaga_terbit; pengecualian baru hanya untuk
--    kolom wali_kelas_nama dari dalam nir_walas_ubah_nama (GUC nir.ubah_nama, pola nir.sedang_terbit).
--
-- 3. Tanda tangan kepala sekolah disimpan di nir_kepsek.ttd (data URL PNG, batas sama dengan
--    nir_ttd_walas). Wali kelas membacanya hanya lewat nir_ttd_kepsek(periode) untuk PDF yang ia
--    buat; tidak ada grant tabel ke wali kelas. Rapor web orang tua tidak pernah membacanya.
--
-- Prasyarat: migration nir 20261216100000/110000/120000, 20261217100000, 20261217110000.
-- Aman dijalankan ulang.
-- Pembatalan: lihat docs/nir/rollback.sql (drop tabel nir_kepsek dan fungsi nir_kepsek_*,
-- nir_ikat_kepsek, nir_ttd_kepsek, nir_walas_ubah_nama, nir_kunci_walas; nir_saya dan
-- nir_jaga_terbit dipasang ulang dari migration 20261216*).

-- ── 1. Tabel ────────────────────────────────────────────────────────────────────────────────
create table if not exists public.nir_kepsek (
  school_id        text primary key references public.nir_sekolah(school_id) on delete cascade,
  profile_id       uuid unique references public.profiles(id) on delete set null,
  username         text,
  ttd              text check (
                     ttd is null or (
                       length(ttd) between 100 and 200000
                       and left(ttd, 22) = 'data:image/png;base64,'
                       and substr(ttd, 23) ~ '^[A-Za-z0-9+/]+={0,2}$')
                   ),
  diperbarui_pada  timestamptz not null default now()
);

comment on table public.nir_kepsek is
  'NIR: akun kepala sekolah per sekolah (peran WaliKelas, cakupan nir:kepsek) dan tanda tangannya (data URL PNG).';

alter table public.nir_kepsek enable row level security;
revoke all on public.nir_kepsek from anon, authenticated;
-- Tulis hanya lewat fungsi (nir_ikat_kepsek, nir_kepsek_simpan_ttd); Admin Fammi boleh menghapus.
grant select, delete on public.nir_kepsek to authenticated;

drop trigger if exists nir_sentuh on public.nir_kepsek;
create trigger nir_sentuh before update on public.nir_kepsek
for each row execute function public.nir_sentuh();

drop policy if exists nir_kepsek_admin on public.nir_kepsek;
create policy nir_kepsek_admin on public.nir_kepsek
for all to authenticated
using ((select public.nir_boleh_kelola()))
with check ((select public.nir_boleh_kelola()));

drop policy if exists nir_kepsek_pemilik on public.nir_kepsek;
create policy nir_kepsek_pemilik on public.nir_kepsek
for select to authenticated
using (profile_id = (select auth.uid()));

-- ── 2. Helper internal ──────────────────────────────────────────────────────────────────────

-- Sekolah tempat pemanggil menjadi kepala sekolah rapor (modul nir aktif), atau null.
create or replace function public.nir_kepsek_sekolah()
returns text language sql stable security definer set search_path = '' as $$
  select k.school_id
  from public.nir_kepsek k
  join public.profiles pr on pr.id = k.profile_id and pr.school_id = k.school_id and pr.peran = 'WaliKelas'
  where k.profile_id = (select auth.uid())
    and exists (select 1 from public.school_modules sm
                where sm.school_id = k.school_id and sm.modul = 'nir' and sm.aktif)
$$;

-- Nama kepala sekolah yang sedang dipakai: periode terbaru sekolah itu, selain itu isian bawaan.
create or replace function public.nir_kepsek_nama_kini(p_school text)
returns text language sql stable security definer set search_path = '' as $$
  select coalesce(
    (select p.kepala_sekolah from public.nir_periode p where p.school_id = p_school
     order by p.tanggal_acuan desc, p.dibuat_pada desc limit 1),
    (select case when jsonb_typeof(s.kelengkapan_bawaan -> 'periode') = 'object'
                 then nullif(trim(s.kelengkapan_bawaan -> 'periode' ->> 'kepala_sekolah'), '') end
     from public.nir_sekolah s where s.school_id = p_school),
    '')
$$;

-- walas_kunci dari teks wali kelas (padanan walasKunci di web/src/pages/nir/lib/tulis.js):
-- nama pertama, bagian sebelum koma, spasi tunggal, huruf besar, apostrof tipografis jadi lurus.
create or replace function public.nir_kunci_walas(p_teks text)
returns text language sql immutable set search_path = '' as $$
  select upper(translate(
    trim(regexp_replace(split_part(trim(split_part(coalesce(p_teks, ''), ';', 1)), ',', 1), '\s+', ' ', 'g')),
    chr(8217) || chr(8216), ''''''))
$$;

-- Nama orang yang sah untuk diketik sendiri: spasi dirapikan, 1 sampai 80 karakter, tanpa
-- pemisah dua wali kelas (titik koma, baris baru, " & ").
create or replace function public.nir_nama_sah(p_nama text)
returns text language plpgsql immutable set search_path = '' as $$
declare
  v text := trim(regexp_replace(coalesce(p_nama, ''), '\s+', ' ', 'g'));
begin
  if length(v) not between 1 and 80 or v ~ ';' or v ~ '\s&\s' or v ~ '[<>]' then
    raise exception 'nir:nama_tidak_sah';
  end if;
  return v;
end $$;

revoke all on function public.nir_kepsek_sekolah() from public, anon, authenticated;
revoke all on function public.nir_kepsek_nama_kini(text) from public, anon, authenticated;
revoke all on function public.nir_kunci_walas(text) from public, anon, authenticated;
revoke all on function public.nir_nama_sah(text) from public, anon, authenticated;

-- ── 3. Kunci nir_kelas terbit: tambah pengecualian ganti nama ───────────────────────────────
-- Salinan nir_jaga_terbit (migration 20261216100000) dengan satu cabang baru: update nir_kelas
-- yang hanya mengubah wali_kelas_nama, dari dalam nir_walas_ubah_nama (GUC nir.ubah_nama).
create or replace function public.nir_jaga_terbit()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_terbit boolean := false;
begin
  if tg_op in ('UPDATE', 'DELETE') then
    v_terbit := exists (select 1 from public.nir_periode p where p.id = old.periode_id and p.status = 'terbit');
  end if;
  if tg_op in ('INSERT', 'UPDATE') and not v_terbit then
    v_terbit := exists (select 1 from public.nir_periode p where p.id = new.periode_id and p.status = 'terbit');
  end if;

  if not v_terbit then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'UPDATE' then
    if tg_table_name = 'nir_siswa_periode' then
      if (to_jsonb(new) - array['pdf_ditahan', 'alasan_tahan', 'diperbarui_pada'])
         = (to_jsonb(old) - array['pdf_ditahan', 'alasan_tahan', 'diperbarui_pada']) then
        return new;
      end if;
    elsif tg_table_name = 'nir_kelas' then
      if (to_jsonb(new) - 'walas_profile_id') = (to_jsonb(old) - 'walas_profile_id')
         and ((to_jsonb(new) ->> 'walas_profile_id') is null
              or current_setting('nir.sedang_terbit', true) = '1') then
        return new;
      end if;
      if (to_jsonb(new) - array['wali_kelas_nama', 'diperbarui_pada'])
         = (to_jsonb(old) - array['wali_kelas_nama', 'diperbarui_pada'])
         and current_setting('nir.ubah_nama', true) = '1' then
        return new;
      end if;
    end if;
  end if;

  raise exception 'nir:periode_terbit_terkunci';
end $$;

-- ── 4. nir_saya: tambah penanda kepala sekolah ──────────────────────────────────────────────
create or replace function public.nir_saya()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('walas', exists (select 1 from public.nir_kelas_saya()),
                            'jumlah_kelas', (select count(*) from public.nir_kelas_saya()),
                            'kepsek', public.nir_kepsek_sekolah() is not null)
$$;

revoke all on function public.nir_saya() from public, anon;
grant execute on function public.nir_saya() to authenticated;

-- ── 5. Admin Fammi: ikat akun kepala sekolah ────────────────────────────────────────────────
create or replace function public.nir_ikat_kepsek(p_school text, p_profile uuid, p_username text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if not exists (select 1 from public.nir_sekolah where school_id = p_school) then
    raise exception 'nir:sekolah_tidak_ada';
  end if;
  if not exists (select 1 from public.profiles pr
                 where pr.id = p_profile and pr.peran = 'WaliKelas' and pr.school_id = p_school
                   and pr.username = p_username and pr.cakupan = array['nir:kepsek']::text[]) then
    raise exception 'nir:akun_tidak_sah' using detail = coalesce(p_username, '(kosong)');
  end if;
  -- Akun kepala sekolah tidak boleh sekaligus akun wali kelas, dan sebaliknya.
  if exists (select 1 from public.nir_sekolah s, jsonb_each(s.wali_kelas) e
             where e.value ->> 'profile_id' = p_profile::text)
     or exists (select 1 from public.nir_kelas k where k.walas_profile_id = p_profile) then
    raise exception 'nir:akun_tidak_sah' using detail = p_username;
  end if;

  insert into public.nir_kepsek (school_id, profile_id, username)
  values (p_school, p_profile, p_username)
  on conflict (school_id) do update
    set profile_id = excluded.profile_id,
        username   = excluded.username,
        -- Akun lain berarti orang lain: tanda tangan lama tidak ikut dipakai.
        ttd        = case when public.nir_kepsek.profile_id is distinct from excluded.profile_id
                          then null else public.nir_kepsek.ttd end;

  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.nir_ikat_kepsek(text, uuid, text) from public, anon;
grant execute on function public.nir_ikat_kepsek(text, uuid, text) to authenticated;

-- Wali kelas: tanda tangan kepala sekolah untuk PDF periode yang ia pegang. Admin Fammi dan
-- kepala sekolah sekolah itu juga boleh. Selain itu null (bukan galat).
create or replace function public.nir_ttd_kepsek(p_periode uuid)
returns text language sql stable security definer set search_path = '' as $$
  select k.ttd
  from public.nir_periode p
  join public.nir_kepsek k on k.school_id = p.school_id
  where p.id = p_periode
    and (p.id in (select public.nir_periode_saya())
         or public.nir_boleh_kelola()
         or k.school_id = public.nir_kepsek_sekolah())
$$;

revoke all on function public.nir_ttd_kepsek(uuid) from public, anon;
grant execute on function public.nir_ttd_kepsek(uuid) to authenticated;

-- ── 6. Kepala sekolah: dashboard, nama, tanda tangan ────────────────────────────────────────
create or replace function public.nir_kepsek_saya()
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_school text := public.nir_kepsek_sekolah();
begin
  if v_school is null then
    return jsonb_build_object('ok', false);
  end if;
  return (
    select jsonb_build_object(
      'ok', true,
      'school_id', v_school,
      'sekolah', coalesce(
        (select jsonb_build_object('sekolah_nama', p.identitas ->> 'sekolah_nama', 'logo_url', p.identitas ->> 'logo_url')
         from public.nir_periode p where p.school_id = v_school
         order by p.tanggal_acuan desc, p.dibuat_pada desc limit 1),
        jsonb_build_object('sekolah_nama', s.identitas ->> 'nama_tampil', 'logo_url', null)),
      'nama', public.nir_kepsek_nama_kini(v_school),
      'username', k.username,
      'ttd', k.ttd,
      'periode', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'kode', p.kode, 'label', p.label, 'kepala_sekolah', p.kepala_sekolah,
                 'jumlah_kelas', p.jumlah_kelas, 'jumlah_siswa', p.jumlah_siswa, 'terbit_pada', p.terbit_pada)
               order by p.tanggal_acuan desc)
        from public.nir_periode p where p.school_id = v_school and p.status = 'terbit'), '[]'::jsonb))
    from public.nir_kepsek k
    join public.nir_sekolah s on s.school_id = k.school_id
    where k.school_id = v_school
  );
end $$;

create or replace function public.nir_kepsek_ubah_nama(p_nama text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_school text := public.nir_kepsek_sekolah();
  v_nama   text := public.nir_nama_sah(p_nama);
  v_lama   text;
  v_n      int;
begin
  if v_school is null then
    raise exception 'nir:bukan_kepsek';
  end if;
  v_lama := public.nir_kepsek_nama_kini(v_school);

  -- Hanya periode yang masih memakai nama lama: periode dengan kepala sekolah sebelumnya tidak berubah.
  update public.nir_periode set kepala_sekolah = v_nama
  where school_id = v_school and kepala_sekolah = v_lama and v_lama <> '';
  get diagnostics v_n = row_count;

  update public.nir_sekolah
  set kelengkapan_bawaan = jsonb_set(
        kelengkapan_bawaan, '{periode}',
        coalesce(case when jsonb_typeof(kelengkapan_bawaan -> 'periode') = 'object' then kelengkapan_bawaan -> 'periode' end, '{}'::jsonb)
          || jsonb_build_object('kepala_sekolah', v_nama))
  where school_id = v_school;

  update public.profiles set nama = v_nama where id = (select auth.uid());

  return jsonb_build_object('ok', true, 'nama', v_nama, 'periode', v_n);
end $$;

create or replace function public.nir_kepsek_simpan_ttd(p_ttd text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_school text := public.nir_kepsek_sekolah();
begin
  if v_school is null then
    raise exception 'nir:bukan_kepsek';
  end if;
  -- null = hapus. Bentuk gambar diperiksa check constraint kolom ttd.
  update public.nir_kepsek set ttd = p_ttd
  where school_id = v_school and profile_id = (select auth.uid());
  return jsonb_build_object('ok', true);
end $$;

revoke all on function public.nir_kepsek_saya() from public, anon;
revoke all on function public.nir_kepsek_ubah_nama(text) from public, anon;
revoke all on function public.nir_kepsek_simpan_ttd(text) from public, anon;
grant execute on function public.nir_kepsek_saya() to authenticated;
grant execute on function public.nir_kepsek_ubah_nama(text) to authenticated;
grant execute on function public.nir_kepsek_simpan_ttd(text) to authenticated;

-- ── 7. Wali kelas: ganti nama sendiri ───────────────────────────────────────────────────────
create or replace function public.nir_walas_ubah_nama(p_nama text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid       text := (select auth.uid())::text;
  v_nama      text := public.nir_nama_sah(p_nama);
  v_school    text;
  v_peta      jsonb;
  v_entri     jsonb;
  v_kunci_baru text := public.nir_kunci_walas(v_nama);
  v_kunci_lama text[];
  v_n         int;
begin
  select k.school_id into v_school
  from public.nir_kelas k where k.id in (select public.nir_kelas_saya()) limit 1;
  if v_school is null then
    raise exception 'nir:bukan_walas';
  end if;

  select s.wali_kelas into v_peta from public.nir_sekolah s where s.school_id = v_school for update;
  select array_agg(e.key), (array_agg(e.value))[1] into v_kunci_lama, v_entri
  from jsonb_each(v_peta) e where e.value ->> 'profile_id' = v_uid;
  if v_peta ? v_kunci_baru and (v_peta -> v_kunci_baru ->> 'profile_id') is distinct from v_uid then
    raise exception 'nir:nama_dipakai';
  end if;

  -- Nama wali kelas pertama diganti; wali kelas kedua (bila ada) tetap.
  perform set_config('nir.ubah_nama', '1', true);
  update public.nir_kelas k
  set wali_kelas_nama = v_nama || case when position(';' in k.wali_kelas_nama) > 0
                                       then '; ' || trim(substr(k.wali_kelas_nama, position(';' in k.wali_kelas_nama) + 1))
                                       else '' end
  where k.id in (select public.nir_kelas_saya()) and k.walas_profile_id = (select auth.uid());
  get diagnostics v_n = row_count;
  perform set_config('nir.ubah_nama', '', true);

  if v_entri is not null then
    v_peta := (select jsonb_object_agg(e.key, case when e.value ->> 'profile_id' = v_uid
                                                   then e.value || jsonb_build_object('nama', v_nama) else e.value end)
               from jsonb_each(v_peta) e)
              || jsonb_build_object(v_kunci_baru, v_entri || jsonb_build_object('nama', v_nama));
  end if;

  update public.nir_sekolah s
  set wali_kelas = v_peta,
      kelengkapan_bawaan = case
        when jsonb_typeof(s.kelengkapan_bawaan -> 'kelas') = 'array' and v_kunci_lama is not null then
          jsonb_set(s.kelengkapan_bawaan, '{kelas}', coalesce((
            select jsonb_agg(case
                     when jsonb_typeof(x) = 'object' and public.nir_kunci_walas(x ->> 'wali_kelas') = any (v_kunci_lama)
                     then x || jsonb_build_object('wali_kelas', v_nama || case when position(';' in (x ->> 'wali_kelas')) > 0
                                                  then '; ' || trim(substr(x ->> 'wali_kelas', position(';' in (x ->> 'wali_kelas')) + 1))
                                                  else '' end)
                     else x end order by o)
            from jsonb_array_elements(s.kelengkapan_bawaan -> 'kelas') with ordinality as a(x, o)), '[]'::jsonb))
        else s.kelengkapan_bawaan end
  where s.school_id = v_school;

  update public.profiles set nama = v_nama where id = (select auth.uid());

  return jsonb_build_object('ok', true, 'nama', v_nama, 'kelas', v_n);
end $$;

revoke all on function public.nir_walas_ubah_nama(text) from public, anon;
grant execute on function public.nir_walas_ubah_nama(text) to authenticated;

-- ── 8. Rapor saja: akun kepala sekolah ikut aturan RA2 ──────────────────────────────────────
-- nir_akun_rapor_saja() (20261217100000) sudah mencakup akun ini, karena perannya WaliKelas dan
-- seluruh cakupannya berawalan nir:. Tidak ada perubahan di sini; pemeriksaannya di runbook V5.

-- Pemeriksaan: rls_aktif = true dan dua policy.
-- select relrowsecurity as rls_aktif,
--        (select count(*) from pg_policy where polrelid = 'public.nir_kepsek'::regclass) as jumlah_policy
-- from pg_class where oid = 'public.nir_kepsek'::regclass;
