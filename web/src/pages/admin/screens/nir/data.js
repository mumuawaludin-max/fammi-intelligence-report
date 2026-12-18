// Pembacaan data CMS nir lewat klien Supabase (RLS Admin Fammi). Tabel yang hak bacanya per
// kolom (K17) selalu dibaca dengan daftar kolom, tidak pernah select("*").

export const KOLOM = Object.freeze({
  nir_template: "id, kode, versi, nama, status, isi, catatan, dibuat_pada, diperbarui_pada, diaktifkan_pada",
  nir_sekolah: "school_id, template_kode, template_versi, kode_akun, identitas, kelengkapan_bawaan, wali_kelas, tren_perkembangan",
  nir_periode: "id, school_id, kode, label, tanggal_acuan, status, template_kode, template_versi, identitas, tempat, tanggal, kepala_sekolah, muat_id, draf_lengkap, jumlah_siswa, jumlah_kelas, terbit_pada, dibuat_pada, diperbarui_pada",
  nir_kelas: "id, periode_id, school_id, kelas_kunci, jenjang, label, urutan, wali_kelas_nama, walas_kunci, walas_profile_id, ringkasan",
  nir_murid: "id, school_id, kunci_nama, nama, token, token_dibuat_pada, aktif, nonaktif_alasan, nonaktif_pada, dibuat_pada",
  nir_murid_alias: "id, murid_id, school_id, kunci_nama, cara, periode_id, dibuat_pada",
  nir_siswa_periode: "periode_id, murid_id, kelas_id, school_id, kunci_sumber, no, data, pdf_ditahan, alasan_tahan",
  nir_siswa_periode_ringan: "periode_id, murid_id, kelas_id, kunci_sumber, no, pdf_ditahan, alasan_tahan",
  nir_tindak_lanjut: "id, template_kode, school_id, indikator, kategori, versi, tahap, status, sumber, dibuat_pada, ditinjau_pada, diganti_pada",
});

/** Lempar galat Supabase, kembalikan data. */
export async function pastikan(janji) {
  const { data, error } = await janji;
  if (error) throw error;
  return data;
}

/** Baca semua baris dengan range 1000 per halaman (batas bawaan PostgREST). */
export async function ambilSemua(buatKueri, ukuran = 1000) {
  const hasil = [];
  for (let dari = 0; ; dari += ukuran) {
    const data = await pastikan(buatKueri().range(dari, dari + ukuran - 1));
    hasil.push(...(data ?? []));
    if (!data || data.length < ukuran) break;
  }
  return hasil;
}

/** Sekolah, status modul nir, dan pengaturan nir_sekolah. */
export async function muatSekolah(klien) {
  const [sekolah, modul, nir] = await Promise.all([
    ambilSemua(() => klien.from("schools").select("id, nama, logo_url").order("id")),
    ambilSemua(() => klien.from("school_modules").select("school_id, modul, aktif").eq("modul", "nir").order("school_id")),
    ambilSemua(() => klien.from("nir_sekolah").select(KOLOM.nir_sekolah).order("school_id")),
  ]);
  const perModul = new Map(modul.map((m) => [m.school_id, m.aktif !== false]));
  const perNir = new Map(nir.map((n) => [n.school_id, n]));
  return sekolah
    .map((s) => ({ ...s, modulAktif: perModul.get(s.id) === true, nir: perNir.get(s.id) ?? null }))
    .sort((a, b) => Number(!!b.nir) - Number(!!a.nir) || String(a.nama ?? a.id).localeCompare(String(b.nama ?? b.id), "id"));
}

export async function muatTemplate(klien) {
  return ambilSemua(() => klien.from("nir_template").select(KOLOM.nir_template).order("kode").order("versi"));
}

export async function muatPeriode(klien, schoolId) {
  return ambilSemua(() => klien.from("nir_periode").select(KOLOM.nir_periode).eq("school_id", schoolId).order("tanggal_acuan", { ascending: false }));
}

export async function muatMaster(klien, templateKode) {
  return ambilSemua(() => klien.from("nir_tindak_lanjut").select(KOLOM.nir_tindak_lanjut).eq("template_kode", templateKode).order("indikator").order("kategori").order("versi"));
}

/** Bahan registri identitas satu sekolah (arsitektur 7.1 langkah 5). */
export async function muatBahanRegistri(klien, schoolId) {
  const [periode, kelas, siswaPeriode, murid, alias] = await Promise.all([
    muatPeriode(klien, schoolId),
    ambilSemua(() => klien.from("nir_kelas").select("id, periode_id, kelas_kunci").eq("school_id", schoolId).order("id")),
    ambilSemua(() => klien.from("nir_siswa_periode").select("periode_id, murid_id, kelas_id").eq("school_id", schoolId).order("periode_id").order("murid_id")),
    ambilSemua(() => klien.from("nir_murid").select(KOLOM.nir_murid).eq("school_id", schoolId).order("id")),
    ambilSemua(() => klien.from("nir_murid_alias").select(KOLOM.nir_murid_alias).eq("school_id", schoolId).order("id")),
  ]);
  return { periode, kelas, siswaPeriode, murid, alias };
}

/** Cari profil berdasarkan daftar username (D4). */
export async function cariProfil(klien, usernames) {
  const hasil = [];
  const unik = [...new Set(usernames)];
  for (let i = 0; i < unik.length; i += 200) {
    const data = await pastikan(klien.from("profiles").select("id, username, peran, school_id, cakupan").in("username", unik.slice(i, i + 200)));
    hasil.push(...(data ?? []));
  }
  return hasil;
}

/** Ubah status modul lewat Edge Function admin-actions (jalur yang sama dengan layar Sekolah). */
export async function aturModul(klien, schoolId, aktif) {
  const { error } = await klien.functions.invoke("admin-actions", { body: { action: "toggle-module", schoolId, modul: "nir", aktif } });
  if (error) throw new Error(await detailGalatFungsi(error, "Edge Function admin-actions gagal dipanggil."));
}

/** Pesan dari galat functions.invoke (badan JSON {error} bila ada). */
export async function detailGalatFungsi(error, cadangan) {
  try {
    const badan = await error?.context?.json?.();
    if (badan?.error) return String(badan.error);
    if (badan?.message) return String(badan.message);
  } catch {
    // badan bukan JSON
  }
  return error?.message || cadangan;
}
