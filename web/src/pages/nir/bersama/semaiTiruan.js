// Isi Supabase tiruan dari dataset lewat alur CMS yang sama dengan produksi (arsitektur 7.2 dan 7.3):
// nir_mulai_draf -> cocokkanIdentitas/terapkanKeputusan -> siapkanTulis -> nir_simpan_draf_batch
// -> nir_tutup_draf -> create-user -> nir_ikat_walas -> nir_terbitkan. Dengan begitu pratinjau dan
// uji melewati validasi yang sama dengan database.
//
// Hanya untuk dev dan uji. Tidak mengimpor fixture; dataset dan template dari pemanggil.

import { templateTampil } from "../lib/template.js";
import { cocokkanIdentitas, terapkanKeputusan } from "../lib/identitas.js";
import { siapkanTulis } from "../lib/tulis.js";
import { namaTanpaGelar, waliKelasUtama } from "../lib/teks.js";

/** Akun Admin Fammi tiruan yang dipakai selama semai. */
export const ADMIN_TIRUAN = Object.freeze({
  id: "00000000-0000-4000-8000-00000000a001",
  peran: "AdminFammi",
  school_id: null,
  username: "admin.tiruan",
  nama: "Admin Tiruan",
});

/** Urutan tulis draf (arsitektur 7.2 langkah 2 sampai 6). */
const URUTAN_JENIS = ["periode_admin", "kelas", "murid_baru", "murid_ubah_nama", "alias", "siswa_periode"];

/** Slug username wali kelas (D5): huruf kecil, tanpa diakritik, pemisah '-', maks 24. */
export function slugUsername(nama) {
  return String(nama ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 24)
    .replace(/-+$/g, "") || "walas";
}

function pastikan(hasil, langkah) {
  if (hasil.error) throw new Error(`semai ${langkah}: ${hasil.error.message}${hasil.error.details ? ` (${hasil.error.details})` : ""}`);
  return hasil.data;
}

/** Registri identitas sekolah dari isi tiruan (arsitektur 7.1 langkah 5). */
function registriDari(t, school_id) {
  const periode = t.baca("nir_periode").filter((p) => p.school_id === school_id);
  const terbit = new Set(periode.filter((p) => p.status === "terbit").map((p) => p.id));
  const kelas = new Map(t.baca("nir_kelas").map((k) => [k.id, k]));
  const sp = t.baca("nir_siswa_periode").filter((x) => x.school_id === school_id);
  const per = new Map(periode.map((p) => [p.id, p]));
  const murid = t.baca("nir_murid")
    .filter((m) => m.school_id === school_id)
    .map((m) => {
      const milik = sp.filter((x) => x.murid_id === m.id)
        .sort((a, b) => {
          const pa = per.get(a.periode_id), pb = per.get(b.periode_id);
          return Number(terbit.has(b.periode_id)) - Number(terbit.has(a.periode_id))
            || String(pb?.tanggal_acuan ?? "").localeCompare(String(pa?.tanggal_acuan ?? ""));
        });
      return {
        id: m.id, kunci_nama: m.kunci_nama, nama: m.nama, aktif: m.aktif,
        kelas_terakhir: milik[0] ? kelas.get(milik[0].kelas_id)?.kelas_kunci ?? null : null,
        punya_periode: milik.length > 0,
      };
    })
    .filter((m) => m.punya_periode);
  const alias = t.baca("nir_murid_alias").filter((a) => a.school_id === school_id).map((a) => ({ murid_id: a.murid_id, kunci_nama: a.kunci_nama }));
  return { ada_periode_terbit: terbit.size > 0, murid, alias };
}

/**
 * @param {ReturnType<import('./supabaseTiruan.js').buatSupabaseTiruan>} klien
 * @param {{
 *   school_id: string,
 *   sekolah?: { nama?: string, kode_akun?: string, logo_url?: string|null },
 *   template: object,                     // template utuh (bukan templateTampil)
 *   dataset: object,                      // keluaran bangunDataset, validasi.galat kosong
 *   kelengkapan: object,                  // Kelengkapan (arsitektur 9.1)
 *   master?: Array<{ indikator, kategori, tahap: string[], status?: string, school_id?: string|null }>,
 *   kode: string,                         // kode periode, mis. '2026-11'
 *   tanggal_acuan: string,                // 'YYYY-MM-DD'
 *   terbit?: boolean,                     // bawaan true
 *   ukuranBatch?: number,                 // bawaan 200 (CMS), maks 500
 * }} masukan
 * @returns {Promise<{ periode_id: string, murid: Record<string, { murid_id: string, token: string }>,
 *   walas: Array<{ kelas_id: string, label: string, username: string, profile_id: string, pin: string|null }>,
 *   periksa: object|null }>}
 */
/**
 * Logo bawaan sekolah tiruan. Logo wajib sebelum draf (nir:logo_wajib), jadi semai memberi URL
 * berbentuk bucket school-logos proyek; berkasnya tidak ada, gambar gagal dimuat dan tampilan
 * jatuh ke ikon cadangan. Uji yang memeriksa galat logo mengirim `logo_url: null`.
 */
export const LOGO_TIRUAN = "https://hypzmczwpigkyomzgjdb.supabase.co/storage/v1/object/public/school-logos/contoh-nir.png";

export async function semaiTiruan(klien, masukan) {
  const t = klien.tiruan;
  const { school_id, template, dataset, kelengkapan, kode, tanggal_acuan } = masukan;
  const sekolah = masukan.sekolah ?? {};
  const terbit = masukan.terbit !== false;
  const ukuranBatch = Math.min(500, Math.max(1, masukan.ukuranBatch ?? 200));
  const sebelum = t.pengguna();
  t.sebagai(ADMIN_TIRUAN);

  try {
    // Data yang di produksi sudah ada sebelum alur periode: sekolah, modul, template aktif,
    // pengaturan sekolah, dan master tindak lanjut.
    const namaSekolah = sekolah.nama ?? dataset.periode?.sekolah_nama ?? school_id;
    if (!t.baca("schools").some((s) => s.id === school_id)) t.tanam("schools", { id: school_id, nama: namaSekolah, logo_url: sekolah.logo_url === undefined ? LOGO_TIRUAN : sekolah.logo_url });
    if (!t.baca("school_modules").some((m) => m.school_id === school_id && m.modul === "nir")) t.tanam("school_modules", { school_id, modul: "nir", aktif: true });
    if (!t.baca("nir_template").some((x) => x.kode === template.kode && Number(x.versi) === Number(template.versi))) {
      t.tanam("nir_template", { kode: template.kode, versi: template.versi, nama: template.nama, status: "aktif", isi: template, diaktifkan_pada: new Date().toISOString() });
    }
    const kodeAkun = sekolah.kode_akun ?? "tiruan";
    if (!t.baca("nir_sekolah").some((s) => s.school_id === school_id)) {
      t.tanam("nir_sekolah", { school_id, template_kode: template.kode, template_versi: template.versi, kode_akun: kodeAkun, identitas: { nama_tampil: namaSekolah } });
    }
    const tlAda = t.baca("nir_tindak_lanjut");
    for (const m of masukan.master ?? []) {
      const sid = m.school_id ?? null;
      const status = m.status ?? "disetujui";
      const sama = tlAda.filter((x) => x.template_kode === template.kode && x.school_id === sid && x.indikator === m.indikator && x.kategori === m.kategori);
      if (sama.some((x) => x.status === status)) continue;
      t.tanam("nir_tindak_lanjut", {
        template_kode: template.kode, school_id: sid, indikator: m.indikator, kategori: m.kategori,
        versi: sama.reduce((n, x) => Math.max(n, x.versi), 0) + 1, tahap: m.tahap, status, sumber: "xlsx",
        ditinjau_pada: status === "disetujui" ? new Date().toISOString() : null,
      });
    }

    // 7.2 Simpan draf.
    const mulai = pastikan(await klien.rpc("nir_mulai_draf", {
      p_school: school_id, p_kode: kode, p_tanggal_acuan: tanggal_acuan,
      p_template_kode: template.kode, p_template_versi: template.versi,
      p_template_tampil: templateTampil(template), p_periode: kelengkapan.periode,
    }), "nir_mulai_draf");

    const cocok = cocokkanIdentitas(dataset.siswa, registriDari(t, school_id));
    // Pratinjau tidak punya admin yang memutuskan: usulan teratas dipakai, tanpa usulan jadi murid baru.
    const keputusan = cocok.antrian.map((a) => ({ kunci_sumber: a.kunci_sumber, murid_id: a.usulan?.[0]?.murid_id ?? null }));
    const hasilKeputusan = terapkanKeputusan(cocok, keputusan);
    const kelas_lama = Object.fromEntries(t.baca("nir_kelas").filter((k) => k.periode_id === mulai.periode_id).map((k) => [k.kelas_kunci, k.id]));
    const tulis = siapkanTulis(dataset, hasilKeputusan, { kelengkapan, kelas_lama });

    for (const jenis of URUTAN_JENIS) {
      const baris = tulis[jenis] ?? [];
      for (let i = 0; i < baris.length; i += ukuranBatch) {
        pastikan(await klien.rpc("nir_simpan_draf_batch", { p_muat_id: mulai.muat_id, p_jenis: jenis, p_baris: baris.slice(i, i + ukuranBatch) }), `simpan ${jenis}`);
      }
    }
    pastikan(await klien.rpc("nir_tutup_draf", {
      p_periode: mulai.periode_id, p_muat: mulai.muat_id,
      p_jumlah_kelas: tulis.kelas.length, p_jumlah_siswa: tulis.siswa_periode.length,
    }), "nir_tutup_draf");

    // 7.3 Terbit.
    let periksa = null;
    const walas = [];
    if (terbit) {
      periksa = pastikan(await klien.rpc("nir_periksa_terbit", { p_periode: mulai.periode_id }), "nir_periksa_terbit");
      const profil = t.baca("profiles");
      const dipakai = new Set(profil.map((p) => p.username));
      const perluAkun = new Map();
      const ikat = [];
      for (const w of periksa.walas) {
        if (!w.perlu_akun) {
          ikat.push({ walas_kunci: w.walas_kunci, nama: waliKelasUtama(w.wali_kelas_nama), username: w.username, profile_id: w.profile_id });
          walas.push({ kelas_id: w.kelas_id, label: w.label, username: w.username, profile_id: w.profile_id, pin: null });
          continue;
        }
        if (perluAkun.has(w.walas_kunci)) {
          perluAkun.get(w.walas_kunci).kelas.push(w);
          continue;
        }
        const dasar = `${kodeAkun}.${slugUsername(namaTanpaGelar(waliKelasUtama(w.wali_kelas_nama)))}`;
        const lama = profil.find((p) => p.username === dasar && p.peran === "WaliKelas" && p.school_id === school_id);
        let username = dasar;
        for (let n = 2; !lama && dipakai.has(username); n++) username = `${dasar}${n}`;
        dipakai.add(username);
        perluAkun.set(w.walas_kunci, { username, lama, nama: waliKelasUtama(w.wali_kelas_nama), kelas: [w] });
      }
      const baru = [...perluAkun.values()].filter((x) => !x.lama);
      let hasilAkun = [];
      if (baru.length) {
        const r = await klien.functions.invoke("create-user", {
          body: { users: baru.map((x) => ({ nama: x.nama, username: x.username, peran: "WaliKelas", school_id, cakupan: x.kelas.map((k) => `nir:${k.label}`) })) },
        });
        if (r.error) throw new Error(`semai create-user: ${r.error.message}`);
        hasilAkun = r.data.results;
      }
      for (const [walas_kunci, x] of perluAkun) {
        const akun = x.lama ? { user_id: x.lama.id, password: null } : hasilAkun.find((h) => h.username === x.username && h.ok);
        if (!akun) throw new Error(`semai create-user gagal untuk ${x.username}`);
        ikat.push({ walas_kunci, nama: x.nama, username: x.username, profile_id: akun.user_id });
        for (const k of x.kelas) walas.push({ kelas_id: k.kelas_id, label: k.label, username: x.username, profile_id: akun.user_id, pin: akun.password ?? null });
      }
      if (ikat.length) pastikan(await klien.rpc("nir_ikat_walas", { p_school: school_id, p_walas: ikat }), "nir_ikat_walas");
      pastikan(await klien.rpc("nir_terbitkan", { p_periode: mulai.periode_id }), "nir_terbitkan");
    }

    const muridToken = new Map(t.baca("nir_murid").map((m) => [m.id, m.token]));
    const murid = {};
    for (const s of tulis.siswa_periode) murid[s.kunci_sumber] = { murid_id: s.murid_id, token: muridToken.get(s.murid_id) };
    return { periode_id: mulai.periode_id, murid, walas, periksa };
  } finally {
    t.sebagai(sebelum);
  }
}
