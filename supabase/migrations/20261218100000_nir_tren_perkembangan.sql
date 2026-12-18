-- NIR: tren perkembangan bulan ke bulan di rapor web orang tua (pemilik produk 2026-12-18).
--
-- 1. Kolom nir_sekolah.tren_perkembangan (bawaan mati), diubah Admin Fammi di CMS tab Sekolah lewat
--    RLS nir_sekolah_admin yang sudah ada. Sekolah yang gurunya menilai tiap bulan menyalakannya
--    (pertama: KB dan TK Ashfiya).
-- 2. nir_rapor_publik mengirim 'tren' di tingkat atas. Bila menyala, peta tindak lanjut periode
--    selain yang terbaru dikirim kosong: rencana tindak lanjut hanya untuk bulan terakhir.
--    Angka per bulan tetap angka final tiap periode; tidak ada yang dihitung ulang di sini.
--
-- Jalankan sesudah 20261217140000. Aman dijalankan ulang.

alter table public.nir_sekolah add column if not exists tren_perkembangan boolean not null default false;

grant insert (tren_perkembangan) on public.nir_sekolah to authenticated;
grant update (tren_perkembangan) on public.nir_sekolah to authenticated;

create or replace function public.nir_rapor_publik(p_token text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_klien     text := public.nir_klien();
  v_menit     timestamptz := date_trunc('minute', now());
  v_bersama   boolean;
  v_token     text := case when length(coalesce(p_token, '')) = 22 and p_token ~ '^[A-Za-z0-9_-]{22}$'
                           then p_token end;
  v_murid     uuid;
  v_school    text;
  v_tahan     boolean;
  v_ok_klien  int;
  v_ok_murid  int;
  v_hasil     jsonb;
  v_tren      boolean;
  v_terbaru   uuid;
begin
  -- Masa simpan log 90 hari (D8) dan jendela penghitung 15 menit. Keduanya memakai indeks waktu;
  -- tanpa baris kedaluwarsa, biayanya kecil.
  delete from public.nir_akses_log where waktu < now() - interval '90 days';
  -- Kegagalan buka tautan hanya berguna untuk pembatas laju dan tanda banjir: 14 hari (D8a).
  delete from public.nir_akses_log
  where jenis in ('buka_gagal', 'gagal_tanpa_ip') and waktu < now() - interval '14 days';
  delete from public.nir_laju_klien where jendela <= v_menit - interval '15 minutes';

  -- Ember bersama: semua pengunjung tanpa cf-connecting-ip.
  v_bersama := v_klien = public.nir_hmac('ip:tanpa-ip');

  -- Tidak ada pembatas di depan pencarian: token sah selalu dilayani (lihat lapis 1 di atas).
  select m.id, m.school_id into v_murid, v_school
  from public.nir_murid m
  where m.token = v_token
    and m.aktif
    and exists (select 1 from public.school_modules sm
                where sm.school_id = m.school_id and sm.modul = 'nir' and sm.aktif)
    and exists (select 1 from public.nir_siswa_periode sp
                join public.nir_periode p on p.id = sp.periode_id
                where sp.murid_id = m.id and p.status = 'terbit');

  if v_murid is null then
    -- Lapis 1 dan 2, diputuskan sebelum kegagalan ini dihitung: yang tertahan kegagalan ke-21
    -- dalam 15 menit. Syarat 20 berlaku untuk klien berkepala IP (lapis 1) dan ember bersama.
    v_tahan := ((select coalesce(sum(jumlah), 0) from public.nir_akses_log
                 where jenis = 'buka_gagal' and waktu > v_menit - interval '10 minutes')
                + (select coalesce(sum(jumlah), 0) from public.nir_akses_log
                   where jenis = 'gagal_tanpa_ip' and waktu > v_menit - interval '10 minutes')) >= 500
               or (select coalesce(sum(l.jumlah), 0) from public.nir_laju_klien l
                   where l.klien = v_klien and l.jendela > v_menit - interval '15 minutes') >= 20;

    -- Penghitung lapis 1 selalu bertambah, juga ketika lapis 1 atau 2 sedang menahan.
    insert into public.nir_laju_klien as l (klien, jendela, jumlah) values (v_klien, v_menit, 1)
    on conflict (klien, jendela) do update set jumlah = l.jumlah + 1;

    if v_bersama then
      -- Satu baris ringkasan per menit, ditulis juga selama batas aktif (banjir tetap terlihat).
      insert into public.nir_akses_log as g (jenis, klien, waktu, jumlah)
      values ('gagal_tanpa_ip', v_klien, v_menit, 1)
      on conflict (waktu) where jenis = 'gagal_tanpa_ip'
      do update set jumlah = g.jumlah + 1;
    end if;

    if v_tahan then
      return jsonb_build_object('ok', false, 'kode', 'batas_laju');
    end if;
    if not v_bersama then
      -- Satu baris ringkasan per (klien, menit), jadi satu klien yang menyapu tidak menambah baris.
      insert into public.nir_akses_log as g (jenis, klien, waktu, jumlah)
      values ('buka_gagal', v_klien, v_menit, 1)
      on conflict (klien, waktu) where jenis = 'buka_gagal'
      do update set jumlah = g.jumlah + 1;
    end if;
    return jsonb_build_object('ok', false, 'kode', 'tidak_berlaku');
  end if;

  -- Tren perkembangan (20261218100000): sakelar per sekolah. Bila menyala, rapor web menampilkan
  -- grafik dari semua periode terbit murid ini dan tindak lanjut hanya dikirim untuk periode
  -- terbaru, supaya rencana tindak lanjut bulan lalu tidak ikut terbaca.
  select coalesce(s.tren_perkembangan, false) into v_tren from public.nir_sekolah s where s.school_id = v_school;
  v_tren := coalesce(v_tren, false);
  select p.id into v_terbaru
  from public.nir_siswa_periode sp
  join public.nir_periode p on p.id = sp.periode_id and p.status = 'terbit'
  where sp.murid_id = v_murid
  order by p.tanggal_acuan desc, p.terbit_pada desc
  limit 1;

  -- Lapis 3. Ditolak tanpa dicatat, jadi log per (murid, klien) paling banyak 60 baris per 15 menit.
  select count(*) filter (where klien = v_klien), count(*)
    into v_ok_klien, v_ok_murid
  from public.nir_akses_log
  where jenis = 'buka_ok' and murid_id = v_murid and waktu > now() - interval '15 minutes';

  if v_ok_klien >= 60 then
    return jsonb_build_object('ok', false, 'kode', 'batas_laju');
  end if;

  -- Tanda saja: tautan satu murid dibuka ramai dari banyak klien (mis. tersebar di grup besar).
  if v_ok_murid >= 60
     and not exists (select 1 from public.nir_akses_log
                     where jenis = 'murid_ramai' and murid_id = v_murid and waktu > now() - interval '15 minutes') then
    insert into public.nir_akses_log (jenis, klien, school_id, murid_id, jumlah)
    values ('murid_ramai', v_klien, v_school, v_murid, v_ok_murid);
  end if;

  select jsonb_build_object(
    'ok', true,
    'tren', v_tren,
    'versi', 1,
    'murid', jsonb_build_object('nama', (array_agg(public.nir_jenis(sp.data -> 'nama', 'string')
                                                   order by p.tanggal_acuan desc, p.terbit_pada desc))[1]),
    'periode', jsonb_agg(jsonb_build_object(
      'id', p.id,
      'kode', p.kode,
      'label', p.label,
      'tanggal_acuan', p.tanggal_acuan,
      'tempat', p.tempat,
      'tanggal', p.tanggal,
      'kepala_sekolah', p.kepala_sekolah,
      'sekolah', jsonb_build_object('nama', p.identitas ->> 'sekolah_nama', 'logo_url', p.identitas ->> 'logo_url'),
      'kelas', jsonb_build_object('label', k.label, 'wali_kelas', k.wali_kelas_nama),
      'template', public.nir_template_publik(p.template_tampil),
      'siswa', public.nir_data_publik(sp.data),
      -- Butir bukan objek dilewati (jsonb_to_recordset akan melempar galat pada butir seperti itu,
      -- padahal fungsi publik tidak boleh melempar galat).
      'tindak_lanjut', case when v_tren and p.id <> v_terbaru then '{}'::jsonb else (
        select coalesce(jsonb_object_agg(x.kunci, x.tahap), '{}'::jsonb)
        from (
          select distinct on (t.indikator, t.kategori)
                 t.indikator || '|' || t.kategori as kunci, t.tahap
          from jsonb_array_elements(case when jsonb_typeof(sp.data -> 'tindak_lanjut') = 'array'
                                         then sp.data -> 'tindak_lanjut' else '[]'::jsonb end) as e(tl)
          join public.nir_tindak_lanjut t
            on t.template_kode = p.template_kode
           and t.indikator = e.tl ->> 'indikator' and t.kategori = e.tl ->> 'kategori'
           and t.status = 'disetujui'
           and (t.school_id = p.school_id or t.school_id is null)
          where jsonb_typeof(e.tl) = 'object'
          order by t.indikator, t.kategori, (t.school_id is null)
        ) x) end
    ) order by p.tanggal_acuan desc, p.terbit_pada desc)
  ) into v_hasil
  from public.nir_siswa_periode sp
  join public.nir_periode p on p.id = sp.periode_id and p.status = 'terbit'
  join public.nir_kelas   k on k.id = sp.kelas_id
  where sp.murid_id = v_murid;

  -- Batas pencatatan per murid lintas klien: paling banyak 300 baris buka_ok per murid per
  -- 15 menit. Hanya pencatatan yang ditahan; rapor tetap dikirim. Tanpa batas ini satu tautan sah
  -- yang dibuka berulang dengan header IP berganti (60 baris per ember) menumbuhkan log tanpa ujung.
  if v_ok_murid < 300 then
    insert into public.nir_akses_log (jenis, klien, school_id, murid_id) values ('buka_ok', v_klien, v_school, v_murid);
  end if;
  return v_hasil;
end $$;

revoke all on function public.nir_rapor_publik(text) from public;
grant execute on function public.nir_rapor_publik(text) to anon, authenticated;
