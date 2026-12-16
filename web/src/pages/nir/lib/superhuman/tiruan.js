// Tiruan Edge Function nir-superhuman untuk pratinjau dev dan uji (tanpa token, tanpa jaringan).
//
// buatTiruanSuperhuman(ruang) mengembalikan objek dengan `functions.invoke` yang meniru
// supabase-js, sehingga semua fungsi di klien.js berjalan apa adanya di atasnya. Validasi,
// kode galat, dan bentuk respons sama dengan Edge Function (arsitektur 6.3).
//
// Berkas ini tidak memuat data. Isi ruang kerja diberikan pemanggil: ruangDariCsv() membangunnya
// dari teks CSV (fixture sintetis di uji, atau CSV bundle yang dimuat berkas *Preview lewat
// /__nir-bundle/ di dev server, K31). Formula di ruang tiruan adalah teks rekaan, jadi sidik
// formula template Telkom akan berstatus 'berubah', sama seperti koneksi API pertama (arsitektur 6.3).
// Tabel acuan diisi baris sintetis dari catatan `harapan` template (barisAcuanTiruan), supaya sidik
// isi tabel acuan di pratinjau dihitung dari isi, bukan dari larik kosong.

import { POLA, PESAN_GALAT, NAMA_FUNGSI, BATAS_KLIEN } from "./klien.js";
import { nilaiSederhana, sidikFormula, sidikTabelAcuan } from "./sidik.js";
import { semuaPeranKolom } from "./bentukSumber.js";

const AKSI = ["daftar-folder", "daftar-dokumen", "struktur-dokumen", "tarik-baris", "sidik-formula"];
const STATUS = {
  masukan_salah: 400, tidak_masuk: 401, bukan_admin: 403, terlalu_besar: 413, tidak_berizin: 502,
  tidak_ditemukan: 404, batas_laju: 429, gagal_jaringan: 502, format_berubah: 502, belum_dikonfigurasi: 503,
};

class GalatTiruan extends Error {
  constructor(kode) {
    super(kode);
    this.kode = kode;
  }
}

function idSah(v, pola) {
  if (typeof v !== "string" || !pola.test(v)) throw new GalatTiruan("masukan_salah");
  return v;
}

function kolomSah(v) {
  if (!Array.isArray(v) || v.length < 1 || v.length > BATAS_KLIEN.KOLOM_PER_PANGGIL) throw new GalatTiruan("masukan_salah");
  const ids = v.map((x) => idSah(x, POLA.ID_KOLOM));
  if (new Set(ids).size !== ids.length) throw new GalatTiruan("masukan_salah");
  return ids;
}

function galatHttp(status, badan) {
  // Bentuk FunctionsHttpError supabase-js: context = Response.
  const e = new Error("Edge Function returned a non-2xx status code");
  e.name = "FunctionsHttpError";
  e.context = new Response(JSON.stringify(badan), { status, headers: { "Content-Type": "application/json" } });
  return e;
}

/**
 * @typedef RuangTiruan
 * { folder: Array<{ id, nama, dokumen: Array<{ id, judul, diperbarui_pada,
 *     tabel: Array<{ id, nama, jenis: 'tabel'|'view', induk_id: string|null,
 *       kolom: Array<{ id, nama, format, formula: string|null, teks_kaya: boolean }>,
 *       baris: Array<{ id, nilai: Record<string, unknown> }> }> }> }> }
 *
 * @param {RuangTiruan} ruang
 * @param {{ galat?: Record<string,string> | ((body) => string|null), ukuranHalaman?: number, jedaMs?: number }} [opsi]
 *   galat: paksa kode galat per aksi (atau fungsi) untuk mendemokan layar galat.
 *   ukuranHalaman: batas baris per halaman tiruan (bawaan mengikuti `batas`, maks 500).
 */
export function buatTiruanSuperhuman(ruang, opsi = {}) {
  const semuaDokumen = () => (ruang.folder || []).flatMap((f) => f.dokumen || []);
  const cariDokumen = (id) => {
    const d = semuaDokumen().find((x) => x.id === id);
    if (!d) throw new GalatTiruan("tidak_ditemukan");
    return d;
  };
  const cariTabel = (dok, id) => {
    const t = (dok.tabel || []).find((x) => x.id === id);
    if (!t) throw new GalatTiruan("tidak_ditemukan");
    return t;
  };

  async function jalankan(p) {
    switch (p.aksi) {
      case "daftar-folder":
        return { folder: (ruang.folder || []).map((f) => ({ id: f.id, nama: f.nama })) };
      case "daftar-dokumen": {
        const folderId = idSah(p.folder_id, POLA.ID_FOLDER);
        const f = (ruang.folder || []).find((x) => x.id === folderId);
        if (!f) throw new GalatTiruan("tidak_ditemukan");
        return { dokumen: (f.dokumen || []).map((d) => ({ id: d.id, judul: d.judul, diperbarui_pada: d.diperbarui_pada ?? null })) };
      }
      case "struktur-dokumen": {
        const d = cariDokumen(idSah(p.dokumen_id, POLA.ID_DOKUMEN));
        return {
          dokumen: { id: d.id, judul: d.judul },
          tabel: (d.tabel || []).map((t) => ({
            id: t.id,
            nama: t.nama,
            jenis: t.jenis === "view" ? "view" : "tabel",
            induk_id: t.induk_id ?? null,
            jumlah_baris: (t.baris || []).length,
            kolom: t.kolom.map((k) => ({
              id: k.id, nama: k.nama, format: k.format || "text",
              formula: typeof k.formula === "string" && k.formula.trim() !== "" ? k.formula : null,
              teks_kaya: k.teks_kaya === true,
            })),
          })),
        };
      }
      case "tarik-baris": {
        const d = cariDokumen(idSah(p.dokumen_id, POLA.ID_DOKUMEN));
        const t = cariTabel(d, idSah(p.tabel_id, POLA.ID_TABEL));
        const kolomIds = kolomSah(p.kolom_ids);
        let mulai = 0;
        if (p.token_halaman !== undefined && p.token_halaman !== null) {
          const m = /^hal-(\d+)$/.exec(idSah(p.token_halaman, POLA.TOKEN_HALAMAN));
          if (!m) throw new GalatTiruan("format_berubah");
          mulai = Number(m[1]);
        }
        let batas = BATAS_KLIEN.BARIS_PER_HALAMAN;
        if (p.batas !== undefined) {
          if (!Number.isInteger(p.batas) || p.batas < 1 || p.batas > BATAS_KLIEN.BARIS_PER_HALAMAN) throw new GalatTiruan("masukan_salah");
          batas = p.batas;
        }
        if (Number.isInteger(opsi.ukuranHalaman) && opsi.ukuranHalaman > 0) batas = Math.min(batas, opsi.ukuranHalaman);
        const semua = t.baris || [];
        const potongan = semua.slice(mulai, mulai + batas);
        const baris = potongan.map((r) => {
          const nilai = {};
          for (const id of kolomIds) nilai[id] = nilaiSederhana(r.nilai[id]);
          return { id: r.id, nilai };
        });
        const selesai = mulai + potongan.length >= semua.length;
        return { baris, token_halaman_berikut: selesai ? null : `hal-${mulai + potongan.length}` };
      }
      case "sidik-formula": {
        const d = cariDokumen(idSah(p.dokumen_id, POLA.ID_DOKUMEN));
        const t = cariTabel(d, idSah(p.tabel_id, POLA.ID_TABEL));
        const kolomIds = kolomSah(p.kolom_ids);
        let acuan = [];
        if (p.tabel_acuan !== undefined) {
          if (!Array.isArray(p.tabel_acuan) || p.tabel_acuan.length > 5) throw new GalatTiruan("masukan_salah");
          acuan = p.tabel_acuan.map((a) => ({
            tabel_id: idSah(a && a.tabel_id, POLA.ID_TABEL),
            nama: typeof a.nama === "string" ? a.nama : "",
            kolom_ids: kolomSah(a.kolom_ids),
          }));
        }
        const kolom = {};
        for (const id of kolomIds) {
          const k = t.kolom.find((x) => x.id === id);
          if (!k) throw new GalatTiruan("tidak_ditemukan");
          const f = typeof k.formula === "string" && k.formula.trim() !== "" ? k.formula : null;
          kolom[id] = { sha256: await sidikFormula(f), ada_formula: f !== null };
        }
        const tabel_acuan = [];
        for (const a of acuan) {
          const ta = cariTabel(d, a.tabel_id);
          tabel_acuan.push(await sidikTabelAcuan(a, (ta.baris || []).map((r) => r.nilai)));
        }
        return { algoritma: "sha256", normalisasi: "hapus_semua_spasi", kolom, tabel_acuan };
      }
      default:
        throw new GalatTiruan("masukan_salah");
    }
  }

  /** Jawab satu badan permintaan seperti Edge Function: { status, badan }. */
  async function tangani(body) {
    let p = body;
    if (typeof p === "string") {
      try {
        p = JSON.parse(p);
      } catch {
        p = null;
      }
    }
    const balasGalat = (kode) => ({ status: STATUS[kode] || 502, badan: { ok: false, kode, pesan: PESAN_GALAT[kode] } });
    if (!p || typeof p !== "object" || Array.isArray(p) || !AKSI.includes(p.aksi)) return balasGalat("masukan_salah");
    const dipaksa = typeof opsi.galat === "function" ? opsi.galat(p) : opsi.galat && opsi.galat[p.aksi];
    if (dipaksa) return balasGalat(dipaksa);
    if (opsi.jedaMs > 0) await new Promise((r) => setTimeout(r, opsi.jedaMs));
    try {
      const hasil = await jalankan(p);
      return { status: 200, badan: { ok: true, ...hasil } };
    } catch (e) {
      return balasGalat(e instanceof GalatTiruan ? e.kode : "format_berubah");
    }
  }

  return {
    tangani,
    functions: {
      async invoke(nama, { body } = {}) {
        if (nama !== NAMA_FUNGSI) return { data: null, error: galatHttp(404, { code: "NOT_FOUND" }) };
        const { status, badan } = await tangani(body);
        if (status === 200) return { data: badan, error: null };
        return { data: null, error: galatHttp(status, badan) };
      },
    },
  };
}

// ---- Membangun ruang tiruan dari CSV ----

/** Pengurai CSV kecil: BOM, CRLF, kutip ganda, kutip yang di-escape. Hanya untuk tiruan. */
export function uraiCsv(teks) {
  const s = String(teks).replace(/^\uFEFF/, "");
  const baris = [];
  let sel = "";
  let barisIni = [];
  let dalamKutip = false;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (dalamKutip) {
      if (c === '"') {
        if (s[i + 1] === '"') {
          sel += '"';
          i++;
        } else dalamKutip = false;
      } else sel += c;
    } else if (c === '"') dalamKutip = true;
    else if (c === ",") {
      barisIni.push(sel);
      sel = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && s[i + 1] === "\n") i++;
      barisIni.push(sel);
      baris.push(barisIni);
      barisIni = [];
      sel = "";
    } else sel += c;
  }
  if (sel !== "" || barisIni.length > 0) {
    barisIni.push(sel);
    baris.push(barisIni);
  }
  const bersih = baris.filter((b) => b.some((x) => x !== ""));
  const [judul = [], ...isi] = bersih;
  return { judul, baris: isi };
}

// Meniru API: persen dari CSV ("78.5714%") dikirim API sebagai pecahan presisi penuh,
// sedangkan teks berkoma ("1,0") tetap teks (analisis bagian awal: tipe campur di kolom yang sama).
function nilaiApiDariCsv(teks) {
  const t = teks.trim();
  const m = /^(-?\d+(?:\.\d+)?)%$/.exec(t);
  if (m) return Number((Number(m[1]) / 100).toFixed(12));
  return teks;
}

function jenjangDariNama(nama, template) {
  const j = template && template.sumber && template.sumber.jenjang;
  if (!j || j.cara !== "dokumen") return null;
  for (const pola of j.pola || []) {
    const m = new RegExp(pola).exec(nama);
    if (m && m.groups && m.groups.jenjang) return m.groups.jenjang;
  }
  return null;
}

function judulDokumen(namaBerkas, template) {
  const dasar = namaBerkas.replace(/^.*[\\/]/, "").replace(/\.csv$/i, "");
  const jenjang = jenjangDariNama(namaBerkas, template);
  if (jenjang && jenjangDariNama(dasar, template) === null) return `${dasar} (${jenjang})`;
  return dasar;
}

/**
 * Bangun ruang tiruan dari CSV ekspor (satu berkas per dokumen/jenjang) dan template.
 * Id tabel dan kolom diambil dari template bila ada (supaya pemetaan per id template langsung cocok),
 * selain itu dibuat id rekaan yang lolos pola. Tabel Setup (Karakter, Rubrik) dibangun dari
 * template.instrumen bila template.sumber.tabel_setup ada; tabel acuan diisi baris sintetis dari
 * template.sidik_formula.tabel_acuan (barisAcuanTiruan).
 *
 * @param {{ template: object, berkas: Array<{ nama: string, teks: string }>, folder?: { id?: string, nama?: string }, diperbarui_pada?: string }} p
 * @returns {RuangTiruan}
 */
export function ruangDariCsv({ template, berkas, folder = {}, diperbarui_pada = "2026-11-30T00:00:00.000Z" }) {
  const sumber = (template && template.sumber) || {};
  const peran = semuaPeranKolom(template);
  const perJudul = new Map(peran.map((p) => [p.judul, p]));
  const formulaTemplate = new Map(Object.values((template && template.sidik_formula && template.sidik_formula.kolom) || {})
    .filter((x) => x && x.id)
    .map((x) => [x.id, x.ringkas || null]));
  const ts = sumber.tabel_siswa || null;
  const idSiswa = ts && ts.id ? ts.id : "grid-tiruanSiswa";
  const namaSiswa = ts && ts.nama ? ts.nama : "Data Siswa";

  const dokumen = berkas.map((b, i) => {
    const { judul, baris } = uraiCsv(b.teks);
    let urut = 0;
    const kolom = judul.map((h) => {
      const p = perJudul.get(h);
      const id = p && p.id ? p.id : `c-tiruan${String(++urut).padStart(3, "0")}`;
      const nilai = p && (p.peran === "nilai_akhir" || p.peran.startsWith("karakter.") || p.peran.startsWith("indikator."));
      return {
        id,
        nama: h,
        format: nilai ? "percent" : "text",
        formula: nilai ? `Tiruan(${formulaTemplate.get(id) || h})` : null,
        teks_kaya: p ? p.teks_kaya : false,
      };
    });
    const barisApi = baris.map((r, j) => {
      const nilai = {};
      kolom.forEach((k, x) => { nilai[k.id] = nilaiApiDariCsv(r[x] ?? ""); });
      return { id: `i-tiruan${i + 1}x${j + 1}`, nilai };
    });
    const tabel = [{ id: idSiswa, nama: namaSiswa, jenis: "tabel", induk_id: null, kolom, baris: barisApi }];
    for (const v of (ts && ts.view_setara) || []) {
      if (v && v.id) tabel.push({ id: v.id, nama: v.nama || v.id, jenis: "view", induk_id: idSiswa, kolom, baris: barisApi });
    }
    tabel.push(...tabelSetup(template));
    for (const a of (template && template.sidik_formula && template.sidik_formula.tabel_acuan) || []) {
      if (!a || !a.tabel_id) continue;
      tabel.push(tabelAcuanTiruan(a));
    }
    return { id: `tiruanDok${i + 1}`, judul: judulDokumen(b.nama, template), diperbarui_pada, tabel };
  });

  return {
    folder: [{ id: folder.id || "fl-tiruan001", nama: folder.nama || "Contoh tanpa token (tiruan)", dokumen }],
  };
}

function tabelSetup(template) {
  const st = template && template.sumber && template.sumber.tabel_setup;
  const karakter = (template && template.instrumen && template.instrumen.karakter) || [];
  if (!st || !st.karakter || !st.rubrik) return [];
  const kk = st.karakter.kolom;
  const kr = st.rubrik.kolom;
  const kol = (id, nama) => ({ id, nama, format: "text", formula: null, teks_kaya: false });
  return [
    {
      id: st.karakter.id, nama: st.karakter.nama || "Karakter", jenis: "tabel", induk_id: null,
      kolom: [kol(kk.nama, "Karakter"), kol(kk.kode, "Kode Karakter")],
      baris: karakter.map((k, i) => ({ id: `i-tiruanK${i + 1}`, nilai: { [kk.nama]: k.nama_sumber || k.nama, [kk.kode]: k.kode } })),
    },
    {
      id: st.rubrik.id, nama: st.rubrik.nama || "Rubrik", jenis: "tabel", induk_id: null,
      kolom: [kol(kr.teks, "Indikator"), kol(kr.kode, "Kode Indikator"), kol(kr.kode_karakter, "Kode Karakter")],
      baris: karakter.flatMap((k) => (k.indikator || []).map((ind) => ({
        id: `i-tiruanR${ind.kode}`,
        nilai: { [kr.kode]: ind.kode, [kr.teks]: ind.teks, [kr.kode_karakter]: k.kode },
      }))),
    },
  ];
}

// ---- Tabel acuan sintetis ----

/**
 * Urai catatan `harapan` template ("Belum Muncul 0,25 · Kadang Muncul 0,5" atau "NA 0 · BM 1")
 * jadi pasangan label dan angka. Koma desimal dibaca sebagai titik. Bila ada bagian yang tidak
 * berbentuk "<label> <angka>", seluruh catatan dianggap tidak terbaca (null).
 * @param {unknown} harapan
 * @returns {Array<{ label: string, angka: number }> | null}
 */
export function uraiHarapan(harapan) {
  if (typeof harapan !== "string" || harapan.trim() === "") return null;
  const pasangan = [];
  for (const bagian of harapan.split("·")) {
    const m = /^(.+?)\s+(-?\d+(?:[.,]\d+)?)$/.exec(bagian.trim());
    if (!m) return null;
    pasangan.push({ label: m[1].trim(), angka: Number(m[2].replace(",", ".")) });
  }
  return pasangan;
}

/**
 * Kolom dan baris sintetis satu tabel acuan untuk tiruan. Isinya rekaan yang meniru bentuk tabel
 * konstanta Telkom (analisis 3.1), bukan salinan isi sungguhan: arsip MCP hanya menyimpan struktur
 * dan jumlah baris, tidak menyimpan isi baris tabel acuan.
 * - Dua kolom (mis. Kode Penilaian Approval Guru, kolom Kode dan Nilai): satu baris per pasangan.
 * - Jumlah pasangan sama dengan jumlah kolom (mis. Nilai Karakter): nama kolom = label, baris
 *   pertama berisi label sebagai teks, baris sesudahnya angka sampai `jumlah_baris`. Rumus Telkom
 *   membaca baris kedua (`Nth(2)`), jadi baris angka diletakkan sesudah baris label.
 * - Selain itu, atau harapan tidak terbaca: `jumlah_baris` baris (paling sedikit satu) berisi teks
 *   rekaan per sel, supaya sidik tetap dihitung dari isi.
 * @param {{ kolom_ids?: string[], jumlah_baris?: number, harapan?: string }} acuan
 * @returns {{ kolom: Array<{ nama: string }>, baris: Array<Array<string|number>> }}
 */
export function barisAcuanTiruan(acuan) {
  const ids = (acuan && acuan.kolom_ids) || [];
  const pasangan = uraiHarapan(acuan && acuan.harapan);
  const target = acuan && Number.isInteger(acuan.jumlah_baris) && acuan.jumlah_baris > 0 ? acuan.jumlah_baris : null;
  if (pasangan && ids.length === 2) {
    return { kolom: [{ nama: "Kode" }, { nama: "Nilai" }], baris: pasangan.map((p) => [p.label, p.angka]) };
  }
  if (pasangan && ids.length > 0 && pasangan.length === ids.length) {
    const label = pasangan.map((p) => p.label);
    const angka = pasangan.map((p) => p.angka);
    const n = target ?? 2;
    const baris = n === 1 ? [angka] : [label, ...Array.from({ length: n - 1 }, () => [...angka])];
    return { kolom: label.map((nama) => ({ nama })), baris };
  }
  return {
    kolom: ids.map((_, x) => ({ nama: `Kolom ${x + 1}` })),
    baris: Array.from({ length: target ?? 1 }, (_, y) => ids.map((_, x) => `rekaan ${y + 1}.${x + 1}`)),
  };
}

function tabelAcuanTiruan(a) {
  const ids = a.kolom_ids || [];
  const { kolom, baris } = barisAcuanTiruan(a);
  return {
    id: a.tabel_id, nama: a.nama || a.tabel_id, jenis: "tabel", induk_id: null,
    kolom: ids.map((id, x) => ({ id, nama: kolom[x].nama, format: "text", formula: null, teks_kaya: false })),
    baris: baris.map((isi, y) => {
      const nilai = {};
      ids.forEach((id, x) => { nilai[id] = isi[x]; });
      return { id: `i-tiruanA${y + 1}`, nilai };
    }),
  };
}
