// Normalisasi nama dan teks tampil (analisis.md bagian 1.4 dan 2.7).

const APOSTROF_TIPOGRAFIS = /[’‘]/g;

/** Trim dan ubah spasi beruntun (termasuk tab dan spasi tak terputus) menjadi satu spasi. */
export function spasiTunggal(teks) {
  return String(teks ?? "").trim().replace(/\s+/g, " ");
}

const LANGKAH_KUNCI = {
  trim: (t) => t.trim(),
  spasi_tunggal: (t) => t.trim().replace(/\s+/g, " "),
  huruf_besar: (t) => t.toUpperCase(),
  apostrof_lurus: (t) => t.replace(APOSTROF_TIPOGRAFIS, "'"),
};

/** Langkah bawaan kunci nama bila template tidak menyebutnya. */
export const LANGKAH_KUNCI_BAWAAN = ["trim", "spasi_tunggal", "huruf_besar", "apostrof_lurus"];

/**
 * Kunci nama untuk pencocokan: trim, spasi tunggal, huruf besar, apostrof tipografis jadi lurus.
 * Nama tampil tetap memakai karakter aslinya.
 * @param {string} teks
 * @param {string[]} [langkah] template.sumber.nama_siswa.kunci
 */
export function kunciNama(teks, langkah = LANGKAH_KUNCI_BAWAAN) {
  let t = String(teks ?? "");
  for (const nama of langkah) {
    const f = LANGKAH_KUNCI[nama];
    if (f) t = f(t);
  }
  return t;
}

/** Huruf kapital di depan tiap potongan yang dipisah spasi, `-`, atau `.`; sisanya kecil. */
function kapitalPotongan(teks) {
  return teks.replace(/[^\s\-.]+/g, (p) => {
    const pertama = String.fromCodePoint(p.codePointAt(0));
    return pertama.toUpperCase() + p.slice(pertama.length).toLowerCase();
  });
}

/**
 * Title Case nama siswa: "MUHAMMAD RIF'AT" -> "Muhammad Rif'at", "ADI-PUTRA WIRA" -> "Adi-Putra Wira".
 * Huruf setelah apostrof tetap kecil karena apostrof bukan pemisah potongan.
 */
export function titleCase(teks) {
  return kapitalPotongan(spasiTunggal(teks));
}

/**
 * Title Case nama orang dengan gelar (nama_orang "title_case_gelar_utuh"): bagian sebelum koma
 * pertama di-Title Case, gelar sesudahnya dibiarkan apa adanya. "HJ. SRI CONTOH, M.Pd." ->
 * "Hj. Sri Contoh, M.Pd."; "budi rekaan, s.pd." -> "Budi Rekaan, s.pd.".
 */
export function namaOrang(teks, cara = "title_case_gelar_utuh") {
  const s = spasiTunggal(teks);
  if (cara === "apa_adanya") return s;
  const koma = s.indexOf(",");
  if (koma < 0) return kapitalPotongan(s);
  const nama = kapitalPotongan(s.slice(0, koma).trim());
  const gelar = s.slice(koma + 1).trim();
  return gelar ? `${nama}, ${gelar}` : nama;
}

/** Nama tampil siswa menurut template.sumber.nama_siswa.tampil. */
export function namaTampil(teks, cara = "title_case") {
  return cara === "apa_adanya" ? spasiTunggal(teks) : titleCase(teks);
}

/** Bagian nama sebelum gelar (sebelum koma pertama). Dipakai walas_kunci. */
export function namaTanpaGelar(teks) {
  const s = spasiTunggal(teks);
  const koma = s.indexOf(",");
  return (koma < 0 ? s : s.slice(0, koma)).trim();
}

/** Perbandingan teks per code point (bukan localeCompare): R15 dan pengurutan stabil. */
export function bandingCodePoint(a, b) {
  const x = Array.from(String(a));
  const y = Array.from(String(b));
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) {
    const d = x[i].codePointAt(0) - y[i].codePointAt(0);
    if (d !== 0) return d;
  }
  return x.length - y.length;
}

/**
 * Normalisasi untuk kemiripan ejaan: kunci nama tanpa tanda baca, spasi tunggal.
 * "BUDI S. HARTONO" dan "Budi S Hartono" sama-sama "BUDI S HARTONO".
 */
export function namaUntukMirip(teks) {
  return kunciNama(teks)
    .replace(/['.\-`,]/g, " ")
    .replace(/[^\p{L}\p{N} ]/gu, "")
    .trim()
    .replace(/\s+/g, " ");
}

/** Jarak edit Levenshtein (disalin dari pola guruImporter.js, dua baris saja supaya hemat memori). */
export function jarakEdit(a, b) {
  const s = Array.from(a);
  const t = Array.from(b);
  let sebelum = Array.from({ length: t.length + 1 }, (_, j) => j);
  for (let i = 1; i <= s.length; i++) {
    const kini = [i];
    for (let j = 1; j <= t.length; j++) {
      kini[j] = s[i - 1] === t[j - 1] ? sebelum[j - 1] : 1 + Math.min(sebelum[j - 1], sebelum[j], kini[j - 1]);
    }
    sebelum = kini;
  }
  return sebelum[t.length];
}

/**
 * Olah teks indikator untuk Berita Baik (tampilan.berita_baik_olah_teks).
 * huruf_pertama_kecil mengecilkan huruf pertama saja; buang_titik_akhir membuang semua titik dan
 * spasi di ujung teks.
 */
export function olahTeks(teks, langkah = []) {
  let t = String(teks ?? "");
  for (const l of langkah) {
    if (l === "huruf_pertama_kecil" && t) {
      const pertama = String.fromCodePoint(t.codePointAt(0));
      t = pertama.toLowerCase() + t.slice(pertama.length);
    } else if (l === "buang_titik_akhir") {
      t = t.replace(/[.\s]+$/, "");
    }
  }
  return t;
}

/** Pemisah baku dua nama wali kelas dalam satu isian (kolom nir_kelas.wali_kelas_nama). */
export const PEMISAH_WALI_KELAS = "; ";

/** Batas panjang nama yang diketik sendiri wali kelas atau kepala sekolah; sama dengan nir_nama_sah (migration 20261217120000). */
export const NAMA_MAKS = 80;

/**
 * Daftar nama wali kelas dari satu isian. Satu kelas boleh punya dua wali kelas (keputusan pemilik
 * produk 2026-12-17). Di sel Excel atau isian CMS keduanya dipisah titik koma, baris baru, atau
 * " & "; koma TIDAK dipakai sebagai pemisah karena gelar ditulis sesudah koma ("Nama, S.Pd.").
 * @param {string} teks
 * @returns {string[]}
 */
export function daftarWaliKelas(teks) {
  return String(teks ?? "")
    .split(/\r?\n|;|\s&\s/)
    .map(spasiTunggal)
    .filter(Boolean);
}

/** Gabungkan daftar nama wali kelas jadi satu isian baku. */
export function gabungWaliKelas(daftar) {
  return (daftar ?? []).map(spasiTunggal).filter(Boolean).join(PEMISAH_WALI_KELAS);
}

/** Wali kelas pertama: dasar kunci dan username akun wali kelas kelas itu. */
export function waliKelasUtama(teks) {
  return daftarWaliKelas(teks)[0] ?? "";
}

/** Teks tampilan: "A" atau "A dan B". */
export function teksWaliKelas(teks) {
  return daftarWaliKelas(teks).join(" dan ");
}

/** Gelar di depan nama: Haji/Hajjah, doktor, insinyur, profesor, kiai haji. */
const GELAR_DEPAN = /^(?:(?:h|hj|dr|drs|dra|ir|prof|kh)\.\s*)+/i;

/**
 * Nama tanpa gelar: bagian sesudah koma pertama dan gelar depan dibuang, tiap wali kelas bila
 * satu kelas punya dua. "HJ. SRI CONTOH, S.Pd." -> "SRI CONTOH". Pilihan per sekolah, bukan
 * aturan tetap: sebagian sekolah ingin gelar tetap tercetak (pemilik produk 2026-12-17).
 * @param {string} teks
 * @returns {string}
 */
export function hapusGelar(teks) {
  return gabungWaliKelas(daftarWaliKelas(teks).map((n) => namaTanpaGelar(n).replace(GELAR_DEPAN, "").trim() || namaTanpaGelar(n)));
}
