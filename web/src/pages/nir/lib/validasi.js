// Validasi penarikan sebelum baris ditarik (arsitektur.md 9.1, analisis.md 1.6 dan 2.8):
// kolom template ada di sumber, jenjang dokumen terbaca, dan sidik formula dibandingkan.
// Dipanggil CMS sebelum tarik-baris dan diulang di dalam bangunDataset.

import { buatIsu } from "./isu.js";
import { normalisasiTemplate, peranKolom, spekPeran } from "./template.js";

/** Kunci yang dipakai membaca sel untuk satu spek kolom. */
export function kunciSel(spek, kunciKolom) {
  if (!spek) return null;
  return kunciKolom === "id" ? spek.id ?? null : spek.judul ?? null;
}

/** Baca jenjang dari petunjuk dokumen (judul dokumen atau nama berkas) memakai pola template. */
export function jenjangDokumen(petunjuk, pola = []) {
  for (const p of pola) {
    let r;
    try {
      r = new RegExp(p, "u");
    } catch {
      continue;
    }
    const m = r.exec(String(petunjuk ?? ""));
    if (m?.groups?.jenjang) return m.groups.jenjang;
  }
  return null;
}

/** Apakah dokumen punya kolom dengan kunci itu (id atau judul). */
function dokumenPunyaKolom(dokumen, kunci) {
  if (kunci == null) return false;
  if (dokumen.kunci_kolom === "id") return (dokumen.kolom ?? []).some((k) => k.id === kunci);
  return (dokumen.kolom ?? []).some((k) => String(k.judul ?? "").trim() === String(kunci).trim());
}

/** Judul kolom yang muncul lebih dari sekali (hanya dokumen berkunci judul). */
function judulGanda(dokumen) {
  if (dokumen.kunci_kolom === "id") return [];
  const terlihat = new Set();
  const ganda = [];
  for (const k of dokumen.kolom ?? []) {
    const j = String(k.judul ?? "").trim();
    if (j === "") continue;
    if (terlihat.has(j) && !ganda.includes(j)) ganda.push(j);
    terlihat.add(j);
  }
  return ganda;
}

/**
 * @param {object} sumber Sumber; baris boleh kosong
 * @param {object} template
 * @returns {{ galat: object[], peringatan: object[],
 *   dokumen: Array<{petunjuk_jenjang: string, jenjang: string|null, kolom_dipakai: string[]}>,
 *   sidik: Record<string, 'cocok'|'berubah'|'tidak_diperiksa'> }}
 */
export function validasiPenarikan(sumber, template) {
  const t = normalisasiTemplate(template);
  const galat = [];
  const peringatan = [];
  const dokumenHasil = [];
  const peran = peranKolom(t);
  const caraJenjang = t.sumber.jenjang?.cara;

  const daftarDokumen = sumber?.dokumen ?? [];
  if (!daftarDokumen.length) galat.push(buatIsu("dokumen_kosong", "Belum ada dokumen atau berkas sumber."));

  const jenjangTerpakai = new Map();
  for (const dok of daftarDokumen) {
    const petunjuk = dok.petunjuk_jenjang ?? "";
    let jenjang = null;
    if (caraJenjang === "dokumen") {
      jenjang = jenjangDokumen(petunjuk, t.sumber.jenjang.pola);
      if (!jenjang) {
        galat.push(buatIsu("jenjang_tak_terbaca", `Jenjang tidak terbaca dari "${petunjuk}".`, { dokumen: petunjuk }));
      } else if (jenjangTerpakai.has(jenjang)) {
        galat.push(buatIsu("jenjang_ganda", `Jenjang ${jenjang} muncul di dua dokumen: "${jenjangTerpakai.get(jenjang)}" dan "${petunjuk}".`, { dokumen: petunjuk, kelas: jenjang }));
      } else {
        jenjangTerpakai.set(jenjang, petunjuk);
      }
    }
    if (dok.pemisah_terduga) {
      galat.push(buatIsu("pemisah_bukan_koma", `Berkas "${petunjuk}" tampaknya memakai pemisah "${dok.pemisah_terduga}", bukan koma. Unggah ekspor CSV asli Superhuman, jangan disimpan ulang lewat Excel.`, { dokumen: petunjuk }));
    }
    const kolomDipakai = [];
    const kunciDipakai = new Set(peran.map(({ spek }) => kunciSel(spek, dok.kunci_kolom)).filter((k) => k != null).map((k) => String(k).trim()));
    for (const j of judulGanda(dok)) {
      if (kunciDipakai.has(j)) {
        galat.push(buatIsu("judul_ganda", `Judul kolom "${j}" muncul lebih dari sekali di "${petunjuk}"; tidak jelas kolom mana yang dipakai.`, { dokumen: petunjuk, kolom: j }));
      } else {
        peringatan.push(buatIsu("judul_ganda_tak_dipakai", `Judul kolom "${j}" muncul lebih dari sekali di "${petunjuk}" (kolom ini tidak dipakai template).`, { dokumen: petunjuk, kolom: j }));
      }
    }
    for (const { peran: p, spek } of peran) {
      const kunci = kunciSel(spek, dok.kunci_kolom);
      if (!dokumenPunyaKolom(dok, kunci)) {
        galat.push(buatIsu("kolom_tidak_ada", `Kolom ${spek.judul ?? spek.id ?? p} (${p}) tidak ada di "${petunjuk}".`, {
          dokumen: petunjuk,
          kolom: spek.judul ?? undefined,
          kolom_id: spek.id ?? undefined,
          peran: p,
        }));
      } else {
        kolomDipakai.push(kunci);
      }
    }
    dokumenHasil.push({ petunjuk_jenjang: petunjuk, jenjang, kolom_dipakai: kolomDipakai });
  }

  // Sidik formula: per peran kolom dan per tabel acuan.
  const sidik = {};
  const sf = t.sidik_formula;
  // Hanya jalur CSV yang boleh tanpa sidik. Jalur API yang dokumennya tidak membawa sidik
  // (panggilan sidik-formula gagal atau terlewat) dianggap berubah supaya terbit terblokir;
  // gagal-terbuka di sini akan meloloskan perubahan rumus sekolah.
  const jalurCsv = sumber?.jalur === "csv";
  const adaSidikTemplate = !!sf && (Object.keys(sf.kolom ?? {}).length > 0 || (sf.tabel_acuan ?? []).length > 0);
  if (jalurCsv || !adaSidikTemplate) {
    for (const p of Object.keys(sf?.kolom ?? {})) sidik[p] = "tidak_diperiksa";
    for (const a of sf?.tabel_acuan ?? []) sidik[`tabel_acuan.${a.tabel_id}`] = "tidak_diperiksa";
    peringatan.push(buatIsu("sidik_tidak_diperiksa", jalurCsv
      ? "Jalur CSV tidak membawa formula; sidik formula tidak diperiksa."
      : "Template belum menyimpan sidik formula; sidik tidak diperiksa."));
  } else {
    const bersidik = daftarDokumen.filter((d) => d.sidik);
    for (const d of daftarDokumen) {
      if (!d.sidik) {
        const petunjuk = d.petunjuk_jenjang ?? "";
        peringatan.push(buatIsu("sidik_tidak_ada", `Dokumen "${petunjuk}" tidak membawa sidik formula; tarik ulang sebelum terbit.`, { dokumen: petunjuk }));
      }
    }
    const lengkap = bersidik.length === daftarDokumen.length;
    const peranBeda = [];
    for (const [p, harapan] of Object.entries(sf.kolom ?? {})) {
      const idKolom = harapan.id ?? spekPeran(t, p)?.id ?? null;
      const beda = harapan.sha256 == null || bersidik.some((d) => d.sidik?.kolom?.[idKolom] !== harapan.sha256);
      sidik[p] = lengkap && !beda ? "cocok" : "berubah";
      if (beda) peranBeda.push(p);
    }
    for (const a of sf.tabel_acuan ?? []) {
      const p = `tabel_acuan.${a.tabel_id}`;
      const beda = a.sha256 == null || bersidik.some((d) =>
        !(d.sidik?.tabel_acuan ?? []).some((x) => x.tabel_id === a.tabel_id && x.sha256 === a.sha256));
      sidik[p] = lengkap && !beda ? "cocok" : "berubah";
      if (beda) peranBeda.push(p);
    }
    for (const p of peranBeda) {
      peringatan.push(buatIsu("sidik_berubah", `Formula ${p} berbeda dari template; tinjau sebelum terbit.`, { kolom: p }));
    }
  }

  return { galat, peringatan, dokumen: dokumenHasil, sidik };
}
