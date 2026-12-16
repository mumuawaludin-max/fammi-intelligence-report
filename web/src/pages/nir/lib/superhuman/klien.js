// Adaptor browser untuk Edge Function nir-superhuman (arsitektur 6.5).
//
// Semua fungsi menerima objek `supabase` (klien sungguhan, atau tiruan dari tiruan.js) dan
// memanggil supabase.functions.invoke("nir-superhuman", { body: { aksi, ...parameter } }).
// Hasil selalu { ok: true, ... } atau { ok: false, kode, pesan } dengan pesan bahasa Indonesia
// untuk layar CMS. Fungsi di sini tidak pernah melempar galat dan tidak mencetak apa pun ke konsol.
// Token Superhuman tidak pernah ada di browser (K21).

export const NAMA_FUNGSI = "nir-superhuman";

// Pola id, sama persis dengan Edge Function (diuji superhuman.test.js).
export const POLA = {
  ID_DOKUMEN: /^[A-Za-z0-9_-]{6,40}$/,
  ID_FOLDER: /^[A-Za-z0-9_-]{4,60}$/,
  ID_TABEL: /^(grid|table)-[A-Za-z0-9_-]{4,40}$/,
  ID_KOLOM: /^c-[A-Za-z0-9_-]{4,40}$/,
  TOKEN_HALAMAN: /^[A-Za-z0-9_=+/.-]{1,512}$/,
};

export const BATAS_KLIEN = {
  KOLOM_PER_PANGGIL: 80,
  BARIS_PER_HALAMAN: 500,
  BARIS_PER_TABEL: 5000,
};

export const PESAN_GALAT = {
  masukan_salah: "Permintaan ke Superhuman tidak sah. Muat ulang halaman lalu coba lagi.",
  tidak_masuk: "Sesi Anda sudah berakhir. Silakan masuk ulang.",
  bukan_admin: "Hanya akun Admin Fammi yang bisa membaca data Superhuman.",
  terlalu_besar: "Data terlalu besar untuk ditarik sekaligus. Pilih tabel atau kolom yang lebih sedikit.",
  tidak_berizin: "Token Superhuman ditolak. Minta pemilik workspace memeriksa token yang dipasang di server.",
  tidak_ditemukan: "Folder, dokumen, tabel, atau kolom tidak ditemukan di Superhuman. Mungkin sudah dihapus atau dipindah.",
  batas_laju: "Superhuman sedang membatasi permintaan. Tunggu sebentar lalu coba lagi.",
  gagal_jaringan: "Superhuman tidak bisa dihubungi saat ini. Coba lagi beberapa saat lagi.",
  format_berubah: "Bentuk data dari Superhuman berubah sehingga tidak bisa dibaca. Laporkan ke tim teknis.",
  belum_dikonfigurasi: "Integrasi Superhuman belum siap: secret SUPERHUMAN_API_TOKEN belum dipasang di server.",
  data_berubah: "Data di Superhuman berubah saat sedang ditarik. Tarik ulang.",
  fungsi_tidak_tersedia: "Layanan penarik Superhuman (Edge Function nir-superhuman) belum dipasang atau tidak bisa dihubungi.",
  galat_tak_dikenal: "Terjadi galat yang tidak dikenal saat menghubungi Superhuman.",
};

/** Pesan layar untuk satu kode galat. */
export function pesanGalat(kode) {
  return PESAN_GALAT[kode] || PESAN_GALAT.galat_tak_dikenal;
}

function gagal(kode) {
  const k = Object.prototype.hasOwnProperty.call(PESAN_GALAT, kode) ? kode : "galat_tak_dikenal";
  return { ok: false, kode: k, pesan: pesanGalat(k) };
}

async function bacaBadanGalat(ctx) {
  try {
    return typeof ctx.clone === "function" ? await ctx.clone().json() : await ctx.json();
  } catch {
    return null;
  }
}

async function kodeDariGalatInvoke(error) {
  const nama = error && error.name;
  if (nama === "FunctionsFetchError" || nama === "FunctionsRelayError") return "fungsi_tidak_tersedia";
  const ctx = error && error.context;
  if (ctx && typeof ctx.status === "number") {
    const badan = await bacaBadanGalat(ctx);
    if (badan && typeof badan.kode === "string" && PESAN_GALAT[badan.kode]) return badan.kode;
    // Galat dari gerbang platform (bukan dari kode fungsi): JWT ditolak, fungsi belum dideploy.
    if (ctx.status === 401) return "tidak_masuk";
    if (ctx.status === 404) return "fungsi_tidak_tersedia";
    if (ctx.status === 429) return "batas_laju";
    if (ctx.status >= 500) return "fungsi_tidak_tersedia";
  }
  return "galat_tak_dikenal";
}

/**
 * Panggil satu aksi Edge Function.
 * @returns {Promise<{ok:true} & Record<string, unknown> | {ok:false, kode:string, pesan:string}>}
 */
export async function panggilSuperhuman(supabase, aksi, parameter = {}) {
  let hasil;
  try {
    hasil = await supabase.functions.invoke(NAMA_FUNGSI, { body: { ...parameter, aksi } });
  } catch {
    return gagal("galat_tak_dikenal");
  }
  const { data, error } = hasil || {};
  if (error) return gagal(await kodeDariGalatInvoke(error));
  if (!data || typeof data !== "object") return gagal("format_berubah");
  if (data.ok === false) return gagal(data.kode);
  if (data.ok !== true) return gagal("format_berubah");
  return data;
}

function sah(nilai, pola) {
  return typeof nilai === "string" && pola.test(nilai);
}

function daftarKolomSah(kolom_ids) {
  return Array.isArray(kolom_ids) && kolom_ids.length > 0 && kolom_ids.every((k) => sah(k, POLA.ID_KOLOM)) &&
    new Set(kolom_ids).size === kolom_ids.length;
}

function potong(daftar, ukuran) {
  const hasil = [];
  for (let i = 0; i < daftar.length; i += ukuran) hasil.push(daftar.slice(i, i + ukuran));
  return hasil;
}

/** Daftar folder workspace. Juga dipakai sebagai "Uji koneksi". -> { ok, folder: [{id, nama}] } */
export async function daftarFolder(supabase) {
  const r = await panggilSuperhuman(supabase, "daftar-folder");
  if (!r.ok) return r;
  if (!Array.isArray(r.folder)) return gagal("format_berubah");
  return { ok: true, folder: r.folder };
}

/** Uji koneksi untuk layar Integrasi Superhuman. -> { ok, jumlah_folder } */
export async function ujiKoneksi(supabase) {
  const r = await daftarFolder(supabase);
  if (!r.ok) return r;
  return { ok: true, jumlah_folder: r.folder.length };
}

/** Dokumen di satu folder. -> { ok, dokumen: [{id, judul, diperbarui_pada}] } */
export async function daftarDokumen(supabase, folder_id) {
  if (!sah(folder_id, POLA.ID_FOLDER)) return gagal("masukan_salah");
  const r = await panggilSuperhuman(supabase, "daftar-dokumen", { folder_id });
  if (!r.ok) return r;
  if (!Array.isArray(r.dokumen)) return gagal("format_berubah");
  return { ok: true, dokumen: r.dokumen };
}

/** Struktur satu dokumen: tabel, kolom, rumus. -> { ok, dokumen, tabel } */
export async function strukturDokumen(supabase, dokumen_id) {
  if (!sah(dokumen_id, POLA.ID_DOKUMEN)) return gagal("masukan_salah");
  const r = await panggilSuperhuman(supabase, "struktur-dokumen", { dokumen_id });
  if (!r.ok) return r;
  if (!r.dokumen || !Array.isArray(r.tabel)) return gagal("format_berubah");
  return { ok: true, dokumen: r.dokumen, tabel: r.tabel };
}

/** Satu halaman baris. -> { ok, baris: [{id, nilai}], token_halaman_berikut } */
export async function tarikBaris(supabase, { dokumen_id, tabel_id, kolom_ids, token_halaman, batas } = {}) {
  if (!sah(dokumen_id, POLA.ID_DOKUMEN) || !sah(tabel_id, POLA.ID_TABEL)) return gagal("masukan_salah");
  // kolom_ids wajib, sama dengan Edge Function (K24): tidak ada jalur menarik semua kolom tabel.
  if (!daftarKolomSah(kolom_ids) || kolom_ids.length > BATAS_KLIEN.KOLOM_PER_PANGGIL) return gagal("masukan_salah");
  const parameter = { dokumen_id, tabel_id, kolom_ids };
  if (token_halaman !== undefined && token_halaman !== null) {
    if (!sah(token_halaman, POLA.TOKEN_HALAMAN)) return gagal("masukan_salah");
    parameter.token_halaman = token_halaman;
  }
  if (batas !== undefined) {
    if (!Number.isInteger(batas) || batas < 1 || batas > BATAS_KLIEN.BARIS_PER_HALAMAN) return gagal("masukan_salah");
    parameter.batas = batas;
  }
  const r = await panggilSuperhuman(supabase, "tarik-baris", parameter);
  if (!r.ok) return r;
  if (!Array.isArray(r.baris)) return gagal("format_berubah");
  const berikut = typeof r.token_halaman_berikut === "string" && r.token_halaman_berikut !== "" ? r.token_halaman_berikut : null;
  return { ok: true, baris: r.baris, token_halaman_berikut: berikut };
}

async function tarikSatuPotongan(supabase, alamat, kolom_ids, opsi, potonganKe, jumlahPotongan) {
  const baris = [];
  const idTerlihat = new Set();
  const tokenTerlihat = new Set();
  let token = null;
  let halaman = 0;
  do {
    const r = await tarikBaris(supabase, { ...alamat, kolom_ids, token_halaman: token ?? undefined, batas: opsi.ukuranHalaman });
    if (!r.ok) return r;
    for (const b of r.baris) {
      if (!b || typeof b.id !== "string" || !b.nilai || typeof b.nilai !== "object") return gagal("format_berubah");
      if (idTerlihat.has(b.id)) return gagal("format_berubah");
      idTerlihat.add(b.id);
      baris.push(b);
    }
    if (baris.length > opsi.batasBaris) return gagal("terlalu_besar");
    halaman++;
    if (typeof opsi.onKemajuan === "function") {
      try {
        opsi.onKemajuan({ baris: baris.length, halaman, potongan: potonganKe + 1, jumlah_potongan: jumlahPotongan });
      } catch {
        // galat di penampil kemajuan tidak menghentikan penarikan
      }
    }
    token = r.token_halaman_berikut;
    if (token !== null) {
      if (tokenTerlihat.has(token)) return gagal("format_berubah");
      tokenTerlihat.add(token);
    }
  } while (token !== null);
  return { ok: true, baris };
}

/**
 * Tarik semua halaman satu tabel. Kolom lebih dari 80 dipecah per 80 lalu digabung per id baris.
 * Berhenti dengan `terlalu_besar` bila lebih dari batasBaris.
 * @returns {Promise<{ok:true, baris:Array<{id, nilai}>} | {ok:false, kode, pesan}>}
 */
export async function tarikSemuaBaris(supabase, { dokumen_id, tabel_id, kolom_ids } = {}, opsi = {}) {
  const o = {
    batasBaris: Number.isInteger(opsi.batasBaris) && opsi.batasBaris > 0 ? opsi.batasBaris : BATAS_KLIEN.BARIS_PER_TABEL,
    ukuranHalaman: opsi.ukuranHalaman,
    onKemajuan: opsi.onKemajuan,
  };
  if (!daftarKolomSah(kolom_ids)) return gagal("masukan_salah");
  const potongan = potong(kolom_ids, BATAS_KLIEN.KOLOM_PER_PANGGIL);
  let gabungan = null;
  for (let i = 0; i < potongan.length; i++) {
    const r = await tarikSatuPotongan(supabase, { dokumen_id, tabel_id }, potongan[i], o, i, potongan.length);
    if (!r.ok) return r;
    if (gabungan === null) {
      gabungan = r.baris.map((b) => ({ id: b.id, nilai: { ...b.nilai } }));
      continue;
    }
    // Potongan berikut wajib berisi baris yang sama dalam urutan yang sama.
    if (r.baris.length !== gabungan.length || r.baris.some((b, j) => b.id !== gabungan[j].id)) return gagal("data_berubah");
    r.baris.forEach((b, j) => Object.assign(gabungan[j].nilai, b.nilai));
  }
  return { ok: true, baris: gabungan ?? [] };
}

/**
 * Sidik formula kolom dan tabel acuan. Kolom lebih dari 80 dipecah; tabel acuan ikut di potongan pertama.
 * -> { ok, algoritma, normalisasi, kolom: {[id]: {sha256, ada_formula}}, tabel_acuan: SidikTabelAcuan[] }
 */
export async function sidikFormulaDokumen(supabase, { dokumen_id, tabel_id, kolom_ids, tabel_acuan } = {}) {
  if (!sah(dokumen_id, POLA.ID_DOKUMEN) || !sah(tabel_id, POLA.ID_TABEL) || !daftarKolomSah(kolom_ids)) {
    return gagal("masukan_salah");
  }
  const acuan = Array.isArray(tabel_acuan)
    ? tabel_acuan.map((a) => ({ tabel_id: a.tabel_id, nama: a.nama ?? "", kolom_ids: a.kolom_ids }))
    : [];
  if (acuan.length > 5 || acuan.some((a) => !sah(a.tabel_id, POLA.ID_TABEL) || !daftarKolomSah(a.kolom_ids))) {
    return gagal("masukan_salah");
  }
  const kolom = {};
  let hasilAcuan = [];
  let kepala = null;
  const potongan = potong(kolom_ids, BATAS_KLIEN.KOLOM_PER_PANGGIL);
  for (let i = 0; i < potongan.length; i++) {
    const parameter = { dokumen_id, tabel_id, kolom_ids: potongan[i] };
    if (i === 0 && acuan.length > 0) parameter.tabel_acuan = acuan;
    const r = await panggilSuperhuman(supabase, "sidik-formula", parameter);
    if (!r.ok) return r;
    if (!r.kolom || typeof r.kolom !== "object" || !Array.isArray(r.tabel_acuan)) return gagal("format_berubah");
    Object.assign(kolom, r.kolom);
    if (i === 0) {
      hasilAcuan = r.tabel_acuan;
      kepala = { algoritma: r.algoritma, normalisasi: r.normalisasi };
    }
  }
  return { ok: true, ...kepala, kolom, tabel_acuan: hasilAcuan };
}
