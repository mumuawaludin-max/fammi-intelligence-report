// Menyusun SQL seed setup pertama SMA Telkom Bandung untuk SQL Editor Supabase (runbook 7b).
//
//   npm run nir:seed-sql                       (kode akun wali kelas bawaan: telkombdg)
//   npm run nir:seed-sql -- --kode-akun abc12  (bila sekolah sudah memakai kode akun lain)
//   npm run nir:seed-sql -- --batas-kb 200      (berkas siswa lebih kecil bila editor SQL menolak)
//   npm run nir:seed-sql -- --tanpa-gelar       (buang gelar wali kelas dan kepala sekolah)
//
// Gelar wali kelas dan kepala sekolah dipertahankan bawaannya; --tanpa-gelar membuang bagian sesudah
// koma ("S.Pd.", "M.Pd.") dan gelar depan ("Hj.", "Dr."), dan mencatat pilihan itu di isian bawaan
// sekolah supaya CMS ikut membuang gelar saat sheet berikutnya dibaca (pemilik produk 2026-12-17). Berkas
// 05-perbarui-nama-draf.sql membawa nama yang sama ke draf yang sudah tertanam, tanpa mengulang
// 02 sampai 04.
//
// Bahan: bundle lokal web/nir-data-lokal/2_data_masukan (sama dengan nir:hitung). Keluaran di
// web/nir-data-lokal/seed/ (gitignored, berisi nama siswa): 01-setup.sql, 02-draf-mulai.sql,
// 03-siswa-<n>-dari-<m>.sql, 04-tutup-draf.sql, dijalankan berurutan.
//
// Seed menggantikan langkah 1 sampai 9 runbook bagian 7 dan berhenti di periode Draf yang lengkap.
// Akun wali kelas, PIN, pengikatan, dan Terbitkan tetap lewat CMS (tombol Terbitkan di daftar
// periode): PIN acak 6 angka hanya muncul sekali di Excel unduhan CMS dan tidak pernah tertulis di
// berkas SQL, dan V5 runbook dijalankan sebelum terbit.
//
// SQL memanggil fungsi database yang sama dengan CMS (nir_mulai_draf, nir_simpan_draf_batch,
// nir_tutup_draf, nir_setujui_tindak_lanjut) atas nama satu akun Admin Fammi lewat
// request.jwt.claims, jadi seluruh pemeriksaan di database tetap berlaku. Satu-satunya tulisan
// langsung ke tabel adalah yang di CMS juga tulisan tabel lewat RLS: school_modules, nir_template,
// nir_sekolah, dan baris baru nir_tindak_lanjut (berstatus menunggu, lalu disetujui lewat fungsi).

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { bangunDataset } from "../../src/pages/nir/lib/dataset.js";
import { cocokkanIdentitas, terapkanKeputusan } from "../../src/pages/nir/lib/identitas.js";
import { daftarIndikator, templateTampil, tingkatTindakLanjut, validasiTemplate } from "../../src/pages/nir/lib/template.js";
import { hapusGelar } from "../../src/pages/nir/lib/teks.js";
import { siapkanTulis } from "../../src/pages/nir/lib/tulis.js";

export const KODE_AKUN_BAWAAN = "telkombdg";
export const KODE_PERIODE = "2026-11";
export const LABEL_PERIODE = "November 2026";
/** Batas ukuran satu berkas siswa. Editor SQL Supabase menolak kueri sekitar 1 MB ke atas ("Query is
 * too large to be run via the SQL Editor"); 290 KB terbukti lolos. */
export const BATAS_BERKAS = 250_000;
/** Baris per panggilan nir_simpan_draf_batch (fungsi menerima 1 sampai 500). */
const UKURAN_BATCH = 200;

/** Literal teks SQL dengan dollar quoting bertanda unik, aman untuk teks berisi kutip. */
export function literal(teks) {
  let tag = "nir";
  while (teks.includes(`$${tag}$`)) tag += "_";
  return `$${tag}$${teks}$${tag}$`;
}

export { hapusGelar };

/** Kelengkapan dengan nama wali kelas dan kepala sekolah tanpa gelar. */
export function kelengkapanTanpaGelar(k) {
  return {
    ...k,
    periode: { ...k.periode, kepala_sekolah: hapusGelar(k.periode?.kepala_sekolah ?? "") },
    kelas: (k.kelas ?? []).map((x) => ({ ...x, wali_kelas: hapusGelar(x.wali_kelas ?? "") })),
  };
}

const json = (nilai) => `${literal(JSON.stringify(nilai))}::jsonb`;
const teksSql = (s) => `'${String(s).replace(/'/g, "''")}'`;

/**
 * Bangun semua bahan seed dari sumber bundle. Melempar galat bila ada yang akan ditolak CMS:
 * template tidak valid, dataset bergalat, antrean identitas tidak kosong, master tindak lanjut
 * bergalat, jumlah tahap salah, atau kunci tindak lanjut terpakai yang tidak ada di master.
 * @param {{ template: object, sumber: object, master: {baris: object[], galat: object[]},
 *   galatKelengkapan?: object[], sekolahNama: string, label?: string, buatId?: () => string,
 *   tanpaGelar?: boolean }} m
 */
export function siapkanSeed({ template, sumber, master, galatKelengkapan = [], sekolahNama, label = LABEL_PERIODE, buatId, tanpaGelar = false }) {
  const vt = validasiTemplate(template);
  if (vt.galat.length) throw new Error(`Template tidak valid: ${vt.galat.map((g) => g.kode).join(", ")}`);
  if (galatKelengkapan.length) throw new Error(`Sheet kelengkapan bergalat: ${galatKelengkapan.map((g) => g.pesan ?? g.kode).join("; ")}`);
  if (master.galat.length) throw new Error(`Master tindak lanjut bergalat: ${master.galat.map((g) => g.pesan ?? g.kode).join("; ")}`);

  const dasar = tanpaGelar ? kelengkapanTanpaGelar(sumber.kelengkapan) : sumber.kelengkapan;
  const kelengkapan = { ...dasar, periode: { ...dasar.periode, label } };
  const dataset = bangunDataset({ ...sumber, kelengkapan }, template, { sekolah_nama: sekolahNama });
  if (dataset.validasi.galat.length) {
    throw new Error(`Dataset punya ${dataset.validasi.galat.length} galat: ${[...new Set(dataset.validasi.galat.map((g) => g.kode))].join(", ")}`);
  }

  // Periode pertama sekolah: registri kosong, jadi semua siswa menjadi murid baru.
  const urutan = template.sumber?.jenjang?.urutan;
  const cocok = cocokkanIdentitas(dataset.siswa, { ada_periode_terbit: false, murid: [], alias: [] },
    { urutan_jenjang: Array.isArray(urutan) ? urutan : "alami" });
  // Registri kosong: antrean hanya bisa berisi nama kembar di dataset ini (siswa bernama sama di
  // dua kelas), tanpa calon murid lama. Mereka anak yang berbeda, jadi masing-masing murid baru,
  // sama dengan "Jadikan siswa baru" di CMS. Antrean jenis lain tetap menghentikan seed.
  const kembar = cocok.antrian.filter((a) => !a.usulan.length && a.alasan.includes("lebih_dari_satu_calon"));
  if (cocok.antrian.length !== kembar.length) throw new Error(`${cocok.antrian.length - kembar.length} siswa perlu konfirmasi identitas; pakai CMS.`);
  const keputusan = terapkanKeputusan(cocok, kembar.map((a) => ({ kunci_sumber: a.kunci_sumber, murid_id: null })), buatId);
  if (keputusan.sisa_antrian || keputusan.ditolak?.length) throw new Error("Keputusan identitas nama kembar tidak diterima; pakai CMS.");
  const tulis = siapkanTulis(dataset, keputusan, { kelengkapan, ...(buatId ? { buatId } : {}) });
  for (const s of tulis.siswa_periode) {
    if (!s.data?.kelas_kunci) throw new Error("Baris siswa tanpa kelas_kunci di data.");
  }

  // Master: hanya kunci indikator x kategori tindak lanjut milik template (sama dengan CMS):
  // tingkat perlu perhatian, atau semua tingkat bernilai bila tindak_lanjut.untuk = "semua".
  const kategori = tingkatTindakLanjut(template);
  const sah = new Set(daftarIndikator(template).flatMap((i) => kategori.map((t) => `${i.kode}|${t.kode}`)));
  const tahap = template.tindak_lanjut?.jumlah_tahap ?? 1;
  const masterSah = master.baris.filter((b) => sah.has(`${b.indikator}|${b.kategori}`))
    .map((b) => ({ indikator: b.indikator, kategori: b.kategori, tahap: b.tahap }));
  const tahapSalah = masterSah.filter((b) => b.tahap.length !== tahap);
  if (tahapSalah.length) throw new Error(`${tahapSalah.length} baris master jumlah tahapnya bukan ${tahap}.`);
  const adaMaster = new Set(masterSah.map((b) => `${b.indikator}|${b.kategori}`));
  const tanpaMaster = (dataset.periode.kunci_tindak_lanjut_terpakai ?? []).filter((k) => !adaMaster.has(k));
  if (tanpaMaster.length) throw new Error(`Kunci tindak lanjut tanpa master: ${tanpaMaster.join(", ")}`);

  return {
    template, kelengkapan, dataset, tulis, master: masterSah, tanpaGelar,
    dilewati: master.baris.length - masterSah.length,
  };
}

// Blok PL/pgSQL yang dipakai berkas 02 sampai 04: temukan sekolah lewat kode akun, Admin Fammi
// lewat pembuat template (atau satu-satunya Admin Fammi), lalu pasang klaim JWT-nya.
// riwayat: { tanggalAcuan } untuk bulan lalu yang ditanam sesudah sekolah punya periode terbit (tren
// perkembangan, 2026-12-18). Penjaga "belum ada periode terbit" diganti: wajib ada periode terbit
// template yang sama yang LEBIH BARU, sehingga bulan riwayat tidak pernah menjadi periode terbaru.
function blokPelaku(kodeAkun, template, riwayat = null) {
  const penjagaTerbit = riwayat
    ? `  if not exists (select 1 from public.nir_periode p where p.school_id = v_school and p.status = 'terbit'
                 and p.template_kode = ${teksSql(template.kode)} and p.tanggal_acuan > ${teksSql(riwayat.tanggalAcuan)}::date) then
    raise exception 'Mode riwayat hanya untuk bulan sebelum periode terbit terbaru template %. Untuk bulan baru, pakai seed biasa atau CMS.', ${teksSql(template.kode)};
  end if;`
    : `  if exists (select 1 from public.nir_periode p where p.school_id = v_school and p.status = 'terbit') then
    raise exception 'Sekolah ini sudah punya periode terbit. Periode berikutnya lewat CMS (pencocokan identitas murid).';
  end if;`;
  return `  select s.school_id into v_school from public.nir_sekolah s where s.kode_akun = ${teksSql(kodeAkun)};
  if v_school is null then
    raise exception 'Pengaturan sekolah dengan kode akun % belum ada. Jalankan 01-setup.sql dulu.', ${teksSql(kodeAkun)};
  end if;
  select p.id into v_admin
  from public.nir_template t join public.profiles p on p.id = t.dibuat_oleh and p.peran = 'AdminFammi'
  where t.kode = ${teksSql(template.kode)} and t.versi = ${Number(template.versi)};
  if v_admin is null then
    select (array_agg(p.id))[1] into v_admin from public.profiles p where p.peran = 'AdminFammi' having count(*) = 1;
  end if;
  if v_admin is null then
    raise exception 'Akun Admin Fammi untuk menjalankan seed tidak bisa ditentukan. Jalankan 01-setup.sql dengan p_admin_username terisi.';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  if not public.nir_boleh_kelola() then
    raise exception 'Akun Admin Fammi tidak terbaca lewat auth.uid().';
  end if;
${penjagaTerbit}`;
}

function blokPeriodeDraf(kode) {
  return `  select p.id, p.muat_id into v_periode, v_muat
  from public.nir_periode p where p.school_id = v_school and p.kode = ${teksSql(kode)} and p.status = 'draf';
  if v_periode is null or v_muat is null then
    raise exception 'Draf periode % belum dimulai. Jalankan 02-draf-mulai.sql dulu.', ${teksSql(kode)};
  end if;`;
}

function kepala(judul, langkah, tanggal, sekolah = "SMA Telkom Bandung") {
  return `-- NIR seed ${sekolah}: ${judul}
-- Dibuat npm run nir:seed-sql pada ${tanggal}. BERISI DATA SISWA: jangan di-commit, jangan dibagikan,
-- hapus sesudah dijalankan. Urutan: 01-setup, 02-draf-mulai, 03-siswa-* (semua, berurutan), 04-tutup-draf.
-- ${langkah}
`;
}

/**
 * Susun berkas SQL seed.
 * @param {ReturnType<typeof siapkanSeed>} bahan
 * `kelasBawaan`: kelas isian bawaan sekolah bila berbeda dari kelas seed ini (sekolah dua rubrik
 * menyimpan kelas kedua rubrik). `aturTemplateBawaan: false`: template sekolah yang sudah tersimpan
 * tidak diganti (rubrik kedua), template seed tetap dipasang dan dipakai periodenya.
 * @param {{ sekolahNama: string, kodeAkun?: string, kode?: string, tanggal?: string, batasBerkas?: number,
 *   kelasBawaan?: Array<{kunci: string, label: string, wali_kelas: string}>, aturTemplateBawaan?: boolean }} o
 * @returns {Array<{ nama: string, isi: string }>}
 */
export function susunSeed(bahan, { sekolahNama, kodeAkun = KODE_AKUN_BAWAAN, kode = KODE_PERIODE, tanggal = new Date().toISOString().slice(0, 10), batasBerkas = BATAS_BERKAS, kelasBawaan: kelasBawaanLain = null, aturTemplateBawaan = true, riwayat = false }) {
  if (!/^[a-z0-9]{2,12}$/.test(kodeAkun)) throw new Error("Kode akun wali kelas wajib 2 sampai 12 huruf kecil atau angka.");
  if (!/^[0-9]{4}-[0-9]{2}(-[a-z0-9]+)?$/.test(kode)) throw new Error("Kode periode wajib TTTT-BB, boleh berakhiran -abc.");
  const { template, kelengkapan, tulis, master, dataset } = bahan;
  const tanggalAcuan = `${kode.slice(0, 7)}-01`;
  // Mode riwayat: tanpa 01-setup (template, sekolah, dan master sudah ada dari periode terbit), dan
  // semua siswa wajib sudah tercatat sebagai murid supaya tautan orang tua tetap satu.
  const pelaku = riwayat ? { tanggalAcuan } : null;
  const p = dataset.periode;
  const kelasBawaan = (kelasBawaanLain ?? kelengkapan.kelas).map((k) => ({ kunci: k.kunci, label: k.label, wali_kelas: k.wali_kelas }));
  const kepalaSeed = (judul, langkah) => kepala(judul, langkah, tanggal, sekolahNama);
  const bawaan = {
    periode: { tempat: kelengkapan.periode.tempat, tanggal: kelengkapan.periode.tanggal, kepala_sekolah: kelengkapan.periode.kepala_sekolah },
    kelas: kelasBawaan,
    ...(bahan.tanpaGelar ? { tanpa_gelar: true } : {}),
  };
  const berkas = [];

  if (!riwayat) berkas.push({ nama: "01-setup.sql", isi: `${kepalaSeed("modul, template, pengaturan sekolah, master tindak lanjut", "Aman dijalankan ulang. Isi p_admin_username atau p_school_id hanya bila pesan galat memintanya.")}
do $seed$
declare
  p_admin_username text := '';
  p_school_id      text := '';
  v_admin    uuid;
  v_school   text;
  v_jumlah   int;
  v_lama     public.nir_template%rowtype;
  v_akun     text;
  v_template jsonb := ${json(template)};
  v_bawaan   jsonb := ${json(bawaan)};
  v_master   jsonb := ${json(master)};
  v_ids      uuid[] := '{}';
  v_id       uuid;
  r          record;
  v_akhir    public.nir_tindak_lanjut%rowtype;
  i          int;
begin
  if to_regprocedure('public.nir_tutup_draf(uuid,uuid,integer,integer)') is null
     or to_regprocedure('public.nir_setujui_tindak_lanjut(uuid[])') is null then
    raise exception 'Migration NIR belum lengkap. Jalankan 20261216100000, 20261216110000, 20261216120000 dulu.';
  end if;

  -- Admin Fammi yang tercatat sebagai pembuat template dan peninjau master tindak lanjut.
  if p_admin_username <> '' then
    select id into v_admin from public.profiles where username = p_admin_username and peran = 'AdminFammi';
    if v_admin is null then
      raise exception 'Akun Admin Fammi dengan username % tidak ada.', p_admin_username;
    end if;
  else
    select count(*) into v_jumlah from public.profiles where peran = 'AdminFammi';
    if v_jumlah <> 1 then
      raise exception 'Ada % akun Admin Fammi. Isi p_admin_username di baris atas berkas ini dengan username Anda.', v_jumlah;
    end if;
    select id into v_admin from public.profiles where peran = 'AdminFammi';
  end if;
  perform set_config('request.jwt.claims', json_build_object('sub', v_admin, 'role', 'authenticated')::text, true);
  if not public.nir_boleh_kelola() then
    raise exception 'Akun Admin Fammi tidak terbaca lewat auth.uid().';
  end if;

  -- Sekolah.
  if p_school_id <> '' then
    select id into v_school from public.schools where id = p_school_id;
    if v_school is null then
      raise exception 'Sekolah dengan id % tidak ada.', p_school_id;
    end if;
  else
    select count(*) into v_jumlah from public.schools where lower(trim(nama)) = lower(${teksSql(sekolahNama)});
    if v_jumlah <> 1 then
      raise exception 'Ada % sekolah bernama ${sekolahNama.replace(/'/g, "''")}. Isi p_school_id di baris atas berkas ini (lihat Admin CMS > Sekolah & Modul).', v_jumlah;
    end if;
    select id into v_school from public.schools where lower(trim(nama)) = lower(${teksSql(sekolahNama)});
  end if;
  if exists (select 1 from public.nir_periode where school_id = v_school and status = 'terbit') then
    raise exception 'Sekolah ini sudah punya periode terbit. Seed hanya untuk setup pertama; lanjutkan lewat CMS.';
  end if;
  select kode_akun into v_akun from public.nir_sekolah where school_id = v_school;
  if v_akun is not null and v_akun <> ${teksSql(kodeAkun)} then
    raise exception 'Sekolah ini sudah memakai kode akun %. Buat ulang seed dengan: npm run nir:seed-sql -- --kode-akun %', v_akun, v_akun;
  end if;
  if exists (select 1 from public.nir_sekolah where kode_akun = ${teksSql(kodeAkun)} and school_id <> v_school) then
    raise exception 'Kode akun % sudah dipakai sekolah lain. Buat ulang seed dengan --kode-akun lain.', ${teksSql(kodeAkun)};
  end if;

  -- Langkah 1: modul aktif.
  insert into public.school_modules (school_id, modul, aktif) values (v_school, 'nir', true)
  on conflict (school_id, modul) do update set aktif = true;

  -- Langkah 2 dan 3: template aktif. Template yang sudah ada tidak pernah ditimpa.
  select * into v_lama from public.nir_template where kode = v_template ->> 'kode' and versi = (v_template ->> 'versi')::int;
  if v_lama.id is null then
    insert into public.nir_template (kode, versi, nama, status, isi, dibuat_oleh)
    values (v_template ->> 'kode', (v_template ->> 'versi')::int, v_template ->> 'nama', 'aktif', v_template, v_admin);
  elsif v_lama.isi is distinct from v_template then
    raise exception 'Template % versi % sudah ada dengan isi berbeda. Seed tidak menimpanya. Untuk seed paket, buat ulang dengan --versi-template %.',
      v_lama.kode, v_lama.versi, (select max(t.versi) + 1 from public.nir_template t where t.kode = v_lama.kode);
  elsif v_lama.status <> 'aktif' then
    update public.nir_template set status = 'aktif' where id = v_lama.id;
  end if;

  -- Langkah 4: pengaturan sekolah. Kode akun dan nama tampil yang sudah tersimpan dipertahankan.
  insert into public.nir_sekolah (school_id, template_kode, template_versi, kode_akun, identitas, kelengkapan_bawaan)
  values (v_school, v_template ->> 'kode', (v_template ->> 'versi')::int, ${teksSql(kodeAkun)},
          jsonb_build_object('nama_tampil', ${teksSql(sekolahNama)}), v_bawaan)
  on conflict (school_id) do update
    set ${aturTemplateBawaan ? "template_kode = excluded.template_kode, template_versi = excluded.template_versi,\n        " : ""}kelengkapan_bawaan = excluded.kelengkapan_bawaan;

  -- Langkah 5: master tindak lanjut khusus sekolah ini. Kunci baru atau berubah ditulis sebagai
  -- versi baru lalu disetujui lewat nir_setujui_tindak_lanjut (keputusan A4a: isi berkas sekolah
  -- sudah ditinjau pemilik produk). Kunci yang teksnya sama dengan versi terakhir dilewati.
  for r in select * from jsonb_to_recordset(v_master) as x(indikator text, kategori text, tahap jsonb) loop
    v_akhir := null;
    select * into v_akhir from public.nir_tindak_lanjut t
    where t.template_kode = v_template ->> 'kode' and t.school_id = v_school
      and t.indikator = r.indikator and t.kategori = r.kategori
    order by t.versi desc limit 1;
    if v_akhir.id is not null and v_akhir.tahap = r.tahap and v_akhir.status <> 'ditolak' then
      if v_akhir.status = 'menunggu_persetujuan' then
        v_ids := v_ids || v_akhir.id;
      end if;
      continue;
    end if;
    insert into public.nir_tindak_lanjut (template_kode, school_id, indikator, kategori, versi, tahap, sumber, dibuat_oleh)
    values (v_template ->> 'kode', v_school, r.indikator, r.kategori, coalesce(v_akhir.versi, 0) + 1, r.tahap, 'xlsx', v_admin)
    returning id into v_id;
    v_ids := v_ids || v_id;
  end loop;
  i := 1;
  while i <= coalesce(cardinality(v_ids), 0) loop
    perform public.nir_setujui_tindak_lanjut(v_ids[i : i + 499]);
    i := i + 500;
  end loop;
end $seed$;

-- Hasil: modul aktif, template aktif, ${master.length} kunci master disetujui${bahan.dilewati ? ` (${bahan.dilewati} baris sheet bukan kunci template, dilewati)` : ""}.
select s.school_id, s.kode_akun, t.status as status_template,
       (select count(*) from public.school_modules m where m.school_id = s.school_id and m.modul = 'nir' and m.aktif) as modul_aktif,
       (select count(*) from public.nir_tindak_lanjut x where x.template_kode = t.kode and x.school_id = s.school_id and x.status = 'disetujui') as master_disetujui,
       (select count(*) from public.nir_tindak_lanjut x where x.template_kode = t.kode and x.school_id = s.school_id and x.status = 'menunggu_persetujuan') as master_menunggu,
       (select sc.logo_url is not null from public.schools sc where sc.id = s.school_id) as ada_logo
from public.nir_sekolah s join public.nir_template t on t.kode = ${teksSql(template.kode)} and t.versi = ${Number(template.versi)}
where s.kode_akun = ${teksSql(kodeAkun)};
` });

  const muridBaru = tulis.murid_baru;
  const kunciMurid = new Map(muridBaru.map((m) => [m.id, m.kunci_nama]));
  const [periodeAdmin] = tulis.periode_admin;
  berkas.push({ nama: "02-draf-mulai.sql", isi: `${kepalaSeed(`mulai draf ${p.label ?? LABEL_PERIODE}: kelas dan murid`, "Logo sekolah wajib sudah diunggah (CMS > Rapor Karakter (NIR) > Sekolah). Menjalankan ulang berkas ini memulai upaya simpan baru: jalankan lagi semua 03-siswa-* dan 04-tutup-draf sesudahnya. Murid yang sudah ada di sekolah ini dipakai ulang lewat nama, jadi tautan orang tua tidak berubah.")}
do $seed$
declare
  v_admin   uuid;
  v_school  text;
  v_mulai   jsonb;
  v_muat    uuid;
  v_periode uuid;
  v_kelas   jsonb := ${json(tulis.kelas)};
  v_murid   jsonb := ${json(muridBaru)};
  i         int;
begin
${blokPelaku(kodeAkun, template, pelaku)}
${riwayat ? `  if (select t.isi from public.nir_template t where t.kode = ${teksSql(template.kode)} and t.versi = ${Number(template.versi)} and t.status = 'aktif')
     is distinct from ${json(template)} then
    raise exception 'Template % versi % di database tidak sama dengan template seed riwayat ini (atau tidak aktif). Buat ulang seed dengan argumen yang sama dengan seed periode terbitnya.', ${teksSql(template.kode)}, ${Number(template.versi)};
  end if;
` : ""}  if (select sc.logo_url from public.schools sc where sc.id = v_school) is null then
    raise exception 'Logo sekolah belum ada. Unggah di Admin CMS > Rapor Karakter (NIR) > Sekolah, lalu jalankan berkas ini lagi.';
  end if;

  v_mulai := public.nir_mulai_draf(v_school, ${teksSql(kode)}, ${teksSql(tanggalAcuan)}::date,
    ${teksSql(template.kode)}, ${Number(template.versi)}, ${json(templateTampil(template))},
    ${json(kelengkapan.periode)});
  v_muat := (v_mulai ->> 'muat_id')::uuid;
  v_periode := (v_mulai ->> 'periode_id')::uuid;

  perform public.nir_simpan_draf_batch(v_muat, 'periode_admin', jsonb_build_array(${json(periodeAdmin)}));

  -- Kelas yang sudah ada di draf ini memakai id lamanya.
  select jsonb_agg(e.k || jsonb_build_object('id', coalesce(a.id::text, e.k ->> 'id')) order by e.o) into v_kelas
  from jsonb_array_elements(v_kelas) with ordinality as e(k, o)
  left join public.nir_kelas a on a.periode_id = v_periode and a.kelas_kunci = e.k ->> 'kelas_kunci';
  perform public.nir_simpan_draf_batch(v_muat, 'kelas', v_kelas);

  -- Murid yang sudah tercatat di sekolah ini (seed atau penarikan sebelumnya) tidak ditulis lagi;
  -- 03-siswa-* memakai id lamanya lewat kunci_nama yang sama. Tanpa ini, menjalankan ulang seed
  -- pada draf yang sudah ada menggandakan murid dan tautannya.
  select coalesce(jsonb_agg(e.m order by e.o), '[]'::jsonb) into v_murid
  from jsonb_array_elements(v_murid) with ordinality as e(m, o)
  where not exists (select 1 from public.nir_murid m where m.school_id = v_school and m.kunci_nama = e.m ->> 'kunci_nama');
${riwayat ? `  if jsonb_array_length(v_murid) > 0 then
    raise exception 'Mode riwayat: % siswa belum tercatat sebagai murid sekolah ini. Riwayat hanya untuk siswa yang sudah punya rapor terbit.', jsonb_array_length(v_murid);
  end if;
` : ""}
  i := 0;
  while i < jsonb_array_length(v_murid) loop
    perform public.nir_simpan_draf_batch(v_muat, 'murid_baru',
      (select jsonb_agg(e.m order by e.o) from jsonb_array_elements(v_murid) with ordinality as e(m, o)
       where e.o > i and e.o <= i + ${UKURAN_BATCH}));
    i := i + ${UKURAN_BATCH};
  end loop;
end $seed$;

-- Hasil: ${tulis.kelas.length} kelas dan ${muridBaru.length} murid baru di draf.
select p.label, p.status, p.draf_lengkap,
       (select count(*) from public.nir_kelas k where k.periode_id = p.id and k.muat_id = p.muat_id) as kelas_tertulis
from public.nir_periode p join public.nir_sekolah s on s.school_id = p.school_id
where s.kode_akun = ${teksSql(kodeAkun)} and p.kode = ${teksSql(kode)};
` });

  // Siswa dibagi ke beberapa berkas supaya tiap berkas tetap ringan di editor SQL.
  const potongan = [];
  let kini = [];
  let ukuran = 0;
  for (const s of tulis.siswa_periode) {
    const b = Buffer.byteLength(JSON.stringify(s)) + 1;
    if (kini.length && ukuran + b > batasBerkas) {
      potongan.push(kini);
      kini = [];
      ukuran = 0;
    }
    kini.push(s);
    ukuran += b;
  }
  if (kini.length) potongan.push(kini);
  potongan.forEach((bagian, idx) => {
    const ke = idx + 1;
    berkas.push({ nama: `03-siswa-${ke}-dari-${potongan.length}.sql`, isi: `${kepalaSeed(`siswa bagian ${ke} dari ${potongan.length} (${bagian.length} siswa)`, "Aman dijalankan ulang selama 02-draf-mulai.sql tidak dijalankan lagi sesudahnya.")}
do $seed$
declare
  v_admin   uuid;
  v_school  text;
  v_periode uuid;
  v_muat    uuid;
  v_siswa   jsonb := ${json(bagian)};
  v_kunci   jsonb := ${json(Object.fromEntries(bagian.map((s) => [s.murid_id, kunciMurid.get(s.murid_id)])))};
  v_baris   jsonb;
  i         int;
begin
${blokPelaku(kodeAkun, template, pelaku)}
${blokPeriodeDraf(kode)}
  -- murid_id: murid yang ditulis 02-draf-mulai.sql seed ini dipakai lewat id-nya sendiri. Bila
  -- belum ada (seed ulang, 7e), murid lama dengan kunci_nama sama dipakai ulang, tetapi hanya bila
  -- nama itu tunggal di sekolah: siswa bernama kembar di dua kelas tidak boleh berbagi satu murid
  -- dan satu tautan, jadi seed ulang berhenti dan nama kembar dicocokkan lewat Tarik ulang di CMS.
  -- Pengecualiannya seed ulang periode yang SAMA: baris siswa lama dengan kunci_sumber sama (kunci
  -- sumber memuat kelas) menunjuk muridnya, jadi kembaran di dua kelas tetap memakai tautan masing-masing.
  select jsonb_agg(e.s || jsonb_build_object('murid_id', coalesce(
           (select m.id::text from public.nir_murid m
            where m.school_id = v_school and m.id::text = e.s ->> 'murid_id'),
           (select x.murid_id::text from public.nir_siswa_periode x
            where x.periode_id = v_periode and x.kunci_sumber = e.s ->> 'kunci_sumber'),
           (select min(m.id::text) from public.nir_murid m
            where m.school_id = v_school and m.kunci_nama = v_kunci ->> (e.s ->> 'murid_id')
            having count(*) = 1),
           e.s ->> 'murid_id')) order by e.o) into v_siswa
  from jsonb_array_elements(v_siswa) with ordinality as e(s, o);
  if exists (
    select 1 from jsonb_array_elements(v_siswa) e(s)
    where not exists (select 1 from public.nir_murid m where m.school_id = v_school and m.id::text = e.s ->> 'murid_id')
  ) then
    raise exception 'Ada siswa yang muridnya tidak ditemukan atau bernama kembar dengan murid lama. Jalankan 02-draf-mulai.sql seed ini dulu; bila sudah, cocokkan lewat Tarik ulang di CMS.';
  end if;

  -- kelas_id diambil dari kelas draf ini menurut kelas_kunci.
  select jsonb_agg(e.s || jsonb_build_object('kelas_id', k.id) order by e.o) into v_baris
  from jsonb_array_elements(v_siswa) with ordinality as e(s, o)
  left join public.nir_kelas k on k.periode_id = v_periode and k.muat_id = v_muat and k.kelas_kunci = e.s -> 'data' ->> 'kelas_kunci';
  if exists (select 1 from jsonb_array_elements(v_baris) b where b ->> 'kelas_id' is null) then
    raise exception 'Kelas siswa belum tertulis di upaya simpan ini. Jalankan ulang 02-draf-mulai.sql lalu semua 03-siswa-* berurutan.';
  end if;

  i := 0;
  while i < jsonb_array_length(v_baris) loop
    perform public.nir_simpan_draf_batch(v_muat, 'siswa_periode',
      (select jsonb_agg(e.s order by e.o) from jsonb_array_elements(v_baris) with ordinality as e(s, o)
       where e.o > i and e.o <= i + ${UKURAN_BATCH}));
    i := i + ${UKURAN_BATCH};
  end loop;
end $seed$;

select ${bagian.length} as siswa_bagian_ini,
       (select count(*) from public.nir_siswa_periode x where x.periode_id = p.id and x.muat_id = p.muat_id) as siswa_tertulis_total
from public.nir_periode p join public.nir_sekolah s on s.school_id = p.school_id
where s.kode_akun = ${teksSql(kodeAkun)} and p.kode = ${teksSql(kode)};
` });
  });

  berkas.push({ nama: "04-tutup-draf.sql", isi: `${kepalaSeed("tutup draf", "Sesudah ini buka CMS > Rapor Karakter (NIR) > Penarikan Periode, periksa pratinjau, jalankan V5 runbook, lalu tekan Terbitkan.")}
do $seed$
declare
  v_admin   uuid;
  v_school  text;
  v_periode uuid;
  v_muat    uuid;
begin
${blokPelaku(kodeAkun, template, pelaku)}
${blokPeriodeDraf(kode)}
  perform public.nir_tutup_draf(v_periode, v_muat, ${tulis.kelas.length}, ${tulis.siswa_periode.length});
end $seed$;

-- Angka acuan: ${p.jumlah_siswa} siswa, ${p.jumlah_kelas} kelas, Terbaik ${p.jumlah_terbaik}, Perlu Perhatian ${p.jumlah_perlu_perhatian}, Belum Lengkap ${p.jumlah_belum_lengkap}, PDF ditahan ${p.jumlah_pdf_ditahan}.
select p.label, p.status, p.draf_lengkap, p.jumlah_kelas, p.jumlah_siswa,
       a.ringkasan ->> 'jumlah_terbaik' as terbaik,
       a.ringkasan ->> 'jumlah_perlu_perhatian' as perlu_perhatian,
       a.ringkasan ->> 'jumlah_belum_lengkap' as belum_lengkap,
       (select count(*) from public.nir_siswa_periode x where x.periode_id = p.id and x.pdf_ditahan) as pdf_ditahan,
       (select count(*) from public.nir_kelas k where k.periode_id = p.id and length(trim(k.wali_kelas_nama)) > 0) as kelas_dengan_wali_kelas
from public.nir_periode p
join public.nir_periode_admin a on a.periode_id = p.id
join public.nir_sekolah s on s.school_id = p.school_id
where s.kode_akun = ${teksSql(kodeAkun)} and p.kode = ${teksSql(kode)};
` });

  berkas.push({ nama: "05-perbarui-nama-draf.sql", isi: susunPerbaruiNama(bahan, { kodeAkun, kode, tanggal, bawaan, sekolahNama }) });

  return berkas;
}

/**
 * Berkas 05: samakan nama wali kelas dan kepala sekolah di draf yang SUDAH tertanam dengan nama di
 * seed ini (mis. sesudah gelar dibuang), tanpa mengulang 02 sampai 04. Hanya untuk periode Draf;
 * periode terbit terkunci trigger nir_jaga_terbit. Tidak menyentuh murid, nilai, atau token.
 */
function susunPerbaruiNama(bahan, { kodeAkun, kode, tanggal, bawaan, sekolahNama }) {
  const { tulis, kelengkapan } = bahan;
  const kelas = tulis.kelas.map((k) => ({ kelas_kunci: k.kelas_kunci, wali_kelas_nama: k.wali_kelas_nama, walas_kunci: k.walas_kunci }));
  const kepsek = kelengkapan.periode.kepala_sekolah;
  return `${kepala("perbarui nama wali kelas dan kepala sekolah di draf", "Hanya untuk draf yang sudah tertanam dari seed lama. Aman dijalankan ulang. Tidak perlu bila 02 sampai 04 dari folder ini yang dijalankan.", tanggal, sekolahNama)}
do $seed$
declare
  v_school  text;
  v_periode uuid;
  v_status  text;
  v_kurang  int;
  v_kelas   jsonb := ${json(kelas)};
begin
  select s.school_id into v_school from public.nir_sekolah s where s.kode_akun = ${teksSql(kodeAkun)};
  if v_school is null then
    raise exception 'Pengaturan sekolah dengan kode akun % belum ada.', ${teksSql(kodeAkun)};
  end if;
  select p.id, p.status into v_periode, v_status
  from public.nir_periode p where p.school_id = v_school and p.kode = ${teksSql(kode)};
  if v_periode is null then
    raise exception 'Periode % belum ada. Jalankan 02 sampai 04 dari folder ini, bukan berkas ini.', ${teksSql(kode)};
  end if;
  if v_status <> 'draf' then
    raise exception 'Periode % sudah terbit dan terkunci. Nama tidak bisa diubah lewat berkas ini.', ${teksSql(kode)};
  end if;
  select count(*) into v_kurang
  from jsonb_to_recordset(v_kelas) as r(kelas_kunci text)
  where not exists (select 1 from public.nir_kelas k where k.periode_id = v_periode and k.kelas_kunci = r.kelas_kunci);
  if v_kurang > 0 then
    raise exception '% kelas di berkas ini tidak ada di draf. Draf dan seed tidak sejalan; hubungi pengembang.', v_kurang;
  end if;

  update public.nir_kelas k
  set wali_kelas_nama = r.wali_kelas_nama, walas_kunci = r.walas_kunci
  from jsonb_to_recordset(v_kelas) as r(kelas_kunci text, wali_kelas_nama text, walas_kunci text)
  where k.periode_id = v_periode and k.kelas_kunci = r.kelas_kunci
    and (k.wali_kelas_nama, k.walas_kunci) is distinct from (r.wali_kelas_nama, r.walas_kunci);

  -- Salinan nama wali kelas di data tiap siswa (dipakai PDF dan rapor web).
  update public.nir_siswa_periode s
  set data = jsonb_set(s.data, '{wali_kelas}', to_jsonb(k.wali_kelas_nama))
  from public.nir_kelas k
  where s.periode_id = v_periode and k.id = s.kelas_id and k.periode_id = v_periode
    and s.data ? 'wali_kelas' and s.data ->> 'wali_kelas' is distinct from k.wali_kelas_nama;

  update public.nir_periode set kepala_sekolah = ${teksSql(kepsek)}
  where id = v_periode and kepala_sekolah is distinct from ${teksSql(kepsek)};

  update public.nir_periode_admin a
  set kelengkapan = ${json(kelengkapan)},
      ringkasan = jsonb_set(a.ringkasan, '{kepala_sekolah}', to_jsonb(${teksSql(kepsek)}::text))
  where a.periode_id = v_periode;

  -- Isian bawaan periode berikutnya di CMS > Sekolah.
  update public.nir_sekolah set kelengkapan_bawaan = ${json(bawaan)} where school_id = v_school;
end $seed$;

-- Diharapkan: kepala_sekolah = ${kepsek}; kelas_bergelar dan siswa_bergelar = 0.
select p.label, p.status, p.kepala_sekolah,
       (select count(*) from public.nir_kelas k where k.periode_id = p.id and k.wali_kelas_nama like '%,%') as kelas_bergelar,
       (select count(*) from public.nir_siswa_periode x where x.periode_id = p.id and x.data ->> 'wali_kelas' like '%,%') as siswa_bergelar,
       (select string_agg(k.wali_kelas_nama, ' | ' order by k.urutan) from public.nir_kelas k where k.periode_id = p.id and k.urutan <= 3) as contoh_wali_kelas
from public.nir_periode p
join public.nir_sekolah s on s.school_id = p.school_id
where s.kode_akun = ${teksSql(kodeAkun)} and p.kode = ${teksSql(kode)};
`;
}

/** Teks panduan singkat untuk folder keluaran. */
export function teksBaca(berkas, kodeAkun) {
  return `Seed NIR SMA Telkom Bandung. BERISI DATA SISWA: jangan di-commit, jangan dibagikan, hapus sesudah dipakai.

Prasyarat: tiga migration NIR sudah jalan (runbook bagian 1).

1. Buka Supabase > SQL Editor. Untuk tiap berkas di bawah, buka berkasnya di editor teks, salin
   seluruh isi, tempel ke SQL Editor, tekan Run, dan pastikan tidak ada galat sebelum lanjut.
${berkas.map((b, i) => `   ${String(i + 1).padStart(2, " ")}. ${b.nama}`).join("\n")}
2. Sesudah 01-setup.sql, unggah logo sekolah di Admin CMS > Rapor Karakter (NIR) > Sekolah bila
   kolom ada_logo masih false. 02-draf-mulai.sql menolak jalan tanpa logo.
3. Sesudah 04-tutup-draf.sql, cocokkan angka di hasilnya dengan baris "Angka acuan" di berkas itu.
4. Buka Admin CMS > Rapor Karakter (NIR) > Penarikan Periode. Periode November 2026 berstatus Draf.
   Periksa pratinjau, jalankan V5 runbook, lalu tekan Terbitkan: CMS membuat akun wali kelas
   (username ${kodeAkun}.<nama>, PIN 6 angka), Excel username dan PIN diunduh sekali, lalu
   Ikat akun dan terbitkan.

05-perbarui-nama-draf.sql hanya perlu untuk draf yang tertanam dari seed lama (nama wali kelas atau
kepala sekolah berubah); sesudah 02 sampai 04 dari folder ini, berkas itu tidak mengubah apa pun.

Bila satu berkas gagal: baca pesan galatnya. Menjalankan ulang 02-draf-mulai.sql berarti semua
03-siswa-* dan 04-tutup-draf.sql juga dijalankan ulang sesudahnya.
`;
}

async function jalankanCli() {
  const { adaBundle, DIR_BUNDLE, muatBundle, SEKOLAH_NAMA } = await import("./bundle.js");
  if (!adaBundle()) {
    console.error("Bundle tidak ditemukan di web/nir-data-lokal/2_data_masukan. Salin Paket Programmer ke folder itu dulu.");
    process.exit(1);
  }
  const argv = process.argv.slice(2);
  const iKode = argv.indexOf("--kode-akun");
  const kodeAkun = iKode >= 0 ? argv[iKode + 1] : KODE_AKUN_BAWAAN;
  const iBatas = argv.indexOf("--batas-kb");
  const batasBerkas = iBatas >= 0 ? Number(argv[iBatas + 1]) * 1000 : BATAS_BERKAS;
  const tanpaGelar = argv.includes("--tanpa-gelar");

  const { template, sumber, master, galatKelengkapan } = muatBundle();
  const bahan = siapkanSeed({ template, sumber, master, galatKelengkapan, sekolahNama: SEKOLAH_NAMA, tanpaGelar });

  // Uji teks terpanjang (sama dengan syarat aktivasi template di CMS): PDF siswa ekstrem tidak luber.
  const { fontPaket, masukanEkstrem } = await import("../../src/pages/nir/pdf/__uji__/bantuPdf.js");
  const { susunPdf } = await import("../../src/pages/nir/pdf/gambarPdf.js");
  const font = fontPaket();
  if (!font) throw new Error("Paket @fontsource/google-sans-flex belum terpasang; jalankan npm install.");
  const { luber } = await susunPdf(masukanEkstrem(template), { font, logoContoh: true });
  if (luber.length) throw new Error(`Uji teks terpanjang gagal: ${luber.join(", ")}`);

  const berkas = susunSeed(bahan, { sekolahNama: SEKOLAH_NAMA, kodeAkun, batasBerkas });
  const dir = path.join(DIR_BUNDLE, "seed");
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  for (const b of berkas) fs.writeFileSync(path.join(dir, b.nama), b.isi, "utf8");
  fs.writeFileSync(path.join(dir, "00-BACA.txt"), teksBaca(berkas, kodeAkun), "utf8");

  const p = bahan.dataset.periode;
  console.log(`Siswa ${p.jumlah_siswa}, kelas ${p.jumlah_kelas}, Terbaik ${p.jumlah_terbaik}, Perlu Perhatian ${p.jumlah_perlu_perhatian}, Belum Lengkap ${p.jumlah_belum_lengkap}, PDF ditahan ${p.jumlah_pdf_ditahan}.`);
  console.log(`Master tindak lanjut ${bahan.master.length} kunci. Uji teks terpanjang lolos.`);
  for (const b of berkas) console.log(`  ${b.nama}  ${(Buffer.byteLength(b.isi) / 1024).toFixed(0)} KB`);
  console.log(`Ditulis ke ${path.relative(process.cwd(), dir)}. Baca 00-BACA.txt untuk urutannya.`);
}

const jalanLangsung = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (jalanLangsung) {
  jalankanCli().catch((e) => {
    console.error(e?.message ?? e);
    process.exit(1);
  });
}
