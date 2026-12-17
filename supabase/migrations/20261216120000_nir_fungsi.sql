-- Modul New Intelligence Report (nir), migration 3 dari 3: fungsi (2026-12-16).
--
-- Jalankan sesudah 20261216110000_nir_rls.sql. Rancangan: docs/nir/arsitektur.md bagian 4.
--
-- Fungsi:
--   publik (anon):   nir_rapor_publik(token) -> rapor web satu siswa, semua periode terbit.
--   wali kelas:      nir_ganti_token(murid), nir_saya().
--   Admin Fammi:     nir_mulai_draf, nir_simpan_draf_batch, nir_tutup_draf, nir_periksa_terbit,
--                    nir_ikat_walas, nir_terbitkan, nir_tarik_terbit, nir_atur_murid_aktif,
--                    nir_setujui_tindak_lanjut, nir_tolak_tindak_lanjut, nir_tindak_lanjut_tinjauan.
--   internal:        nir_klien, nir_jenis, nir_larik_teks, nir_pilih_kunci, nir_template_publik,
--                    nir_data_publik, nir_penghalang_terbit.
--
-- Aturan (K20): SECURITY DEFINER dengan set search_path = '' dan nama berkualifikasi skema,
-- pemeriksaan pemanggil di baris awal, revoke dari public, anon (dan authenticated untuk fungsi
-- internal), lalu grant hanya ke peran yang perlu. Satu-satunya grant ke anon: nir_rapor_publik.
-- Fungsi admin melempar `nir:<kode>` supaya transaksi batal utuh dan CMS membaca kodenya dari
-- error.message. Fungsi publik tidak melempar galat untuk masukan buruk; jawabannya jsonb.
--
-- Aman dijalankan ulang.

-- ── 1. Internal ───────────────────────────────────────────────────────────────────────────

-- Kunci pembatas laju per pengunjung (K05). Pola demo_client_key (20261111100000) TANPA
-- x-forwarded-for (penyimpangan D di keputusan Gerbang 1) dan TANPA x-real-ip (temuan fase 2):
-- kedua header itu bisa diisi klien sendiri untuk berganti ember di tiap permintaan. Hanya
-- cf-connecting-ip yang dipakai; tanpa header itu, semua permintaan masuk satu ember bersama
-- 'tanpa-ip'.
--
-- Alamat IPv6 dinormalkan ke awalan /64 sebelum HMAC. Satu pelanggan IPv6 biasanya memegang satu
-- /64 utuh; tanpa normalisasi, tiap alamat di dalamnya jadi ember lapis 1 dan lapis 3 tersendiri,
-- sehingga batas per klien bisa dilewati dengan berganti alamat. Alamat IPv4 dan IPv4-mapped
-- (::ffff:a.b.c.d) tetap per alamat, karena seluruh IPv4-mapped ada di satu /64 yang sama (::/64).
--
-- Nilai yang bukan alamat IP (gagal di-cast ke inet), kosong, atau lebih dari 45 karakter (batas
-- tulisan IPv6 terpanjang, bentuk IPv4-mapped) masuk ember bersama 'tanpa-ip', tidak melempar
-- galat. Dulu nilai seperti itu dipakai apa adanya, sehingga header palsu acak membuat ember baru
-- di tiap permintaan dan melewati lapis 1 dan lapis 3 (K05, RA10). Nilai sah selalu masuk
-- HMAC dalam bentuk kanonik host(), jadi tulisan berbeda untuk alamat yang sama tetap satu ember.
create or replace function public.nir_klien()
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  v_h   jsonb;
  v_ip  text;
  v_net inet;
begin
  begin
    v_h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    v_h := null;
  end;
  v_ip := nullif(trim(v_h ->> 'cf-connecting-ip'), '');
  if v_ip is null or pg_catalog.length(v_ip) > 45 then
    v_ip := 'tanpa-ip';
  else
    begin
      v_net := v_ip::inet;
      if pg_catalog.family(v_net) = 6 and not (v_net <<= '::ffff:0:0/96'::inet) then
        v_ip := pg_catalog.host(pg_catalog.network(pg_catalog.set_masklen(v_net, 64))) || '/64';
      else
        v_ip := pg_catalog.host(v_net);
      end if;
    exception when others then
      v_ip := 'tanpa-ip';
    end;
  end if;
  return public.nir_hmac('ip:' || v_ip);
end $$;

-- Nilai jsonb hanya bila jenisnya cocok ('string', 'number', 'boolean', ...), selain itu null.
-- Dipakai keluaran publik supaya kunci yang diizinkan tidak bisa membawa objek bersarang (K07).
create or replace function public.nir_jenis(v jsonb, j text)
returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(v) = j then v end
$$;

-- Larik berisi butir teks saja, urutan dijaga; selain larik menjadi '[]'.
create or replace function public.nir_larik_teks(v jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce((select jsonb_agg(e order by o)
                   from jsonb_array_elements(case when jsonb_typeof(v) = 'array' then v else '[]'::jsonb end)
                        with ordinality as x(e, o)
                   where jsonb_typeof(e) = 'string'), '[]'::jsonb)
$$;

-- Objek yang hanya memuat kunci di daftar; selain objek menjadi null.
create or replace function public.nir_pilih_kunci(d jsonb, kunci text[])
returns jsonb language sql immutable set search_path = '' as $$
  select case when jsonb_typeof(d) = 'object'
              then coalesce((select jsonb_object_agg(e.key, e.value) from jsonb_each(d) e
                             where e.key = any (kunci)), '{}'::jsonb) end
$$;

-- Template yang boleh sampai ke orang tua (K07): daftar putih kunci keluaran templateTampil()
-- di web/src/pages/nir/lib/template.js, tanpa pesan_wa_bawaan (bagian 4.1). aturan dan
-- tindak_lanjut juga disaring per sub-kunci, karena template utuh membawa aturan internal di
-- kedua objek itu. nir_mulai_draf memakai fungsi ini untuk menolak salinan tampil yang memuat
-- kunci lain, jadi isi template_tampil tersimpan selalu sudah sama dengan keluaran ini.
-- Uji statis membandingkan ketiga daftar dengan templateTampil().
create or replace function public.nir_template_publik(t jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select coalesce(
    public.nir_pilih_kunci(t, array['skema', 'kode', 'versi', 'nama', 'instrumen', 'skala', 'placeholder_wa_wajib'])
    || case when jsonb_typeof(t -> 'tampilan') = 'object'
            then jsonb_build_object('tampilan', (t -> 'tampilan') - 'pesan_wa_bawaan')
            else '{}'::jsonb end
    || case when jsonb_typeof(t -> 'tindak_lanjut') = 'object'
            then jsonb_build_object('tindak_lanjut',
                   public.nir_pilih_kunci(t -> 'tindak_lanjut', array['aktif', 'jumlah_tahap']))
            else '{}'::jsonb end
    || case when jsonb_typeof(t -> 'aturan') = 'object'
            then jsonb_build_object('aturan',
                   public.nir_pilih_kunci(t -> 'aturan', array['ambang_warna_bar_dashboard', 'per_halaman_dashboard',
                                                               'pembulatan', 'top_n', 'maks_perlu_perhatian_pdf']))
            else '{}'::jsonb end,
    '{}'::jsonb)
$$;

-- Daftar kunci data siswa yang boleh sampai ke publik (K07). Daftar yang sama ada di
-- web/src/pages/nir/lib/kontrak.js (KUNCI_DATA_PUBLIK); uji statis memastikan keduanya sama.
-- Tidak ikut: no, badge, perlu_perhatian_pdf, indikator_belum_dinilai, nilai mentah, dan bendera
-- turunan dashboard. Menambah kunci berarti mengubah fungsi ini DAN kontrak.js bersama.
-- Setiap nilai disaring jenisnya (teks, angka, boolean, larik teks), jadi kunci tambahan
-- bersarang di data kiriman CMS tidak ikut terbawa lewat kunci yang diizinkan.
create or replace function public.nir_data_publik(d jsonb)
returns jsonb language sql immutable set search_path = '' as $$
  select jsonb_build_object(
    'nama',                    public.nir_jenis(d -> 'nama', 'string'),
    'nilai_akhir_persen',      public.nir_jenis(d -> 'nilai_akhir_persen', 'number'),
    'karakter',                coalesce((
                                 select jsonb_agg(jsonb_build_object(
                                          'kode', public.nir_jenis(k -> 'kode', 'string'),
                                          'persen', public.nir_jenis(k -> 'persen', 'number'),
                                          'jumlah_indikator', public.nir_jenis(k -> 'jumlah_indikator', 'number'),
                                          'jumlah_dinilai', public.nir_jenis(k -> 'jumlah_dinilai', 'number'),
                                          'tercapai', public.nir_jenis(k -> 'tercapai', 'boolean'))
                                        order by o)
                                 from jsonb_array_elements(case when jsonb_typeof(d -> 'karakter') = 'array'
                                                                then d -> 'karakter' else '[]'::jsonb end)
                                      with ordinality as x(k, o)
                                 where jsonb_typeof(k) = 'object'), '[]'::jsonb),
    'indikator',               coalesce((
                                 select jsonb_agg(jsonb_build_object(
                                          'kode', public.nir_jenis(i -> 'kode', 'string'),
                                          'karakter', public.nir_jenis(i -> 'karakter', 'string'),
                                          'persen', public.nir_jenis(i -> 'persen', 'number'),
                                          'kategori', public.nir_jenis(i -> 'kategori', 'string'),
                                          'tercapai', public.nir_jenis(i -> 'tercapai', 'boolean'),
                                          'perlu_perhatian', public.nir_jenis(i -> 'perlu_perhatian', 'boolean'),
                                          'belum_dinilai', public.nir_jenis(i -> 'belum_dinilai', 'boolean'))
                                        order by o)
                                 from jsonb_array_elements(case when jsonb_typeof(d -> 'indikator') = 'array'
                                                                then d -> 'indikator' else '[]'::jsonb end)
                                      with ordinality as x(i, o)
                                 where jsonb_typeof(i) = 'object'), '[]'::jsonb),
    'top_karakter',            public.nir_larik_teks(d -> 'top_karakter'),
    'urutan_karakter',         public.nir_larik_teks(d -> 'urutan_karakter'),
    'karakter_tercapai',       public.nir_jenis(d -> 'karakter_tercapai', 'number'),
    'total_karakter',          public.nir_jenis(d -> 'total_karakter', 'number'),
    'indikator_tercapai',      public.nir_jenis(d -> 'indikator_tercapai', 'number'),
    'total_indikator',         public.nir_jenis(d -> 'total_indikator', 'number'),
    'perlu_perhatian',         public.nir_larik_teks(d -> 'perlu_perhatian'),
    'berita_baik',             public.nir_jenis(d -> 'berita_baik', 'string'),
    'penilaian_belum_lengkap', public.nir_jenis(d -> 'penilaian_belum_lengkap', 'boolean'),
    'tindak_lanjut',           coalesce((
                                 select jsonb_agg(jsonb_build_object(
                                          'indikator', public.nir_jenis(t -> 'indikator', 'string'),
                                          'kategori', public.nir_jenis(t -> 'kategori', 'string'))
                                        order by o)
                                 from jsonb_array_elements(case when jsonb_typeof(d -> 'tindak_lanjut') = 'array'
                                                                then d -> 'tindak_lanjut' else '[]'::jsonb end)
                                      with ordinality as x(t, o)
                                 where jsonb_typeof(t) = 'object'), '[]'::jsonb)
  )
$$;

revoke all on function public.nir_klien() from public, anon, authenticated;
revoke all on function public.nir_jenis(jsonb, text) from public, anon, authenticated;
revoke all on function public.nir_larik_teks(jsonb) from public, anon, authenticated;
revoke all on function public.nir_pilih_kunci(jsonb, text[]) from public, anon, authenticated;
revoke all on function public.nir_template_publik(jsonb) from public, anon, authenticated;
revoke all on function public.nir_data_publik(jsonb) from public, anon, authenticated;

-- ── 2. Fungsi publik: rapor web orang tua ─────────────────────────────────────────────────
-- Jawaban gagal hanya dua, keduanya HTTP 200: {ok:false, kode:'tidak_berlaku'} dan
-- {ok:false, kode:'batas_laju'} (K06). Token salah bentuk, tidak ada, sudah diganti, murid
-- nonaktif, modul sekolah mati, dan belum ada periode terbit melewati SATU query yang sama.
-- Log hanya menyimpan HMAC klien dan, untuk pembukaan sah, id murid; token tidak pernah dicatat
-- dalam bentuk apa pun (K32). Dipanggil lewat supabase.rpc (POST), jadi token tidak masuk URL
-- log PostgREST (K08).
--
-- Pembatas laju (K05), tiga lapis:
--   1. Per klien, SESUDAH pencarian dan hanya untuk token yang tidak ditemukan: 20 gagal per
--      15 menit. Dihitung dari nir_laju_klien (satu baris per klien per menit), yang di-upsert pada
--      SETIAP kegagalan, termasuk selama lapis 1 atau 2 menahan; jadi batas tetap berjalan walau
--      log berhenti mencatat kegagalan satu per satu. Token sah selalu dilayani, karena satu IP
--      publik bisa dipakai ratusan orang (CGNAT operator seluler, Wi-Fi sekolah): bila batas ini
--      diperiksa sebelum pencarian, 20 token acak dari satu orang di jaringan itu menahan tautan
--      sah semua orang tua di IP yang sama. Menahan klien sebelum pencarian juga tidak menambah
--      kerahasiaan, karena token 16 byte acak tidak bisa ditebak. Akibat yang diterima: tautan
--      lama (sesudah Ganti Tautan) dari klien yang sedang tertahan dijawab batas_laju, bukan
--      tidak_berlaku.
--   2. Global dan ember bersama 'tanpa-ip', juga SESUDAH pencarian dan hanya untuk token yang
--      tidak ditemukan: 500 gagal global per 10 menit, atau 20 gagal di ember bersama per 15 menit.
--      Token sah tetap dilayani, jadi banjir token acak dari banyak IP (atau dari satu orang bila
--      produksi tidak meneruskan header IP, RA10) tidak mematikan tautan orang tua mana pun.
--      Ember bersama memakai penghitung nir_laju_klien yang sama dengan lapis 1, jadi syarat
--      keduanya satu ekspresi. Selama batas mana pun tercapai, kegagalan berkepala IP tidak
--      dicatat di ringkasan buka_gagal per (klien, menit), supaya banjir tidak menumbuhkan log. Kegagalan ember 'tanpa-ip' tidak pernah dicatat satu
--      per satu; yang ada satu baris ringkasan gagal_tanpa_ip per menit, ditulis juga selama batas
--      aktif, supaya banjir tanpa header IP tetap terlihat. Dengan token 16 byte acak, lapis ini
--      hampir tidak menambah perlindungan terhadap penyapuan; gunanya menahan pertumbuhan log dan
--      memberi tanda di jawaban.
--   3. Per (murid, klien), SESUDAH pencarian: 60 pembukaan sah per 15 menit. Pemegang satu tautan
--      terusan tidak bisa memaksa agregasi dan penulisan log tanpa henti, tetapi pengunjung lain
--      dari IP berbeda tetap dilayani. Hitungan per murid lintas klien hanya menjadi tanda
--      murid_ramai di log (paling banyak satu per murid per 15 menit), tidak menahan siapa pun.
--      Pencatatan buka_ok berhenti di 300 baris per murid per 15 menit lintas klien; rapor tetap
--      dikirim. Akibatnya, selama batas pencatatan ini tercapai, hitungan lapis 3 untuk murid itu
--      tidak bertambah, jadi klien yang belum mencapai 60 tidak tertahan sampai baris lama keluar
--      dari jendela. Yang dijaga di sini ukuran log, bukan biaya agregasi satu siswa.
-- Semua lapis menjawab {ok:false, kode:'batas_laju'} yang sama.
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
      'tindak_lanjut', (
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
        ) x)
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

-- ── 3. Fungsi wali kelas ──────────────────────────────────────────────────────────────────

-- Ganti tautan (K03, K19). Hanya Admin Fammi atau wali kelas dari kelas murid itu pada periode
-- terbit TERBARU yang memuat murid itu (C14, helper yang sama dengan RLS baca token). Parameter
-- hanya id murid; token dibuat server. Token lama langsung tidak berlaku dan tidak disimpan.
create or replace function public.nir_ganti_token(p_murid uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_school text;
  v_boleh  boolean;
  v_token  text;
begin
  if v_uid is null then
    raise exception 'nir:tidak_berizin';
  end if;

  select m.school_id into v_school from public.nir_murid m where m.id = p_murid for update;

  v_boleh := v_school is not null
             and (public.nir_boleh_kelola() or p_murid in (select public.nir_murid_saya()));

  -- Pesan sama untuk murid yang tidak ada, supaya id murid tidak bisa ditebak lewat galat.
  if not coalesce(v_boleh, false) then
    raise exception 'nir:tidak_berizin';
  end if;

  update public.nir_murid
  set token = public.nir_token_baru(), token_dibuat_pada = now()
  where id = p_murid
  returning token into v_token;

  insert into public.nir_akses_log (jenis, school_id, murid_id, pelaku)
  values ('ganti_token', v_school, p_murid, v_uid);

  return jsonb_build_object('ok', true, 'token', v_token);
end $$;

revoke all on function public.nir_ganti_token(uuid) from public, anon;
grant execute on function public.nir_ganti_token(uuid) to authenticated;

-- Dipakai web/src/lib/auth.js: apakah akun ini wali kelas yang terikat ke kelas nir terbit.
-- Pemeriksaan pemanggil ada di nir_kelas_saya() (auth.uid(), peran WaliKelas, sekolah, modul).
create or replace function public.nir_saya()
returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('walas', exists (select 1 from public.nir_kelas_saya()),
                            'jumlah_kelas', (select count(*) from public.nir_kelas_saya()))
$$;

revoke all on function public.nir_saya() from public, anon;
grant execute on function public.nir_saya() to authenticated;

-- ── 4. Fungsi Admin Fammi: simpan draf ────────────────────────────────────────────────────

-- Buat atau perbarui periode draf, lalu terbitkan muat_id baru (upaya simpan sebelumnya otomatis
-- kedaluwarsa). p_periode = Kelengkapan.periode {label, tempat, tanggal, kepala_sekolah} (C5).
-- Identitas sekolah diisi di sini: logo_url hanya bila lolos pola K26, selain itu null.
create or replace function public.nir_mulai_draf(
  p_school          text,
  p_kode            text,
  p_tanggal_acuan   date,
  p_template_kode   text,
  p_template_versi  int,
  p_template_tampil jsonb,
  p_periode         jsonb
)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_label     text;
  v_tempat    text;
  v_tanggal   text;
  v_kepsek    text;
  v_sek       public.nir_sekolah%rowtype;
  v_nama      text;
  v_logo      text;
  v_identitas jsonb;
  v_id        uuid;
  v_status    text;
  v_muat      uuid := gen_random_uuid();
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;

  if jsonb_typeof(p_periode) is distinct from 'object' then
    raise exception 'nir:kelengkapan_tidak_sah' using detail = 'periode';
  end if;
  v_label   := trim(coalesce(p_periode ->> 'label', ''));
  v_tempat  := trim(coalesce(p_periode ->> 'tempat', ''));
  v_tanggal := trim(coalesce(p_periode ->> 'tanggal', ''));
  v_kepsek  := trim(coalesce(p_periode ->> 'kepala_sekolah', ''));
  if length(v_label) not between 1 and 60 then
    raise exception 'nir:kelengkapan_tidak_sah' using detail = 'label';
  end if;
  if length(v_tempat) not between 1 and 60 then
    raise exception 'nir:kelengkapan_tidak_sah' using detail = 'tempat';
  end if;
  if length(v_tanggal) not between 1 and 40 then
    raise exception 'nir:kelengkapan_tidak_sah' using detail = 'tanggal';
  end if;
  if length(v_kepsek) not between 1 and 80 then
    raise exception 'nir:kelengkapan_tidak_sah' using detail = 'kepala_sekolah';
  end if;

  if p_kode is null or p_kode !~ '^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$' then
    raise exception 'nir:kode_periode_tidak_sah';
  end if;
  if p_tanggal_acuan is null then
    raise exception 'nir:tanggal_acuan_kosong';
  end if;

  -- Salinan tampil wajib milik template yang sama dan hanya memuat kunci daftar putih (K07):
  -- tanpa pesan_wa_bawaan, isinya wajib sama persis dengan keluaran nir_template_publik. Kunci
  -- lain di tingkat atas (sumber, sidik_formula, catatan), sub-kunci aturan/tindak_lanjut di
  -- luar daftar, atau pesan_wa_bawaan di dalam tampilan membuat simpan ditolak.
  if jsonb_typeof(p_template_tampil) is distinct from 'object' then
    raise exception 'nir:template_tidak_sah';
  end if;
  if (p_template_tampil ->> 'kode') is distinct from p_template_kode
     or (p_template_tampil ->> 'versi') is distinct from p_template_versi::text
     or (p_template_tampil - 'pesan_wa_bawaan') is distinct from public.nir_template_publik(p_template_tampil)
     or (p_template_tampil ? 'pesan_wa_bawaan'
         and jsonb_typeof(p_template_tampil -> 'pesan_wa_bawaan') is distinct from 'string') then
    raise exception 'nir:template_tidak_sah';
  end if;

  select * into v_sek from public.nir_sekolah where school_id = p_school;
  if not found then
    raise exception 'nir:sekolah_tidak_ada';
  end if;

  if not exists (select 1 from public.nir_template t
                 where t.kode = p_template_kode and t.versi = p_template_versi and t.status = 'aktif') then
    raise exception 'nir:template_tidak_aktif';
  end if;

  select s.nama, s.logo_url into v_nama, v_logo from public.schools s where s.id = p_school;
  -- K26: hanya https dari bucket publik school-logos PROYEK INI, tanpa '..'. Ref proyek ditulis
  -- tetap (sama dengan cadangan VITE_SUPABASE_URL di web/src/lib/supabase.js, dijaga uji statis),
  -- supaya URL bucket school-logos proyek Supabase lain tidak pernah dimuat browser orang tua
  -- (K11). Memasang modul di proyek lain (mis. staging) berarti mengganti ref di sini; sampai
  -- diganti, logo proyek itu menjadi null dan rapor tampil tanpa logo.
  if v_logo is null
     or v_logo !~ '^https://hypzmczwpigkyomzgjdb\.supabase\.co/storage/v1/object/public/school-logos/[A-Za-z0-9._/-]{1,200}$'
     or strpos(v_logo, '..') > 0 then
    v_logo := null;
  end if;
  -- Logo sekolah wajib (keputusan pemilik produk 2026-12-17): kepala rapor web dan PDF selalu
  -- memuat logo. Logo yang tidak lolos K26 dihitung tidak ada.
  if v_logo is null then
    raise exception 'nir:logo_wajib';
  end if;
  v_identitas := jsonb_build_object(
    'sekolah_nama', coalesce(nullif(trim(v_sek.identitas ->> 'nama_tampil'), ''), v_nama),
    'logo_url', v_logo
  );

  select p.id, p.status into v_id, v_status
  from public.nir_periode p
  where p.school_id = p_school and p.kode = p_kode
  for update;

  if v_id is null then
    insert into public.nir_periode (school_id, kode, label, tanggal_acuan, status, template_kode, template_versi,
                                    template_tampil, identitas, tempat, tanggal, kepala_sekolah, muat_id, draf_lengkap)
    values (p_school, p_kode, v_label, p_tanggal_acuan, 'draf', p_template_kode, p_template_versi,
            p_template_tampil, v_identitas, v_tempat, v_tanggal, v_kepsek, v_muat, false)
    returning id into v_id;
  elsif v_status = 'terbit' then
    raise exception 'nir:periode_sudah_terbit';
  else
    update public.nir_periode
    set label = v_label, tanggal_acuan = p_tanggal_acuan,
        template_kode = p_template_kode, template_versi = p_template_versi,
        template_tampil = p_template_tampil, identitas = v_identitas,
        tempat = v_tempat, tanggal = v_tanggal, kepala_sekolah = v_kepsek,
        muat_id = v_muat, draf_lengkap = false, jumlah_siswa = null, jumlah_kelas = null
    where id = v_id;
  end if;

  return jsonb_build_object('ok', true, 'periode_id', v_id, 'muat_id', v_muat);
end $$;

-- Satu-satunya jalur tulis baris draf (C1). Kunci konteks (periode_id, school_id, muat_id) selalu
-- dari periode milik p_muat_id, tidak pernah dari baris; baris yang membawa kunci berbeda ditolak.
-- Idempoten per muat_id: batch yang sama dikirim dua kali menghasilkan keadaan yang sama.
-- p_jenis: periode_admin | kelas | murid_baru | murid_ubah_nama | alias | siswa_periode.
create or replace function public.nir_simpan_draf_batch(p_muat_id uuid, p_jenis text, p_baris jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_per    public.nir_periode%rowtype;
  v_jumlah int := 0;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if p_jenis is null or p_jenis not in ('periode_admin', 'kelas', 'murid_baru', 'murid_ubah_nama', 'alias', 'siswa_periode') then
    raise exception 'nir:jenis_tidak_sah';
  end if;
  if jsonb_typeof(p_baris) is distinct from 'array' then
    raise exception 'nir:batch_tidak_sah';
  end if;
  if jsonb_array_length(p_baris) not between 1 and 500 then
    raise exception 'nir:batch_tidak_sah';
  end if;
  if exists (select 1 from jsonb_array_elements(p_baris) b where jsonb_typeof(b) <> 'object') then
    raise exception 'nir:batch_tidak_sah';
  end if;

  -- Periode dikunci selama batch berjalan. nir_mulai_draf yang lebih baru mengganti muat_id,
  -- jadi upaya lama jatuh ke cabang ini dan berhenti.
  select * into v_per from public.nir_periode where muat_id = p_muat_id for update;
  if not found then
    raise exception 'nir:muat_kedaluwarsa';
  end if;
  if v_per.status <> 'draf' then
    raise exception 'nir:periode_sudah_terbit';
  end if;

  if exists (select 1 from jsonb_array_elements(p_baris) b
             where (b ? 'periode_id' and (b ->> 'periode_id') is distinct from v_per.id::text)
                or (b ? 'school_id'  and (b ->> 'school_id')  is distinct from v_per.school_id)
                or (b ? 'muat_id'    and (b ->> 'muat_id')    is distinct from p_muat_id::text)) then
    raise exception 'nir:kunci_berubah' using detail = 'konteks';
  end if;

  if p_jenis = 'kelas' then
    -- id DAN (periode_id, kelas_kunci) wajib menunjuk baris yang sama.
    if exists (
      select 1
      from jsonb_to_recordset(p_baris) as r(id uuid, kelas_kunci text)
      join public.nir_kelas k on k.id = r.id or (k.periode_id = v_per.id and k.kelas_kunci = r.kelas_kunci)
      where k.id is distinct from r.id
         or k.periode_id <> v_per.id
         or k.kelas_kunci is distinct from r.kelas_kunci) then
      raise exception 'nir:kunci_berubah' using detail = 'kelas';
    end if;
    insert into public.nir_kelas (id, periode_id, school_id, kelas_kunci, jenjang, label, urutan,
                                  wali_kelas_nama, walas_kunci, ringkasan, muat_id)
    select r.id, v_per.id, v_per.school_id, r.kelas_kunci, r.jenjang, r.label, r.urutan,
           r.wali_kelas_nama, r.walas_kunci, r.ringkasan, p_muat_id
    from jsonb_to_recordset(p_baris) as r(id uuid, kelas_kunci text, jenjang text, label text, urutan int,
                                         wali_kelas_nama text, walas_kunci text, ringkasan jsonb)
    on conflict (periode_id, kelas_kunci) do update
      set jenjang = excluded.jenjang, label = excluded.label, urutan = excluded.urutan,
          wali_kelas_nama = excluded.wali_kelas_nama, walas_kunci = excluded.walas_kunci,
          ringkasan = excluded.ringkasan, muat_id = excluded.muat_id;
    get diagnostics v_jumlah = row_count;

  elsif p_jenis = 'siswa_periode' then
    -- data wajib objek; tindak_lanjut, bila ada, wajib larik yang setiap butirnya objek. Fungsi
    -- baca (nir_rapor_publik, nir_penghalang_terbit) melewati butir lain, jadi butir seperti itu
    -- tidak boleh tersimpan diam-diam.
    if exists (select 1 from jsonb_array_elements(p_baris) b
               where jsonb_typeof(b -> 'data') is distinct from 'object') then
      raise exception 'nir:masukan_tidak_sah' using detail = 'data';
    end if;
    if exists (select 1 from jsonb_array_elements(p_baris) b
               where (b -> 'data') ? 'tindak_lanjut'
                 and (jsonb_typeof(b -> 'data' -> 'tindak_lanjut') is distinct from 'array'
                      or exists (select 1 from jsonb_array_elements(
                                   case when jsonb_typeof(b -> 'data' -> 'tindak_lanjut') = 'array'
                                        then b -> 'data' -> 'tindak_lanjut' else '[]'::jsonb end) t
                                 where jsonb_typeof(t) <> 'object'))) then
      raise exception 'nir:masukan_tidak_sah' using detail = 'tindak_lanjut';
    end if;
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(murid_id uuid)
               where not exists (select 1 from public.nir_murid m
                                 where m.id = r.murid_id and m.school_id = v_per.school_id)) then
      raise exception 'nir:murid_tidak_ada';
    end if;
    -- Kelas wajib sudah ditulis di upaya yang SAMA (langkah 3 sebelum langkah 6).
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(kelas_id uuid)
               where not exists (select 1 from public.nir_kelas k
                                 where k.id = r.kelas_id and k.periode_id = v_per.id and k.muat_id = p_muat_id)) then
      raise exception 'nir:kelas_belum_ditulis';
    end if;
    -- kunci_sumber ganda di upaya yang sama = galat. Sisa upaya lama dengan kunci_sumber sama
    -- (ejaan yang dipetakan ulang ke murid lain) dibuang dulu; nir_tutup_draf juga membuangnya.
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(murid_id uuid, kunci_sumber text)
               join public.nir_siswa_periode s on s.periode_id = v_per.id and s.kunci_sumber = r.kunci_sumber
               where s.murid_id <> r.murid_id and s.muat_id = p_muat_id) then
      raise exception 'nir:kunci_ganda';
    end if;
    delete from public.nir_siswa_periode s
    using jsonb_to_recordset(p_baris) as r(murid_id uuid, kunci_sumber text)
    where s.periode_id = v_per.id and s.kunci_sumber = r.kunci_sumber
      and s.murid_id <> r.murid_id and s.muat_id <> p_muat_id;

    insert into public.nir_siswa_periode (periode_id, murid_id, kelas_id, school_id, kunci_sumber, no, data,
                                          pdf_ditahan, alasan_tahan, muat_id)
    select v_per.id, r.murid_id, r.kelas_id, v_per.school_id, r.kunci_sumber, r.no,
           r.data - 'murid_id' - 'kunci_sumber' - 'pdf_ditahan' - 'alasan_tahan',
           coalesce(r.pdf_ditahan, false), r.alasan_tahan, p_muat_id
    from jsonb_to_recordset(p_baris) as r(murid_id uuid, kelas_id uuid, kunci_sumber text, no int, data jsonb,
                                         pdf_ditahan boolean, alasan_tahan text)
    on conflict (periode_id, murid_id) do update
      set kelas_id = excluded.kelas_id, kunci_sumber = excluded.kunci_sumber, no = excluded.no,
          data = excluded.data, pdf_ditahan = excluded.pdf_ditahan, alasan_tahan = excluded.alasan_tahan,
          muat_id = excluded.muat_id;
    get diagnostics v_jumlah = row_count;

  elsif p_jenis = 'murid_baru' then
    -- Baris {id, kunci_nama, nama}. id yang sudah ada dengan sekolah atau kunci_nama berbeda ditolak.
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(id uuid, kunci_nama text)
               join public.nir_murid m on m.id = r.id
               where m.school_id <> v_per.school_id or m.kunci_nama is distinct from r.kunci_nama) then
      raise exception 'nir:kunci_berubah' using detail = 'murid';
    end if;
    -- Kolom token tidak dikirim; trigger nir_murid_isi_token yang mengisinya.
    insert into public.nir_murid (id, school_id, kunci_nama, nama, muat_id)
    select r.id, v_per.school_id, r.kunci_nama, r.nama, p_muat_id
    from jsonb_to_recordset(p_baris) as r(id uuid, kunci_nama text, nama text)
    on conflict (id) do nothing;
    get diagnostics v_jumlah = row_count;

  elsif p_jenis = 'murid_ubah_nama' then
    -- Baris {id, nama}. Hanya nama tampil; kunci_nama tidak pernah diubah (ejaan baru = alias).
    update public.nir_murid m set nama = r.nama
    from jsonb_to_recordset(p_baris) as r(id uuid, nama text)
    where m.id = r.id and m.school_id = v_per.school_id;
    get diagnostics v_jumlah = row_count;
    if v_jumlah <> jsonb_array_length(p_baris) then
      raise exception 'nir:murid_tidak_ada';
    end if;

  elsif p_jenis = 'alias' then
    -- Baris {murid_id, kunci_nama, cara}.
    if exists (select 1 from jsonb_to_recordset(p_baris) as r(murid_id uuid)
               where not exists (select 1 from public.nir_murid m
                                 where m.id = r.murid_id and m.school_id = v_per.school_id)) then
      raise exception 'nir:murid_tidak_ada';
    end if;
    insert into public.nir_murid_alias (murid_id, school_id, kunci_nama, cara, periode_id, dibuat_oleh)
    select r.murid_id, v_per.school_id, r.kunci_nama, r.cara, v_per.id, auth.uid()
    from jsonb_to_recordset(p_baris) as r(murid_id uuid, kunci_nama text, cara text)
    on conflict (school_id, kunci_nama, murid_id) do nothing;
    get diagnostics v_jumlah = row_count;

  else -- 'periode_admin': tepat satu baris
    if jsonb_array_length(p_baris) <> 1 then
      raise exception 'nir:batch_tidak_sah';
    end if;
    insert into public.nir_periode_admin (periode_id, template, sumber, sidik_formula_hasil, validasi,
                                          ringkasan, identitas_keputusan, kelengkapan)
    select v_per.id, r.template, r.sumber, r.sidik_formula_hasil, r.validasi, r.ringkasan,
           coalesce(r.identitas_keputusan, '[]'::jsonb), r.kelengkapan
    from jsonb_to_recordset(p_baris) as r(template jsonb, sumber jsonb, sidik_formula_hasil jsonb, validasi jsonb,
                                         ringkasan jsonb, identitas_keputusan jsonb, kelengkapan jsonb)
    on conflict (periode_id) do update
      set template = excluded.template, sumber = excluded.sumber,
          sidik_formula_hasil = excluded.sidik_formula_hasil, validasi = excluded.validasi,
          ringkasan = excluded.ringkasan, identitas_keputusan = excluded.identitas_keputusan,
          kelengkapan = excluded.kelengkapan;
    v_jumlah := 1;
  end if;

  return jsonb_build_object('ok', true, 'jenis', p_jenis, 'jumlah', v_jumlah);
end $$;

-- Tutup upaya simpan: jumlah wajib cocok, sisa upaya lain dan murid yatim dibuang (C3), lalu
-- periode ditandai draf_lengkap.
create or replace function public.nir_tutup_draf(p_periode uuid, p_muat uuid, p_jumlah_kelas int, p_jumlah_siswa int)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_per    public.nir_periode%rowtype;
  v_kelas  int;
  v_siswa  int;
  v_yatim  int;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;

  select * into v_per from public.nir_periode where id = p_periode for update;
  if not found then
    raise exception 'nir:muat_kedaluwarsa';
  end if;
  if v_per.status <> 'draf' then
    raise exception 'nir:periode_sudah_terbit';
  end if;
  if v_per.muat_id is distinct from p_muat then
    raise exception 'nir:muat_kedaluwarsa';
  end if;

  select count(*) into v_kelas from public.nir_kelas where periode_id = p_periode and muat_id = p_muat;
  select count(*) into v_siswa from public.nir_siswa_periode where periode_id = p_periode and muat_id = p_muat;
  if v_kelas is distinct from p_jumlah_kelas or v_siswa is distinct from p_jumlah_siswa then
    raise exception 'nir:jumlah_tidak_cocok'
      using detail = jsonb_build_object('kelas', v_kelas, 'siswa', v_siswa,
                                        'harapan_kelas', p_jumlah_kelas, 'harapan_siswa', p_jumlah_siswa)::text;
  end if;

  if not exists (select 1 from public.nir_periode_admin where periode_id = p_periode) then
    raise exception 'nir:periode_admin_belum_ditulis';
  end if;

  delete from public.nir_siswa_periode where periode_id = p_periode and muat_id <> p_muat;
  delete from public.nir_kelas where periode_id = p_periode and muat_id <> p_muat;

  -- Murid yatim (tanpa baris nir_siswa_periode) dari upaya yang sudah diganti. Murid dari upaya
  -- yang masih berjalan di periode lain sekolah ini tidak tersentuh karena muat_id-nya masih
  -- muat_id periode itu. Alias ikut terhapus (cascade).
  delete from public.nir_murid m
  where m.school_id = v_per.school_id
    and not exists (select 1 from public.nir_siswa_periode sp where sp.murid_id = m.id)
    and (m.muat_id is null
         or m.muat_id not in (select p.muat_id from public.nir_periode p where p.muat_id is not null));
  get diagnostics v_yatim = row_count;

  update public.nir_periode
  set draf_lengkap = true, jumlah_kelas = v_kelas, jumlah_siswa = v_siswa
  where id = p_periode;

  return jsonb_build_object('ok', true, 'jumlah_kelas', v_kelas, 'jumlah_siswa', v_siswa,
                            'murid_yatim_dihapus', v_yatim);
end $$;

-- ── 5. Fungsi Admin Fammi: terbit ─────────────────────────────────────────────────────────

-- Daftar penghalang terbit {kode, rincian}. Internal: bukan SECURITY DEFINER, hanya dipanggil
-- nir_periksa_terbit dan nir_terbitkan (keduanya berjalan sebagai pemilik).
create or replace function public.nir_penghalang_terbit(p_periode uuid)
returns jsonb language plpgsql stable set search_path = '' as $$
declare
  v_per          public.nir_periode%rowtype;
  v_hasil        jsonb := '[]'::jsonb;
  v_tl           jsonb;
  v_jumlah_tahap int;
  v_daftar       jsonb;
  v_belum        jsonb;
  v_salah        jsonb;
begin
  select * into v_per from public.nir_periode where id = p_periode;
  if not found then
    return jsonb_build_array(jsonb_build_object('kode', 'periode_tidak_ada', 'rincian', null));
  end if;

  if not v_per.draf_lengkap then
    v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'draf_belum_lengkap', 'rincian', null));
  end if;

  if not exists (select 1 from public.school_modules sm
                 where sm.school_id = v_per.school_id and sm.modul = 'nir' and sm.aktif) then
    v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'modul_nonaktif', 'rincian', null));
  end if;

  if not exists (select 1 from public.nir_template t
                 where t.kode = v_per.template_kode and t.versi = v_per.template_versi and t.status = 'aktif') then
    v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'template_tidak_aktif', 'rincian', null));
  end if;

  select jsonb_agg(e.key order by e.key) into v_daftar
  from public.nir_periode_admin pa
  cross join lateral jsonb_each_text(case when jsonb_typeof(pa.sidik_formula_hasil) = 'object'
                                          then pa.sidik_formula_hasil else '{}'::jsonb end) e
  where pa.periode_id = p_periode and e.value = 'berubah';
  if v_daftar is not null then
    v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'sidik_berubah', 'rincian', v_daftar));
  end if;

  -- Aturan tindak lanjut dibaca dari salinan template utuh periode ini (cadangan: nir_template).
  -- Kunci yang hilang dianggap paling ketat (aktif dan wajib disetujui).
  select coalesce(pa.template, t.isi) -> 'tindak_lanjut' into v_tl
  from public.nir_periode p
  left join public.nir_periode_admin pa on pa.periode_id = p.id
  left join public.nir_template t on t.kode = p.template_kode and t.versi = p.template_versi
  where p.id = p_periode;

  -- CASE, bukan OR: Postgres tidak menjamin urutan evaluasi OR, jadi cast bisa jalan lebih dulu.
  -- CASE di dalam IF wajib dikurung: PL/pgSQL membaca syarat IF sampai THEN pertama di luar
  -- kurung, jadi THEN milik CASE akan memotong syaratnya (syntax error at end of input).
  if (case when jsonb_typeof(v_tl -> 'aktif') = 'boolean' then (v_tl ->> 'aktif')::boolean else true end) then
    v_jumlah_tahap := case when jsonb_typeof(v_tl -> 'jumlah_tahap') = 'number'
                           then (v_tl ->> 'jumlah_tahap')::numeric::int end;

    -- Butir bukan objek dilewati, bukan melempar galat seperti jsonb_to_recordset. Jalur tulis
    -- (nir_simpan_draf_batch) sudah menolak butir seperti itu, jadi ini hanya penjaga.
    with dipakai as (
      select distinct e.tl ->> 'indikator' as indikator, e.tl ->> 'kategori' as kategori
      from public.nir_siswa_periode sp
      cross join lateral jsonb_array_elements(case when jsonb_typeof(sp.data -> 'tindak_lanjut') = 'array'
                                                   then sp.data -> 'tindak_lanjut' else '[]'::jsonb end) as e(tl)
      where sp.periode_id = p_periode
        and jsonb_typeof(e.tl) = 'object'
    ),
    master as (
      select distinct on (t.indikator, t.kategori) t.indikator, t.kategori, t.tahap
      from public.nir_tindak_lanjut t
      where t.template_kode = v_per.template_kode
        and t.status = 'disetujui'
        and (t.school_id = v_per.school_id or t.school_id is null)
      order by t.indikator, t.kategori, (t.school_id is null)
    )
    select
      jsonb_agg(d.indikator || '|' || d.kategori order by d.indikator, d.kategori)
        filter (where m.indikator is null),
      jsonb_agg(d.indikator || '|' || d.kategori order by d.indikator, d.kategori)
        filter (where m.indikator is not null
                  and (v_jumlah_tahap is null or jsonb_array_length(m.tahap) <> v_jumlah_tahap))
    into v_belum, v_salah
    from dipakai d
    left join master m on m.indikator = d.indikator and m.kategori = d.kategori;

    if v_belum is not null
       and (case when jsonb_typeof(v_tl -> 'wajib_disetujui') = 'boolean'
                 then (v_tl ->> 'wajib_disetujui')::boolean else true end) then
      v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'tindak_lanjut_belum_disetujui', 'rincian', v_belum));
    end if;
    if v_salah is not null then
      v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'tindak_lanjut_tahap_salah', 'rincian', v_salah));
    end if;
  end if;

  -- D3: kelas tanpa akun wali kelas yang sah (ada di peta, peran WaliKelas, sekolah yang sama).
  select jsonb_agg(k.label order by k.urutan, k.label) into v_daftar
  from public.nir_kelas k
  join public.nir_sekolah s on s.school_id = k.school_id
  left join public.profiles pr
    on pr.id = case when (s.wali_kelas -> k.walas_kunci ->> 'profile_id')
                         ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                    then (s.wali_kelas -> k.walas_kunci ->> 'profile_id')::uuid end
   and pr.peran = 'WaliKelas'
   and pr.school_id = k.school_id
  where k.periode_id = p_periode and pr.id is null;
  if v_daftar is not null then
    v_hasil := v_hasil || jsonb_build_array(jsonb_build_object('kode', 'kelas_tanpa_akun', 'rincian', v_daftar));
  end if;

  return v_hasil;
end $$;

-- {boleh, penghalang, walas: [{kelas_id, label, wali_kelas_nama, walas_kunci, profile_id, username, perlu_akun}]}.
-- username dari peta akun bila sudah ada, null bila belum (usulan username dibuat CMS).
create or replace function public.nir_periksa_terbit(p_periode uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_pg    jsonb;
  v_walas jsonb;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if not exists (select 1 from public.nir_periode where id = p_periode) then
    raise exception 'nir:periode_tidak_ada';
  end if;

  v_pg := public.nir_penghalang_terbit(p_periode);

  select coalesce(jsonb_agg(jsonb_build_object(
           'kelas_id', k.id,
           'label', k.label,
           'wali_kelas_nama', k.wali_kelas_nama,
           'walas_kunci', k.walas_kunci,
           'profile_id', pr.id,
           'username', s.wali_kelas -> k.walas_kunci ->> 'username',
           'perlu_akun', pr.id is null)
         order by k.urutan, k.label), '[]'::jsonb)
    into v_walas
  from public.nir_kelas k
  join public.nir_sekolah s on s.school_id = k.school_id
  left join public.profiles pr
    on pr.id = case when (s.wali_kelas -> k.walas_kunci ->> 'profile_id')
                         ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
                    then (s.wali_kelas -> k.walas_kunci ->> 'profile_id')::uuid end
   and pr.peran = 'WaliKelas'
   and pr.school_id = k.school_id
  where k.periode_id = p_periode;

  return jsonb_build_object('boleh', jsonb_array_length(v_pg) = 0, 'penghalang', v_pg, 'walas', v_walas);
end $$;

-- Gabungkan akun wali kelas ke peta nir_sekolah.wali_kelas (kunci walas_kunci). Setiap akun wajib
-- WaliKelas di sekolah itu dengan username yang sama (D4).
create or replace function public.nir_ikat_walas(p_school text, p_walas jsonb)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_salah  text;
  v_tambah jsonb;
  v_jumlah int;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if jsonb_typeof(p_walas) is distinct from 'array' then
    raise exception 'nir:batch_tidak_sah';
  end if;
  if jsonb_array_length(p_walas) not between 1 and 200 then
    raise exception 'nir:batch_tidak_sah';
  end if;
  if exists (select 1 from jsonb_array_elements(p_walas) b where jsonb_typeof(b) <> 'object') then
    raise exception 'nir:batch_tidak_sah';
  end if;
  if not exists (select 1 from public.nir_sekolah where school_id = p_school) then
    raise exception 'nir:sekolah_tidak_ada';
  end if;

  select string_agg(coalesce(nullif(trim(r.username), ''), '(kosong)'), ', ') into v_salah
  from jsonb_to_recordset(p_walas) as r(walas_kunci text, nama text, username text, profile_id text)
  where coalesce(trim(r.walas_kunci), '') = ''
     or case when r.profile_id ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
             then not exists (select 1 from public.profiles pr
                              where pr.id = r.profile_id::uuid
                                and pr.peran = 'WaliKelas'
                                and pr.school_id = p_school
                                and pr.username = r.username)
             else true end;
  if v_salah is not null then
    raise exception 'nir:akun_tidak_sah' using detail = v_salah;
  end if;

  select jsonb_object_agg(r.walas_kunci,
                          jsonb_build_object('nama', r.nama, 'username', r.username, 'profile_id', lower(r.profile_id))),
         count(distinct r.walas_kunci)
    into v_tambah, v_jumlah
  from jsonb_to_recordset(p_walas) as r(walas_kunci text, nama text, username text, profile_id text);

  update public.nir_sekolah
  set wali_kelas = wali_kelas || v_tambah
  where school_id = p_school;

  return jsonb_build_object('ok', true, 'jumlah', v_jumlah);
end $$;

-- Terbitkan periode, atomik: pemeriksaan, pengikatan wali kelas, pemeriksaan token, status.
-- Memanggil lagi pada periode yang sudah terbit tidak mengubah apa pun.
create or replace function public.nir_terbitkan(p_periode uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_per    public.nir_periode%rowtype;
  v_pg     jsonb;
  v_kelas  int;
  v_siswa  int;
  v_token  int;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;

  select * into v_per from public.nir_periode where id = p_periode for update;
  if not found then
    raise exception 'nir:periode_tidak_ada';
  end if;
  if v_per.status = 'terbit' then
    return jsonb_build_object('ok', true, 'sudah_terbit', true);
  end if;

  v_pg := public.nir_penghalang_terbit(p_periode);
  if jsonb_array_length(v_pg) > 0 then
    raise exception 'nir:terhalang' using detail = v_pg::text;
  end if;

  perform set_config('nir.sedang_terbit', '1', true);

  update public.nir_kelas k
  set walas_profile_id = (s.wali_kelas -> k.walas_kunci ->> 'profile_id')::uuid
  from public.nir_sekolah s
  where s.school_id = k.school_id and k.periode_id = p_periode;
  get diagnostics v_kelas = row_count;

  -- Seharusnya nol baris; dihitung sebagai penjaga.
  update public.nir_murid m
  set token = public.nir_token_baru(), token_dibuat_pada = now()
  where m.id in (select sp.murid_id from public.nir_siswa_periode sp where sp.periode_id = p_periode)
    and (m.token is null or m.token !~ '^[A-Za-z0-9_-]{22}$');
  get diagnostics v_token = row_count;

  update public.nir_periode
  set status = 'terbit', terbit_pada = now(), terbit_oleh = auth.uid()
  where id = p_periode;

  perform set_config('nir.sedang_terbit', '', true);

  select count(*) into v_siswa from public.nir_siswa_periode where periode_id = p_periode;

  insert into public.nir_akses_log (jenis, school_id, periode_id, pelaku)
  values ('terbit', v_per.school_id, p_periode, auth.uid());

  return jsonb_build_object('ok', true, 'jumlah_kelas', v_kelas, 'jumlah_siswa', v_siswa,
                            'token_diperbaiki', v_token);
end $$;

-- Tarik terbit untuk koreksi: terbit -> draf. Selama ditarik, periode hilang dari rapor web dan
-- dashboard; token tidak berubah.
create or replace function public.nir_tarik_terbit(p_periode uuid)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_per public.nir_periode%rowtype;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;

  select * into v_per from public.nir_periode where id = p_periode for update;
  if not found then
    raise exception 'nir:periode_tidak_ada';
  end if;
  if v_per.status <> 'terbit' then
    return jsonb_build_object('ok', true, 'sudah_draf', true);
  end if;

  update public.nir_periode
  set status = 'draf', terbit_pada = null, terbit_oleh = null
  where id = p_periode;

  insert into public.nir_akses_log (jenis, school_id, periode_id, pelaku)
  values ('tarik_terbit', v_per.school_id, p_periode, auth.uid());

  return jsonb_build_object('ok', true);
end $$;

-- ── 6. Fungsi Admin Fammi: murid dan master tindak lanjut ─────────────────────────────────

-- Nonaktifkan murid lulus/pindah, atau aktifkan lagi. Murid nonaktif tidak tampil lewat token apa pun (K04).
create or replace function public.nir_atur_murid_aktif(p_murid uuid, p_aktif boolean, p_alasan text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_school text;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if p_aktif is null then
    raise exception 'nir:masukan_tidak_sah';
  end if;
  if not p_aktif and (p_alasan is null or p_alasan not in ('lulus', 'pindah', 'lainnya')) then
    raise exception 'nir:alasan_tidak_sah';
  end if;

  update public.nir_murid
  set aktif = p_aktif,
      nonaktif_alasan = case when p_aktif then null else p_alasan end,
      nonaktif_pada = case when p_aktif then null else now() end
  where id = p_murid
  returning school_id into v_school;
  if v_school is null then
    raise exception 'nir:murid_tidak_ada';
  end if;

  insert into public.nir_akses_log (jenis, school_id, murid_id, pelaku)
  values (case when p_aktif then 'murid_aktif' else 'murid_nonaktif' end, v_school, p_murid, auth.uid());

  return jsonb_build_object('ok', true, 'aktif', p_aktif);
end $$;

-- Setujui master: baris disetujui lain dengan kunci sama menjadi 'diganti', lalu baris ini
-- disetujui. Urutan versi naik, jadi bila dua versi menunggu disetujui bersama, versi tertinggi
-- yang tayang. Hanya baris menunggu yang diproses; sisanya dilewati.
create or replace function public.nir_setujui_tindak_lanjut(p_ids uuid[])
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_baris  public.nir_tindak_lanjut%rowtype;
  v_jumlah int := 0;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if p_ids is null or cardinality(p_ids) not between 1 and 500 then
    raise exception 'nir:batch_tidak_sah';
  end if;

  for v_baris in
    select * from public.nir_tindak_lanjut
    where id = any (p_ids) and status = 'menunggu_persetujuan'
    order by versi, dibuat_pada
    for update
  loop
    update public.nir_tindak_lanjut
    set status = 'diganti', diganti_pada = now()
    where template_kode = v_baris.template_kode
      and school_id is not distinct from v_baris.school_id
      and indikator = v_baris.indikator
      and kategori = v_baris.kategori
      and status = 'disetujui'
      and id <> v_baris.id;

    update public.nir_tindak_lanjut
    set status = 'disetujui', ditinjau_oleh = auth.uid(), ditinjau_pada = now()
    where id = v_baris.id;

    v_jumlah := v_jumlah + 1;
  end loop;

  return jsonb_build_object('ok', true, 'jumlah', v_jumlah, 'dilewati', cardinality(p_ids) - v_jumlah);
end $$;

create or replace function public.nir_tolak_tindak_lanjut(p_ids uuid[], p_catatan text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare
  v_jumlah int;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if p_ids is null or cardinality(p_ids) not between 1 and 500 then
    raise exception 'nir:batch_tidak_sah';
  end if;
  if p_catatan is not null and length(p_catatan) > 1000 then
    raise exception 'nir:catatan_terlalu_panjang';
  end if;

  update public.nir_tindak_lanjut
  set status = 'ditolak', catatan_peninjau = nullif(trim(coalesce(p_catatan, '')), ''),
      ditinjau_oleh = auth.uid(), ditinjau_pada = now()
  where id = any (p_ids) and status = 'menunggu_persetujuan';
  get diagnostics v_jumlah = row_count;

  return jsonb_build_object('ok', true, 'jumlah', v_jumlah, 'dilewati', cardinality(p_ids) - v_jumlah);
end $$;

-- Kolom tinjauan master tindak lanjut (catatan_peninjau, dibuat_oleh, ditinjau_oleh) untuk layar
-- persetujuan CMS. Kolom ini tidak di-grant ke authenticated (K17), jadi hanya terbaca lewat sini.
-- {ok, baris: [{id, catatan_peninjau, dibuat_oleh, ditinjau_oleh}]}; id yang tidak ada dilewati.
create or replace function public.nir_tindak_lanjut_tinjauan(p_ids uuid[])
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_baris jsonb;
begin
  if not public.nir_boleh_kelola() then
    raise exception 'nir:bukan_admin';
  end if;
  if p_ids is null or cardinality(p_ids) not between 1 and 500 then
    raise exception 'nir:batch_tidak_sah';
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', t.id,
           'catatan_peninjau', t.catatan_peninjau,
           'dibuat_oleh', t.dibuat_oleh,
           'ditinjau_oleh', t.ditinjau_oleh)
         order by t.id), '[]'::jsonb)
    into v_baris
  from public.nir_tindak_lanjut t
  where t.id = any (p_ids);

  return jsonb_build_object('ok', true, 'baris', v_baris);
end $$;

-- ── 7. Hak jalankan fungsi admin ──────────────────────────────────────────────────────────
-- Pemeriksaan Admin Fammi ada di baris awal setiap fungsi (nir_boleh_kelola).
revoke all on function public.nir_penghalang_terbit(uuid) from public, anon, authenticated;

revoke all on function public.nir_mulai_draf(text, text, date, text, int, jsonb, jsonb) from public, anon;
revoke all on function public.nir_simpan_draf_batch(uuid, text, jsonb) from public, anon;
revoke all on function public.nir_tutup_draf(uuid, uuid, int, int) from public, anon;
revoke all on function public.nir_periksa_terbit(uuid) from public, anon;
revoke all on function public.nir_ikat_walas(text, jsonb) from public, anon;
revoke all on function public.nir_terbitkan(uuid) from public, anon;
revoke all on function public.nir_tarik_terbit(uuid) from public, anon;
revoke all on function public.nir_atur_murid_aktif(uuid, boolean, text) from public, anon;
revoke all on function public.nir_setujui_tindak_lanjut(uuid[]) from public, anon;
revoke all on function public.nir_tolak_tindak_lanjut(uuid[], text) from public, anon;
revoke all on function public.nir_tindak_lanjut_tinjauan(uuid[]) from public, anon;

grant execute on function public.nir_mulai_draf(text, text, date, text, int, jsonb, jsonb) to authenticated;
grant execute on function public.nir_simpan_draf_batch(uuid, text, jsonb) to authenticated;
grant execute on function public.nir_tutup_draf(uuid, uuid, int, int) to authenticated;
grant execute on function public.nir_periksa_terbit(uuid) to authenticated;
grant execute on function public.nir_ikat_walas(text, jsonb) to authenticated;
grant execute on function public.nir_terbitkan(uuid) to authenticated;
grant execute on function public.nir_tarik_terbit(uuid) to authenticated;
grant execute on function public.nir_atur_murid_aktif(uuid, boolean, text) to authenticated;
grant execute on function public.nir_setujui_tindak_lanjut(uuid[]) to authenticated;
grant execute on function public.nir_tolak_tindak_lanjut(uuid[], text) to authenticated;
grant execute on function public.nir_tindak_lanjut_tinjauan(uuid[]) to authenticated;
