// Uji statis migration modul New Intelligence Report (nir).
//
// Membaca berkas SQL apa adanya, tanpa menjalankan SQL ke database mana pun, lalu memeriksa
// kontrol keamanan di docs/nir/model-ancaman.md dan aturan docs/nir/arsitektur.md bagian 10:
// RLS di setiap tabel, tidak ada pintu anon selain nir_rapor_publik, disiplin SECURITY DEFINER,
// grant per kolom, entitlement modul lama tetap ada, kecocokan dengan lib/kontrak.js, dan
// docs/nir/rollback.sql mencakup semua objek.
//
// Jalankan: node --test web/scripts/nir/migration.test.js

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const AKAR = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
const DIR_MIGRATION = join(AKAR, "supabase", "migrations");
const BERKAS_ROLLBACK = join(AKAR, "docs", "nir", "rollback.sql");
const BERKAS_KONTRAK = join(AKAR, "web", "src", "pages", "nir", "lib", "kontrak.js");

// Cadangan bila lib/kontrak.js (milik nir-mesin) belum ada. Nilainya dari arsitektur.md 9.1.
const CADANGAN_KONTRAK = {
  POLA_TOKEN: /^[A-Za-z0-9_-]{22}$/,
  KUNCI_DATA_PUBLIK: ["nama", "nilai_akhir_persen", "karakter", "indikator", "top_karakter",
    "urutan_karakter", "karakter_tercapai", "total_karakter", "indikator_tercapai", "total_indikator",
    "perlu_perhatian", "berita_baik", "penilaian_belum_lengkap", "tindak_lanjut"],
  PLACEHOLDER_WA: ["[NAMA_SISWA]", "[LINK_LAPORAN]"],
  KODE_GALAT_PUBLIK: ["tidak_berlaku", "batas_laju"],
};

let kontrakAsli = null;
let galatKontrak = null;
if (existsSync(BERKAS_KONTRAK)) {
  try {
    kontrakAsli = await import(pathToFileURL(BERKAS_KONTRAK).href);
  } catch (e) {
    galatKontrak = e;
  }
}
const kontrak = {
  POLA_TOKEN: kontrakAsli?.POLA_TOKEN ?? CADANGAN_KONTRAK.POLA_TOKEN,
  KUNCI_DATA_PUBLIK: kontrakAsli?.KUNCI_DATA_PUBLIK ?? CADANGAN_KONTRAK.KUNCI_DATA_PUBLIK,
  PLACEHOLDER_WA: kontrakAsli?.PLACEHOLDER_WA ?? CADANGAN_KONTRAK.PLACEHOLDER_WA,
  KODE_GALAT_PUBLIK: kontrakAsli?.KODE_GALAT_PUBLIK ?? CADANGAN_KONTRAK.KODE_GALAT_PUBLIK,
};

// ── Pemindai SQL ──────────────────────────────────────────────────────────────────────────
// Memahami literal '...' (dengan '' sebagai kutip), dollar-quote $tag$...$tag$, komentar baris
// dan blok. Isi dollar-quote adalah kode fungsi, jadi komentarnya ikut dibuang.

function tagDolarDi(sql, i) {
  const m = /^\$([A-Za-z_][A-Za-z0-9_]*)?\$/.exec(sql.slice(i, i + 80));
  return m ? m[0] : null;
}

function akhirLiteral(sql, i) {
  let j = i + 1;
  while (j < sql.length) {
    if (sql[j] === "'") {
      if (sql[j + 1] === "'") { j += 2; continue; }
      return j;
    }
    j += 1;
  }
  return sql.length - 1;
}

function buangKomentar(sql) {
  let hasil = "";
  let i = 0;
  while (i < sql.length) {
    const c = sql[i];
    const d = sql[i + 1];
    if (c === "-" && d === "-") {
      const akhir = sql.indexOf("\n", i);
      i = akhir === -1 ? sql.length : akhir;
      continue;
    }
    if (c === "/" && d === "*") {
      const akhir = sql.indexOf("*/", i + 2);
      i = akhir === -1 ? sql.length : akhir + 2;
      hasil += " ";
      continue;
    }
    if (c === "'") {
      const j = akhirLiteral(sql, i);
      hasil += sql.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === "$") {
      const tag = tagDolarDi(sql, i);
      if (tag) {
        const akhir = sql.indexOf(tag, i + tag.length);
        const isi = sql.slice(i + tag.length, akhir === -1 ? sql.length : akhir);
        hasil += tag + buangKomentar(isi) + tag;
        i = akhir === -1 ? sql.length : akhir + tag.length;
        continue;
      }
    }
    hasil += c;
    i += 1;
  }
  return hasil;
}

function pecahPernyataan(sqlBersih) {
  const hasil = [];
  let buf = "";
  let i = 0;
  while (i < sqlBersih.length) {
    const c = sqlBersih[i];
    if (c === "'") {
      const j = akhirLiteral(sqlBersih, i);
      buf += sqlBersih.slice(i, j + 1);
      i = j + 1;
      continue;
    }
    if (c === "$") {
      const tag = tagDolarDi(sqlBersih, i);
      if (tag) {
        const akhir = sqlBersih.indexOf(tag, i + tag.length);
        const ujung = akhir === -1 ? sqlBersih.length : akhir + tag.length;
        buf += sqlBersih.slice(i, ujung);
        i = ujung;
        continue;
      }
    }
    if (c === ";") {
      if (buf.trim()) hasil.push(buf.trim());
      buf = "";
      i += 1;
      continue;
    }
    buf += c;
    i += 1;
  }
  if (buf.trim()) hasil.push(buf.trim());
  return hasil;
}

const rapat = (s) => s.replace(/\s+/g, " ").trim();

// Isi kurung seimbang mulai dari indeks kurung buka; literal dilewati.
function isiKurung(teks, iBuka) {
  let dalam = 0;
  for (let i = iBuka; i < teks.length; i += 1) {
    const c = teks[i];
    if (c === "'") { i = akhirLiteral(teks, i); continue; }
    if (c === "(") dalam += 1;
    if (c === ")") {
      dalam -= 1;
      if (dalam === 0) return teks.slice(iBuka + 1, i);
    }
  }
  return teks.slice(iBuka + 1);
}

// Argumen tingkat atas dari isi kurung, dipisah koma di kedalaman nol.
function pisahArgumen(isi) {
  const hasil = [];
  let buf = "";
  let dalam = 0;
  for (let i = 0; i < isi.length; i += 1) {
    const c = isi[i];
    if (c === "'") {
      const j = akhirLiteral(isi, i);
      buf += isi.slice(i, j + 1);
      i = j;
      continue;
    }
    if (c === "(" || c === "[") dalam += 1;
    if (c === ")" || c === "]") dalam -= 1;
    if (c === "," && dalam === 0) { hasil.push(buf.trim()); buf = ""; continue; }
    buf += c;
  }
  if (buf.trim()) hasil.push(buf.trim());
  return hasil;
}

const TIPE_SINONIM = { integer: "int", int4: "int", bool: "boolean" };
function normalTipe(t) {
  const r = rapat(t.toLowerCase());
  return TIPE_SINONIM[r] ?? r;
}
// Daftar parameter bernama ("p_school text, p_kode text") -> "text, text".
function tipeDariParameter(daftar) {
  if (!daftar.trim()) return "";
  return pisahArgumen(daftar)
    .map((p) => {
      const tanpaBawaan = p.replace(/\s+default\s+[\s\S]*$/i, "").trim();
      const kata = tanpaBawaan.split(/\s+/);
      return normalTipe(kata.length > 1 ? kata.slice(1).join(" ") : kata[0]);
    })
    .join(", ");
}
// Daftar tipe saja ("text, text") -> dinormalkan.
function tipeDariDaftar(daftar) {
  if (!daftar.trim()) return "";
  return pisahArgumen(daftar).map(normalTipe).join(", ");
}
const peran = (s) => s.split(",").map((x) => x.trim().toLowerCase()).filter(Boolean);

// ── Baca berkas ───────────────────────────────────────────────────────────────────────────
const SEMUA_MIGRATION = readdirSync(DIR_MIGRATION).filter((n) => n.endsWith(".sql")).sort();
// Uji struktur membaca migration dasar (20261216) ditambah migration yang mendefinisikan ulang
// fungsi publik, supaya versi terbaru nir_rapor_publik tetap melewati semua pemeriksaan keamanan.
const MIGRATION_ULANG_PUBLIK = ["20261218100000_nir_tren_perkembangan.sql"];
const NAMA_NIR = SEMUA_MIGRATION.filter((n) => /^20261216\d{6}_nir_[a-z0-9_]+\.sql$/.test(n) || MIGRATION_ULANG_PUBLIK.includes(n));

const berkasNir = NAMA_NIR.map((nama) => {
  const mentah = readFileSync(join(DIR_MIGRATION, nama), "utf8");
  const bersih = buangKomentar(mentah);
  return { nama, mentah, bersih, pernyataan: pecahPernyataan(bersih) };
});
const semuaPernyataan = berkasNir.flatMap((b) => b.pernyataan.map((teks, urut) => ({ berkas: b.nama, urut, teks })));

const rollbackMentah = existsSync(BERKAS_ROLLBACK) ? readFileSync(BERKAS_ROLLBACK, "utf8") : "";
const rollbackPernyataan = pecahPernyataan(buangKomentar(rollbackMentah));

// Tabel
const RE_TABEL = /^create\s+table\s+(if\s+not\s+exists\s+)?public\.(nir_\w+)\s*\(/i;
const tabel = semuaPernyataan
  .map((p) => ({ ...p, m: RE_TABEL.exec(p.teks) }))
  .filter((p) => p.m)
  .map((p) => ({ nama: p.m[2], berkas: p.berkas, urut: p.urut, teks: p.teks, ifNotExists: Boolean(p.m[1]) }));
const namaTabel = tabel.map((t) => t.nama);

// Fungsi
const RE_FUNGSI = /^create\s+(or\s+replace\s+)?function\s+public\.(nir_\w+)\s*\(([^)]*)\)/i;
const fungsi = semuaPernyataan
  .map((p) => ({ ...p, m: RE_FUNGSI.exec(p.teks) }))
  .filter((p) => p.m)
  .map((p) => {
    const iDolar = p.teks.search(/\$[A-Za-z_]*\$/);
    const kepala = p.teks.slice(0, iDolar);
    const tag = /\$[A-Za-z_]*\$/.exec(p.teks.slice(iDolar))[0];
    const badan = p.teks.slice(iDolar + tag.length, p.teks.lastIndexOf(tag));
    const sp = /set\s+search_path\s*=\s*([^\n]*?)\s+as\s*$/i.exec(rapat(kepala) + " ") ||
      /set\s+search_path\s*=\s*(.*?)(?:\s+as\b|$)/i.exec(rapat(kepala));
    return {
      nama: p.m[2],
      tanda: `${p.m[2]}(${tipeDariParameter(p.m[3])})`,
      orReplace: Boolean(p.m[1]),
      berkas: p.berkas,
      kepala: rapat(kepala).toLowerCase(),
      badan,
      definer: /\bsecurity\s+definer\b/i.test(kepala),
      searchPath: sp ? sp[1].trim() : null,
      trigger: /\breturns\s+trigger\b/i.test(kepala),
    };
  });
const fungsiMenurutNama = new Map(fungsi.map((f) => [f.nama, f]));

// Revoke dan grant fungsi
const RE_REVOKE_FN = /^revoke\s+all\s+on\s+function\s+public\.(nir_\w+)\s*\(([^)]*)\)\s+from\s+(.+)$/i;
const RE_GRANT_FN = /^grant\s+execute\s+on\s+function\s+public\.(nir_\w+)\s*\(([^)]*)\)\s+to\s+(.+)$/i;
const revokeFungsi = new Map();
const grantFungsi = new Map();
for (const p of semuaPernyataan) {
  const t = rapat(p.teks);
  let m = RE_REVOKE_FN.exec(t);
  if (m) {
    const k = `${m[1]}(${tipeDariDaftar(m[2])})`;
    revokeFungsi.set(k, new Set([...(revokeFungsi.get(k) ?? []), ...peran(m[3])]));
  }
  m = RE_GRANT_FN.exec(t);
  if (m) {
    const k = `${m[1]}(${tipeDariDaftar(m[2])})`;
    grantFungsi.set(k, new Set([...(grantFungsi.get(k) ?? []), ...peran(m[3])]));
  }
}

// Grant tabel
const RE_GRANT_TABEL = /^grant\s+([\s\S]+?)\s+on\s+(?!function\b)(?:table\s+)?([\w.,\s]+?)\s+to\s+([\w\s,]+)$/i;
const grantTabel = semuaPernyataan
  .map((p) => RE_GRANT_TABEL.exec(rapat(p.teks)))
  .filter(Boolean)
  .map((m) => ({
    hak: m[1].toLowerCase(),
    tabel: m[2].split(",").map((x) => x.trim().replace(/^public\./i, "")),
    ke: peran(m[3]),
  }));

// Policy
const RE_POLICY = /^create\s+policy\s+(\w+)\s+on\s+public\.(\w+)\s+([\s\S]*)$/i;
const policy = semuaPernyataan
  .map((p) => ({ ...p, m: RE_POLICY.exec(p.teks) }))
  .filter((p) => p.m)
  .map((p) => ({ nama: p.m[1], tabel: p.m[2], sisa: p.m[3], teks: p.teks, berkas: p.berkas, urut: p.urut }));

// ── Daftar yang diharapkan (arsitektur.md bagian 3 dan 4) ─────────────────────────────────
const FUNGSI_ADMIN = ["nir_mulai_draf", "nir_simpan_draf_batch", "nir_tutup_draf", "nir_periksa_terbit",
  "nir_ikat_walas", "nir_terbitkan", "nir_tarik_terbit", "nir_atur_murid_aktif",
  "nir_setujui_tindak_lanjut", "nir_tolak_tindak_lanjut", "nir_tindak_lanjut_tinjauan"];
const HELPER_RLS = ["nir_boleh_kelola", "nir_kelas_saya", "nir_periode_saya", "nir_murid_saya", "nir_template_saya"];
const GRANT_DIHARAPKAN = new Map([
  ["nir_rapor_publik", ["anon", "authenticated"]],
  ["nir_ganti_token", ["authenticated"]],
  ["nir_saya", ["authenticated"]],
  ...HELPER_RLS.map((n) => [n, ["authenticated"]]),
  ...FUNGSI_ADMIN.map((n) => [n, ["authenticated"]]),
]);
const TABEL_DIHARAPKAN = ["nir_template", "nir_sekolah", "nir_periode", "nir_periode_admin", "nir_kelas",
  "nir_murid", "nir_murid_alias", "nir_siswa_periode", "nir_tindak_lanjut", "nir_template_wa",
  "nir_akses_log", "nir_rahasia", "nir_laju_klien"];
// Tabel tanpa grant dan tanpa policy apa pun: hanya disentuh fungsi SECURITY DEFINER.
const TABEL_TERTUTUP = ["nir_rahasia", "nir_laju_klien"];
const TABEL_DIBACA_WALAS = ["nir_periode", "nir_kelas", "nir_murid", "nir_siswa_periode", "nir_tindak_lanjut"];

// ── Uji ───────────────────────────────────────────────────────────────────────────────────

test("berkas migration nir ada dan urut naik", () => {
  assert.ok(NAMA_NIR.length >= 1, "tidak ada berkas supabase/migrations/20261216*_nir_*.sql");
  assert.deepEqual([...NAMA_NIR].sort(), NAMA_NIR);
  assert.equal(new Set(NAMA_NIR.map((n) => n.slice(0, 14))).size, NAMA_NIR.length, "stempel waktu ganda");
});

test("semua tabel rancangan dibuat, masing-masing dengan if not exists", () => {
  assert.deepEqual([...namaTabel].sort(), [...TABEL_DIHARAPKAN].sort());
  for (const t of tabel) assert.ok(t.ifNotExists, `${t.nama} tanpa if not exists`);
});

test("setiap create table public.nir_ diikuti enable row level security dan revoke di berkas yang sama", () => {
  for (const t of tabel) {
    const b = berkasNir.find((x) => x.nama === t.berkas);
    const sesudah = b.pernyataan.slice(t.urut + 1).map(rapat);
    assert.ok(
      sesudah.some((s) => new RegExp(`^alter table public\\.${t.nama} enable row level security$`, "i").test(s)),
      `${t.nama}: tidak ada enable row level security sesudah create table`,
    );
    assert.ok(
      sesudah.some((s) => {
        const m = /^revoke all on ([\w.,\s]+) from ([\w\s,]+)$/i.exec(s);
        if (!m) return false;
        const daftar = m[1].split(",").map((x) => x.trim().toLowerCase());
        const r = peran(m[2]);
        return daftar.includes(`public.${t.nama}`) && r.includes("anon") && r.includes("authenticated");
      }),
      `${t.nama}: tidak ada revoke all from anon, authenticated sesudah create table`,
    );
  }
});

test("tidak ada yang menonaktifkan RLS, view, atau materialized view", () => {
  for (const p of semuaPernyataan) {
    assert.ok(!/disable\s+row\s+level\s+security/i.test(p.teks), `${p.berkas}: disable row level security`);
    assert.ok(!/\bno\s+force\s+row\s+level/i.test(p.teks), `${p.berkas}: no force row level security`);
    assert.ok(!/create\s+(or\s+replace\s+)?(materialized\s+)?view\b/i.test(p.teks), `${p.berkas}: create view`);
    assert.ok(!/\bmaterialized\b/i.test(p.teks), `${p.berkas}: materialized`);
  }
});

test("anon hanya mendapat grant execute nir_rapor_publik; tidak ada policy atau grant ke anon/public", () => {
  for (const p of semuaPernyataan) {
    const t = rapat(p.teks);
    if (/^revoke\b/i.test(t)) continue;
    if (/^create\s+(or\s+replace\s+)?function\b/i.test(t)) continue;
    if (!/\banon\b/i.test(t)) continue;
    assert.match(
      t,
      /^grant execute on function public\.nir_rapor_publik\(text\) to anon, authenticated$/i,
      `${p.berkas}: menyebut anon di luar grant nir_rapor_publik: ${t.slice(0, 120)}`,
    );
  }
  for (const p of policy) {
    const m = /\bto\s+([a-z_]+(?:\s*,\s*[a-z_]+)*)/i.exec(p.sisa);
    assert.ok(m, `policy ${p.nama} tanpa klausa to`);
    assert.deepEqual(peran(m[1]), ["authenticated"], `policy ${p.nama} untuk peran selain authenticated`);
  }
  for (const g of grantTabel) assert.ok(!g.ke.includes("anon") && !g.ke.includes("public"), `grant tabel ke ${g.ke}`);
  for (const [k, r] of grantFungsi) assert.ok(!r.has("public"), `${k} di-grant ke public`);
  const keAnon = [...grantFungsi].filter(([, r]) => r.has("anon")).map(([k]) => k);
  assert.deepEqual(keAnon, ["nir_rapor_publik(text)"]);
});

test("setiap fungsi nir punya set search_path; SECURITY DEFINER memakai '' kecuali nir_boleh_kelola", () => {
  assert.ok(fungsi.length > 0);
  for (const f of fungsi) {
    assert.ok(f.searchPath, `${f.nama}: tanpa set search_path`);
    assert.ok(f.orReplace, `${f.nama}: create function tanpa or replace (tidak aman dijalankan ulang)`);
    if (!f.definer) continue;
    if (f.nama === "nir_boleh_kelola") {
      assert.equal(rapat(f.searchPath).toLowerCase(), "public, pg_temp");
    } else {
      assert.equal(f.searchPath, "''", `${f.nama}: SECURITY DEFINER wajib search_path = ''`);
    }
  }
  // Satu-satunya pemanggil is_admin_fammi() adalah pembungkus ber-search_path tetap (A7, K15).
  for (const f of fungsi) {
    if (f.nama === "nir_boleh_kelola") continue;
    assert.ok(!/is_admin_fammi\s*\(/i.test(f.badan), `${f.nama}: memanggil is_admin_fammi() langsung`);
  }
  for (const p of policy) assert.ok(!/is_admin_fammi\s*\(/i.test(p.teks), `policy ${p.nama} memanggil is_admin_fammi() langsung`);
});

test("setiap fungsi nir di-revoke dari public, dan grant execute hanya ke peran yang perlu", () => {
  for (const f of fungsi) {
    const r = revokeFungsi.get(f.tanda);
    assert.ok(r, `${f.tanda}: tidak ada revoke all on function ... from public`);
    assert.ok(r.has("public"), `${f.tanda}: revoke tanpa public`);
    const harap = GRANT_DIHARAPKAN.get(f.nama) ?? [];
    if (!harap.includes("anon")) assert.ok(r.has("anon"), `${f.tanda}: revoke tanpa anon`);
    if (harap.length === 0) assert.ok(r.has("authenticated"), `${f.tanda}: fungsi internal tanpa revoke authenticated`);
    const g = grantFungsi.get(f.tanda);
    assert.deepEqual(g ? [...g].sort() : [], [...harap].sort(), `${f.tanda}: grant execute tidak sesuai`);
  }
  for (const k of grantFungsi.keys()) {
    assert.ok(fungsi.some((f) => f.tanda === k), `grant ke fungsi yang tidak didefinisikan: ${k}`);
  }
  for (const n of GRANT_DIHARAPKAN.keys()) assert.ok(fungsiMenurutNama.has(n), `fungsi ${n} belum ada`);
});

test("SECURITY DEFINER yang bisa dipanggil lewat API memeriksa pemanggil atau token di dalam fungsi", () => {
  for (const f of fungsi) {
    if (!f.definer) continue;
    const dipanggilApi = GRANT_DIHARAPKAN.has(f.nama);
    if (!dipanggilApi) {
      // Internal atau fungsi trigger: tidak bisa dipanggil lewat API sama sekali.
      const r = revokeFungsi.get(f.tanda);
      assert.ok(r && r.has("anon") && r.has("authenticated"), `${f.nama}: definer internal masih terjangkau API`);
      continue;
    }
    if (FUNGSI_ADMIN.includes(f.nama)) {
      assert.match(
        f.badan,
        /^\s*(declare[\s\S]*?)?begin\s+if not public\.nir_boleh_kelola\(\) then\s+raise exception 'nir:bukan_admin';/i,
        `${f.nama}: pemeriksaan Admin Fammi bukan langkah pertama`,
      );
    } else if (f.nama === "nir_rapor_publik") {
      assert.ok(f.badan.includes("'^[A-Za-z0-9_-]{22}$'"), "nir_rapor_publik: token tidak divalidasi pola");
    } else if (f.nama === "nir_boleh_kelola") {
      assert.match(f.badan, /public\.is_admin_fammi\(\)/);
    } else {
      assert.match(
        f.badan,
        /auth\.uid\(\)|public\.nir_kelas_saya\(\)|public\.nir_murid_saya\(\)|public\.nir_periode_saya\(\)/,
        `${f.nama}: tidak memeriksa pemanggil`,
      );
    }
  }
});

test("entitlement: school_modules_modul_check masih memuat semua modul lama ditambah nir", () => {
  const lama = SEMUA_MIGRATION.filter((n) => n < NAMA_NIR[0])
    .map((n) => ({ n, isi: readFileSync(join(DIR_MIGRATION, n), "utf8") }))
    .filter((x) => /school_modules_modul_check/.test(x.isi) && /unnest\(array\[/i.test(x.isi));
  assert.ok(lama.length > 0, "migration lama yang menyentuh school_modules_modul_check tidak ditemukan");
  const terakhir = lama[lama.length - 1];
  const ambilDaftar = (isi) => {
    const m = /unnest\(array\[([^\]]+)\]\)/i.exec(buangKomentar(isi));
    return m ? [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]) : null;
  };
  const daftarLama = ambilDaftar(terakhir.isi);
  assert.ok(daftarLama && daftarLama.length > 0, `daftar modul di ${terakhir.n} tidak terbaca`);

  const migrasiModul = berkasNir.filter((b) => /school_modules_modul_check/.test(b.bersih));
  assert.equal(migrasiModul.length, 1, "perluasan constraint wajib di tepat satu berkas nir");
  const daftarBaru = ambilDaftar(migrasiModul[0].mentah);
  for (const m of daftarLama) assert.ok(daftarBaru.includes(m), `modul lama '${m}' (dari ${terakhir.n}) hilang`);
  assert.ok(daftarBaru.includes("nir"), "modul 'nir' belum ditambahkan");
  assert.match(rapat(migrasiModul[0].bersih), /select distinct modul from public\.school_modules where modul is not null/i,
    "pola do $$ wajib membaca ulang nilai yang sudah ada di data");

  // Rollback memasang ulang daftar yang sama dengan migration lama, tanpa nir.
  const daftarRollback = ambilDaftar(rollbackMentah);
  assert.ok(daftarRollback, "rollback tidak memasang ulang constraint");
  assert.deepEqual([...daftarRollback].sort(), [...daftarLama].sort());
});

test("nir_data_publik memuat persis KUNCI_DATA_PUBLIK, dan nir_rapor_publik hanya lewat allowlist itu", () => {
  const f = fungsiMenurutNama.get("nir_data_publik");
  assert.ok(f, "nir_data_publik belum ada");
  const iBuka = f.badan.indexOf("jsonb_build_object(") + "jsonb_build_object".length;
  const arg = pisahArgumen(isiKurung(f.badan, iBuka));
  assert.equal(arg.length % 2, 0, "argumen jsonb_build_object tidak berpasangan");
  const kunci = arg.filter((_, i) => i % 2 === 0).map((a) => {
    const m = /^'([a-z_]+)'$/.exec(a);
    assert.ok(m, `kunci tingkat atas bukan literal: ${a}`);
    return m[1];
  });
  assert.deepEqual(kunci, kontrak.KUNCI_DATA_PUBLIK);
  // Setiap nilai disaring jenisnya; tidak ada kunci yang diteruskan apa adanya dari data kiriman.
  arg.filter((_, i) => i % 2 === 1).forEach((nilai, i) => {
    assert.ok(!/^d\s*->\s*'[a-z_]+'$/.test(rapat(nilai)), `${kunci[i]} diteruskan tanpa saringan jenis`);
  });
  assert.ok(!/\b[kit]\s*->\s*'[a-z_]+'\s*[,)]/.test(f.badan.replace(/public\.nir_jenis\([^()]*\)/g, "")),
    "sub-kunci karakter/indikator/tindak_lanjut diteruskan tanpa saringan jenis");

  const r = fungsiMenurutNama.get("nir_rapor_publik");
  assert.ok(r.badan.includes("public.nir_data_publik(sp.data)"), "data siswa tidak lewat nir_data_publik");
  assert.ok(!/to_jsonb\s*\(/i.test(r.badan), "nir_rapor_publik memakai to_jsonb(baris) utuh");
  assert.ok(!/select\s+\*/i.test(r.badan), "nir_rapor_publik memakai select *");
  assert.ok(r.badan.includes("'template', public.nir_template_publik(p.template_tampil)"),
    "template publik tidak lewat daftar putih nir_template_publik");
  assert.ok(!/'template',\s*p\.template_tampil\b/.test(r.badan), "template_tampil dikirim utuh");
  assert.ok(/t\.status\s*=\s*'disetujui'/.test(r.badan), "tindak lanjut publik tidak disaring status disetujui");
  assert.ok(/p\.status\s*=\s*'terbit'/.test(r.badan), "periode publik tidak disaring status terbit");
});

// Daftar kunci di dalam array['...'] sesudah posisi tertentu di badan fungsi.
function larikSesudah(badan, penanda) {
  const i = badan.indexOf(penanda);
  assert.ok(i >= 0, `penanda ${penanda} tidak ada`);
  const m = /array\[([^\]]*)\]/.exec(badan.slice(i));
  return [...m[1].matchAll(/'([^']+)'/g)].map((x) => x[1]);
}

test("template publik: daftar putih sama dengan templateTampil(), nir_mulai_draf menolak kunci lain (K07)", async (t) => {
  const f = fungsiMenurutNama.get("nir_template_publik");
  assert.ok(f, "nir_template_publik belum ada");
  const atas = larikSesudah(f.badan, "public.nir_pilih_kunci(t,");
  const tl = larikSesudah(f.badan, "'tindak_lanjut',");
  const aturan = larikSesudah(f.badan, "'aturan',");
  assert.ok(!atas.includes("pesan_wa_bawaan"), "pesan_wa_bawaan ikut ke publik");
  assert.match(f.badan, /\(t -> 'tampilan'\) - 'pesan_wa_bawaan'/, "pesan_wa_bawaan di dalam tampilan tidak dibuang");

  const mulai = fungsiMenurutNama.get("nir_mulai_draf").badan;
  assert.match(rapat(mulai), /\(p_template_tampil - 'pesan_wa_bawaan'\) is distinct from public\.nir_template_publik\(p_template_tampil\)/,
    "nir_mulai_draf tidak memakai daftar putih template");

  const berkasTemplate = join(AKAR, "web", "src", "pages", "nir", "lib", "template.js");
  const berkasFixture = join(AKAR, "web", "src", "pages", "nir", "lib", "__fixtures__", "template-telkom.json");
  if (!existsSync(berkasTemplate) || !existsSync(berkasFixture)) {
    t.skip("lib/template.js atau fixture template Telkom belum ada (milik nir-mesin)");
    return;
  }
  const { templateTampil } = await import(pathToFileURL(berkasTemplate).href);
  const tampil = templateTampil(JSON.parse(readFileSync(berkasFixture, "utf8")));
  const urut = (a) => [...a].sort();
  assert.deepEqual(urut([...atas, "tampilan", "tindak_lanjut", "aturan", "pesan_wa_bawaan"]), urut(Object.keys(tampil)),
    "kunci tingkat atas nir_template_publik berbeda dari templateTampil()");
  assert.deepEqual(urut(tl), urut(Object.keys(tampil.tindak_lanjut)), "sub-kunci tindak_lanjut berbeda");
  assert.deepEqual(urut(aturan), urut(Object.keys(tampil.aturan)), "sub-kunci aturan berbeda");
  assert.ok(!("pesan_wa_bawaan" in tampil.tampilan), "templateTampil() menaruh pesan_wa_bawaan di dalam tampilan");
});

test("logo_url hanya dari bucket school-logos proyek ini (K26, K11)", () => {
  const isi = readFileSync(join(AKAR, "web", "src", "lib", "supabase.js"), "utf8");
  const m = /https:\/\/([a-z0-9]{20})\.supabase\.co/.exec(isi);
  assert.ok(m, "ref proyek tidak terbaca dari web/src/lib/supabase.js");
  const mulai = fungsiMenurutNama.get("nir_mulai_draf").badan;
  assert.ok(mulai.includes(`'^https://${m[1]}\\.supabase\\.co/storage/v1/object/public/school-logos/`),
    "pola logo tidak dikunci ke ref proyek");
  assert.ok(!/\[a-z0-9\]\{20\}\\\.supabase/.test(mulai), "pola logo masih menerima proyek Supabase mana pun");
});

// nir_rapor_publik lapis 1: 20 gagal per klien per 15 menit hanya diperiksa di cabang token tidak
// ditemukan, berlaku untuk klien berkepala IP maupun ember bersama, dan tidak ada jawaban apa pun
// di depan pencarian. Dengan begitu tautan sah tetap terbuka bagi orang tua yang berbagi IP publik
// (CGNAT operator seluler, Wi-Fi sekolah) dengan orang yang mengirim token acak.
const SYARAT_KLIEN = "(select coalesce(sum(l.jumlah), 0) from public.nir_laju_klien l where l.klien = v_klien and l.jendela > v_menit - interval '15 minutes') >= 20";
function periksaLapisKlien(b) {
  const masalah = [];
  const iCari = b.indexOf("from public.nir_murid m");
  const iGagal = b.indexOf("if v_murid is null then");
  const iTidakBerlaku = b.indexOf("'kode', 'tidak_berlaku'");
  if (iCari < 0 || iGagal < iCari || iTidakBerlaku < iGagal) {
    return ["pencarian atau cabang token tidak ditemukan tidak dikenali"];
  }
  const depan = b.slice(0, iCari);
  if (/\breturn\b/.test(depan)) masalah.push("ada jawaban sebelum pencarian, token sah bisa tertahan");
  if (depan.includes("from public.nir_laju_klien l")) masalah.push("penghitung per klien dibaca sebelum pencarian");
  const baca = b.split("from public.nir_laju_klien l").length - 1;
  if (baca !== 1) masalah.push(`penghitung per klien dibaca di ${baca} tempat, bukan satu`);
  const cabang = b.slice(iGagal, iTidakBerlaku);
  const iTahan = cabang.indexOf("v_tahan :=");
  const iSyarat = cabang.indexOf(`or ${SYARAT_KLIEN};`);
  const iHitung = cabang.indexOf("insert into public.nir_laju_klien");
  if (iSyarat < 0) {
    masalah.push("syarat 20 gagal per klien (tanpa pembatas jenis klien) tidak ada di v_tahan");
  } else if (!(iTahan >= 0 && iTahan < iSyarat && iSyarat < iHitung)) {
    masalah.push("syarat per klien tidak diputuskan di v_tahan sebelum penghitung bertambah");
  }
  return masalah;
}

test("nir_rapor_publik: lapis 1 hanya untuk token tidak ditemukan, token sah tidak tertahan IP bersama (mutasi)", () => {
  const b = rapat(fungsiMenurutNama.get("nir_rapor_publik").badan);
  const CARI = "select m.id, m.school_id into v_murid, v_school";
  ujiMutasi(b, periksaLapisKlien, {
    // Bentuk sebelum temuan CGNAT: klien ditahan sebelum pencarian, termasuk dengan token sah.
    "kembali sebelum pencarian": (s) => s.replace(CARI,
      `if not v_bersama and ${SYARAT_KLIEN} then return jsonb_build_object('ok', false, 'kode', 'batas_laju'); end if; ${CARI}`),
    "jawaban apa pun sebelum pencarian": (s) => s.replace(CARI,
      `if v_token is null then return jsonb_build_object('ok', false, 'kode', 'batas_laju'); end if; ${CARI}`),
    "hanya ember bersama": (s) => s.replace(`or ${SYARAT_KLIEN};`, `or (v_bersama and ${SYARAT_KLIEN});`),
    "hanya klien berkepala IP": (s) => s.replace(`or ${SYARAT_KLIEN};`, `or (not v_bersama and ${SYARAT_KLIEN});`),
    "syarat per klien dihapus": (s) => s.replace(` or ${SYARAT_KLIEN};`, ";"),
    "batas dilonggarkan": (s) => s.replace(`or ${SYARAT_KLIEN};`, `or ${SYARAT_KLIEN.replace(">= 20", ">= 200")};`),
  });
});

test("nir_rapor_publik: galat seragam, batas laju, log tanpa token", () => {
  const r = fungsiMenurutNama.get("nir_rapor_publik");
  const kodeGagal = [...r.badan.matchAll(/'ok',\s*false,\s*'kode',\s*'([a-z_]+)'/g)].map((m) => m[1]);
  assert.deepEqual([...new Set(kodeGagal)].sort(), [...kontrak.KODE_GALAT_PUBLIK].sort());
  assert.ok(!/raise\s+exception/i.test(r.badan), "fungsi publik tidak boleh melempar galat");
  assert.match(r.badan, />=\s*20\b/, "batas per klien tidak ada");
  assert.match(r.badan, />=\s*500\b/, "batas global tidak ada");
  assert.match(r.badan, />=\s*60\b/, "batas pembukaan sah per murid tidak ada");
  assert.match(r.badan, /interval '90 days'/, "masa simpan log 90 hari tidak ada");

  // Urutan: batas per klien dan batas global hanya untuk token tidak ditemukan (sesudah pencarian);
  // batas pembukaan sah per (murid, klien) sebelum agregasi. Token sah tidak pernah tertahan lapis 1
  // maupun lapis 2, supaya satu IP bersama (CGNAT, Wi-Fi sekolah) tidak mematikan tautan sah.
  const b = rapat(r.badan);
  assert.deepEqual(periksaLapisKlien(b), [], periksaLapisKlien(b).join("; "));
  const iCari = b.indexOf("from public.nir_murid m");
  const iGagal = b.indexOf("if v_murid is null then");
  const iGlobal = b.search(/>= 500/);
  const iTidakBerlaku = b.indexOf("'kode', 'tidak_berlaku'");
  const iSah = b.search(/if v_ok_klien >= 60 then return jsonb_build_object\('ok', false, 'kode', 'batas_laju'\)/);
  const iAgregasi = b.indexOf("public.nir_data_publik(sp.data)");
  assert.ok(iCari < iGagal && iGagal < iGlobal && iGlobal < iTidakBerlaku, "batas global tidak berada di cabang token tidak ditemukan");
  assert.ok(iSah > iTidakBerlaku && iSah < iAgregasi, "batas pembukaan sah tidak di antara pencarian dan agregasi");
  assert.match(b, /v_bersama := v_klien = public\.nir_hmac\('ip:tanpa-ip'\)/, "ember bersama tanpa-ip tidak dikenali");
  // Lapis 1 tidak lagi dihitung dari log, karena log berhenti mencatat kegagalan selama lapis 2 aktif.
  assert.ok(!/jenis = 'buka_gagal' and klien = v_klien/.test(b), "batas per klien masih dihitung dari nir_akses_log");
  assert.match(b, /delete from public\.nir_laju_klien where jendela <= v_menit - interval '15 minutes'/,
    "penghitung lama tidak dibuang");
});

test("nir_rapor_publik: penghitung lapis 1 tetap bertambah selama batas global aktif", () => {
  const b = rapat(fungsiMenurutNama.get("nir_rapor_publik").badan);
  const iGagal = b.indexOf("if v_murid is null then");
  const iTidakBerlaku = b.indexOf("'kode', 'tidak_berlaku'");
  const cabang = b.slice(iGagal + "if v_murid is null then".length, iTidakBerlaku);
  const iHitung = cabang.search(/insert into public\.nir_laju_klien as l \(klien, jendela, jumlah\) values \(v_klien, v_menit, 1\) on conflict \(klien, jendela\) do update set jumlah = l\.jumlah \+ 1/);
  const iTahan = cabang.indexOf("if v_tahan then return jsonb_build_object('ok', false, 'kode', 'batas_laju')");
  assert.ok(iHitung >= 0, "kegagalan tidak di-upsert ke nir_laju_klien");
  assert.ok(iTahan >= 0, "lapis 2 tidak memakai v_tahan");
  assert.ok(iHitung < iTahan, "penghitung lapis 1 baru bertambah sesudah lapis 2 menolak");
  // Upsert penghitung tidak boleh berada di dalam cabang bersyarat apa pun.
  assert.ok(!/\bif\b/i.test(cabang.slice(0, iHitung)), "upsert penghitung berada di dalam if");
  assert.match(cabang.slice(0, iHitung), /^\s*v_tahan := \(\(select coalesce\(sum\(jumlah\), 0\) from public\.nir_akses_log where jenis = 'buka_gagal'/,
    "keputusan lapis 2 tidak diambil sebelum penghitung bertambah");
  // Batas global ikut menghitung ringkasan ember tanpa-ip.
  assert.match(cabang, /select coalesce\(sum\(jumlah\), 0\) from public\.nir_akses_log where jenis = 'gagal_tanpa_ip'/);
  // Ember tanpa-ip: satu baris ringkasan per menit, ditulis sebelum lapis 2 menolak; baris
  // buka_gagal satu per satu hanya untuk klien berkepala IP dan hanya bila tidak tertahan.
  const iRingkas = cabang.search(/if v_bersama then insert into public\.nir_akses_log as g \(jenis, klien, waktu, jumlah\) values \('gagal_tanpa_ip', v_klien, v_menit, 1\) on conflict \(waktu\) where jenis = 'gagal_tanpa_ip' do update set jumlah = g\.jumlah \+ 1; end if;/);
  assert.ok(iRingkas > iHitung && iRingkas < iTahan, "ringkasan per menit ember tanpa-ip tidak ditulis sebelum lapis 2 menolak");
  assert.match(cabang.slice(iTahan), /end if; if not v_bersama then insert into public\.nir_akses_log as g \(jenis, klien, waktu, jumlah\) values \('buka_gagal', v_klien, v_menit, 1\) on conflict \(klien, waktu\) where jenis = 'buka_gagal' do update set jumlah = g\.jumlah \+ 1; end if;/,
    "ringkasan buka_gagal per (klien, menit) tidak dibatasi ke klien berkepala IP di luar batas");
  const ringkasGagal = semuaPernyataan.map((p) => rapat(p.teks)).find((s) =>
    /^create unique index if not exists \w+ on public\.nir_akses_log \(klien, waktu\) where jenis = 'buka_gagal'$/i.test(s));
  assert.ok(ringkasGagal, "indeks unik sasaran on conflict ringkasan buka_gagal tidak ada");
  assert.match(rapat(fungsiMenurutNama.get("nir_rapor_publik").badan),
    /delete from public\.nir_akses_log where jenis in \('buka_gagal', 'gagal_tanpa_ip'\) and waktu < now\(\) - interval '14 days'/,
    "masa simpan kegagalan 14 hari tidak ada");
  const ringkas = semuaPernyataan.map((p) => rapat(p.teks)).find((s) =>
    /^create unique index if not exists \w+ on public\.nir_akses_log \(waktu\) where jenis = 'gagal_tanpa_ip'$/i.test(s));
  assert.ok(ringkas, "indeks unik sasaran on conflict ringkasan tanpa-ip tidak ada");
});

test("nir_rapor_publik: lapis 3 per (murid, klien), hitungan lintas klien hanya tanda di log", () => {
  const b = rapat(fungsiMenurutNama.get("nir_rapor_publik").badan);
  assert.match(b, /select count\(\*\) filter \(where klien = v_klien\), count\(\*\) into v_ok_klien, v_ok_murid from public\.nir_akses_log where jenis = 'buka_ok' and murid_id = v_murid and waktu > now\(\) - interval '15 minutes'/,
    "lapis 3 tidak dihitung per (murid, klien)");
  assert.ok(!/if v_ok_murid >= 60 then return/.test(b), "hitungan lintas klien menahan pembukaan");
  const tanda = /if v_ok_murid >= 60 and not exists \(select 1 from public\.nir_akses_log where jenis = 'murid_ramai' and murid_id = v_murid and waktu > now\(\) - interval '15 minutes'\) then (.*?) end if;/.exec(b);
  assert.ok(tanda, "tanda murid_ramai tidak ada atau tidak dibatasi satu per 15 menit");
  assert.match(tanda[1], /^insert into public\.nir_akses_log \(jenis, klien, school_id, murid_id, jumlah\) values \('murid_ramai'/);
  assert.ok(!/\breturn\b/.test(tanda[1]), "tanda murid_ramai menolak pembukaan");
});

test("nir_rapor_publik: log tanpa token; nir_akses_log dan nir_laju_klien tanpa IP mentah", () => {
  const r = fungsiMenurutNama.get("nir_rapor_publik");
  const insertLog = [...r.badan.matchAll(/insert into public\.nir_akses_log(?:\s+as\s+\w+)?\s*\(([^)]*)\)\s*values\s*\(([^)]*)\)/gi)];
  assert.ok(insertLog.length >= 4, "gagal, ringkasan tanpa-ip, tanda, dan berhasil wajib dicatat");
  for (const m of insertLog) {
    assert.ok(!/token/i.test(m[1] + m[2]), "token masuk nir_akses_log");
    assert.ok(/klien/.test(m[1]), "log pembukaan tanpa HMAC klien");
  }
  for (const nama of ["nir_akses_log", "nir_laju_klien"]) {
    const t = tabel.find((x) => x.nama === nama);
    assert.ok(t, `${nama} tidak dibuat`);
    assert.ok(!/\btoken\b/i.test(t.teks), `${nama} punya kolom token`);
    assert.ok(!/\b(ip|user_agent|nama)\b\s+text/i.test(t.teks), `${nama} menyimpan IP mentah, user agent, atau nama`);
    assert.ok(t.teks.includes("klien ~ '^[0-9a-f]{64}$'"), `${nama}: klien bukan HMAC heksadesimal`);
  }
  const laju = rapat(tabel.find((x) => x.nama === "nir_laju_klien").teks);
  assert.match(laju, /primary key \(klien, jendela\)/, "nir_laju_klien bukan satu baris per (klien, jendela)");

  // Jenis log: daftar di create table sama dengan daftar yang dipasang ulang untuk tabel lama.
  const daftarJenis = (s) => [...s.matchAll(/'([a-z_]+)'/g)].map((m) => m[1]).sort();
  const log = tabel.find((x) => x.nama === "nir_akses_log").teks;
  const mJenis = /jenis\s+text not null check\s*\(/i.exec(log);
  const diTabel = daftarJenis(isiKurung(log, mJenis.index + mJenis[0].length - 1));
  const pasangUlang = semuaPernyataan.map((p) => p.teks).find((s) => /add constraint nir_akses_log_jenis_check/i.test(s));
  assert.ok(pasangUlang, "constraint jenis tidak dipasang ulang untuk tabel dari versi lama");
  const iPasang = pasangUlang.search(/add constraint nir_akses_log_jenis_check\s+check\s*\(/i);
  const diPasang = daftarJenis(isiKurung(pasangUlang, pasangUlang.indexOf("(", iPasang)));
  assert.deepEqual(diPasang, diTabel, "daftar jenis nir_akses_log tidak sama di create table dan pasang ulang");
  for (const j of ["buka_ok", "buka_gagal", "gagal_tanpa_ip", "murid_ramai"]) assert.ok(diTabel.includes(j), `jenis ${j} tidak ada`);
});

test("tindak_lanjut siswa: baca hanya butir objek, simpan menolak butir lain (masukan_tidak_sah)", () => {
  // jsonb_to_recordset melempar galat pada butir bukan objek; fungsi publik tidak boleh melempar.
  for (const nama of ["nir_rapor_publik", "nir_penghalang_terbit"]) {
    const b = rapat(fungsiMenurutNama.get(nama).badan);
    assert.ok(!/jsonb_to_recordset\(case when jsonb_typeof\(sp\.data -> 'tindak_lanjut'\)/.test(b),
      `${nama}: tindak_lanjut masih dibaca lewat jsonb_to_recordset`);
    const m = /jsonb_array_elements\(case when jsonb_typeof\(sp\.data -> 'tindak_lanjut'\) = 'array' then sp\.data -> 'tindak_lanjut' else '\[\]'::jsonb end\) as e\(tl\)/.exec(b);
    assert.ok(m, `${nama}: tindak_lanjut tidak dibaca lewat jsonb_array_elements`);
    assert.match(b.slice(m.index), /^.{0,400}?jsonb_typeof\(e\.tl\) = 'object'/, `${nama}: butir tindak_lanjut tidak disaring jsonb_typeof = 'object'`);
  }
  const simpan = rapat(fungsiMenurutNama.get("nir_simpan_draf_batch").badan);
  const iCabang = simpan.indexOf("elsif p_jenis = 'siswa_periode' then");
  const iInsert = simpan.indexOf("insert into public.nir_siswa_periode");
  const cabang = simpan.slice(iCabang, iInsert);
  assert.match(cabang, /where jsonb_typeof\(b -> 'data'\) is distinct from 'object'\) then raise exception 'nir:masukan_tidak_sah'/,
    "data siswa bukan objek tidak ditolak");
  assert.match(cabang, /\(b -> 'data'\) \? 'tindak_lanjut' and \(jsonb_typeof\(b -> 'data' -> 'tindak_lanjut'\) is distinct from 'array' or exists \(select 1 from jsonb_array_elements\(.*?\) t where jsonb_typeof\(t\) <> 'object'\)\)\) then raise exception 'nir:masukan_tidak_sah'/,
    "butir tindak_lanjut bukan objek tidak ditolak");
});

test("token: pola sama dengan POLA_TOKEN, 16 byte acak, dibuat server", () => {
  const pola = `'${kontrak.POLA_TOKEN.source}'`;
  const murid = tabel.find((t) => t.nama === "nir_murid");
  assert.ok(murid.teks.includes(`token ~ ${pola}`), "check token nir_murid tidak sama dengan POLA_TOKEN");
  assert.match(murid.teks, /token\s+text\s+not\s+null\s+unique/i, "token tanpa indeks unik");
  assert.ok(fungsiMenurutNama.get("nir_rapor_publik").badan.includes(pola));
  assert.ok(fungsiMenurutNama.get("nir_terbitkan").badan.includes(pola));
  assert.match(fungsiMenurutNama.get("nir_token_baru").badan, /extensions\.gen_random_bytes\(16\)/);
  assert.match(fungsiMenurutNama.get("nir_murid_isi_token").badan, /new\.token\s*:=\s*public\.nir_token_baru\(\)/);
  assert.ok(semuaPernyataan.some((p) =>
    /^create trigger nir_murid_isi_token before insert on public\.nir_murid\b/i.test(rapat(p.teks))));
  // Parameter ganti tautan hanya id murid (K03).
  assert.equal(fungsiMenurutNama.get("nir_ganti_token").tanda, "nir_ganti_token(uuid)");
});

test("tidak ada pemanggilan fungsi buatan sendiri di dalam CHECK (C16)", () => {
  for (const t of tabel) {
    const re = /\bcheck\s*\(/gi;
    let m;
    while ((m = re.exec(t.teks))) {
      const isi = isiKurung(t.teks, m.index + m[0].length - 1);
      assert.ok(!/\bpublic\.\w+\s*\(/i.test(isi), `${t.nama}: CHECK memanggil fungsi public: ${rapat(isi).slice(0, 80)}`);
      assert.ok(!/\bnir_\w+\s*\(/i.test(isi), `${t.nama}: CHECK memanggil fungsi nir_`);
    }
  }
});

test("placeholder WhatsApp wajib ada di constraint nir_template dan nir_template_wa (C9)", () => {
  for (const nama of ["nir_template", "nir_template_wa"]) {
    const t = tabel.find((x) => x.nama === nama);
    for (const ph of kontrak.PLACEHOLDER_WA) {
      assert.ok(t.teks.includes(`'${ph}') > 0`), `${nama}: placeholder ${ph} tidak diwajibkan`);
    }
    assert.ok(t.teks.includes("'\\[(USERNAME|PASSWORD)\\]'"), `${nama}: placeholder akun tidak ditolak`);
  }
});

test("nir_klien hanya membaca cf-connecting-ip, lalu ember bersama tanpa-ip (K05)", () => {
  const f = fungsiMenurutNama.get("nir_klien");
  // x-forwarded-for dan x-real-ip bisa diisi klien sendiri untuk berganti ember tiap permintaan.
  assert.ok(!/x-forwarded-for/i.test(f.badan), "nir_klien membaca x-forwarded-for");
  assert.ok(!/x-real-ip/i.test(f.badan), "nir_klien membaca x-real-ip");
  const header = [...f.badan.matchAll(/v_h\s*->>\s*'([^']+)'/g)].map((m) => m[1]);
  assert.deepEqual(header, ["cf-connecting-ip"], "nir_klien membaca header selain cf-connecting-ip");
  assert.match(rapat(f.badan), /v_ip := nullif\(trim\(v_h ->> 'cf-connecting-ip'\), ''\);/);
  assert.match(f.badan, /public\.nir_hmac\(/);
});

// ── Pemeriksa yang diuji dengan mutasi ────────────────────────────────────────────────────
// Setiap pemeriksa mengembalikan daftar masalah untuk badan fungsi yang sudah dirapatkan. Uji
// menjalankannya pada badan asli (wajib kosong) dan pada beberapa mutasi badan itu (wajib
// menemukan masalah), supaya terbukti pemeriksa menangkap kemunduran yang dimaksud.

const ATURAN_EMBER_KLIEN =
  /v_ip := nullif\(trim\(v_h ->> 'cf-connecting-ip'\), ''\); if v_ip is null or pg_catalog\.length\(v_ip\) > (\d+) then v_ip := 'tanpa-ip'; else begin v_net := v_ip::inet; (.*?) exception when others then v_ip := 'tanpa-ip'; end; end if; return public\.nir_hmac\('ip:' \|\| v_ip\);/;

// nir_klien: header kosong, lebih dari 45 karakter, atau gagal di-cast ke inet masuk ember
// bersama 'tanpa-ip', tidak pernah dipakai apa adanya.
function periksaEmberKlien(b) {
  const masalah = [];
  const m = ATURAN_EMBER_KLIEN.exec(b);
  if (!m) return ["urutan header -> batas panjang -> cast inet -> ember tanpa-ip -> HMAC tidak ditemukan"];
  if (Number(m[1]) !== 45) masalah.push(`batas panjang ${m[1]}, bukan 45`);
  if (/\bexception\b|\breturn\b/.test(m[2])) masalah.push("penangkap galat atau return lain di tengah normalisasi");
  if (!/^if pg_catalog\.family\(v_net\) = 6 .* else v_ip := pg_catalog\.host\(v_net\); end if;$/.test(m[2])) {
    masalah.push("nilai sah tidak selalu ditulis ulang dalam bentuk kanonik host()");
  }
  // Tidak ada penangkap galat lain yang membiarkan v_ip tetap berisi header mentah.
  if (/exception when others then null;/.test(b.slice(b.indexOf("v_net := v_ip::inet;")))) {
    masalah.push("galat cast ditelan dan header mentah dipakai apa adanya");
  }
  if ((b.match(/v_ip :=/g) ?? []).length !== 5) masalah.push("ada penugasan v_ip lain di luar urutan yang diharapkan");
  return masalah;
}

// nir_rapor_publik: pencatatan buka_ok dibatasi 300 per murid per 15 menit lintas klien, dan
// batas itu hanya menahan pencatatan; rapor tetap dikirim.
function periksaBatasCatatBukaOk(b) {
  const masalah = [];
  if (!/select count\(\*\) filter \(where klien = v_klien\), count\(\*\) into v_ok_klien, v_ok_murid from public\.nir_akses_log where jenis = 'buka_ok' and murid_id = v_murid and waktu > now\(\) - interval '15 minutes'/.test(b)) {
    masalah.push("v_ok_murid bukan hitungan buka_ok per murid lintas klien dalam 15 menit");
  }
  const sisip = [...b.matchAll(/insert into public\.nir_akses_log \([^)]*\) values \('buka_ok'/g)];
  if (sisip.length !== 1) masalah.push(`baris buka_ok disisipkan di ${sisip.length} tempat, bukan satu`);
  const m = /if v_ok_murid < (\d+) then insert into public\.nir_akses_log \(jenis, klien, school_id, murid_id\) values \('buka_ok', v_klien, v_school, v_murid\); end if; return v_hasil; end$/.exec(b);
  if (!m) {
    masalah.push("sisipan buka_ok tidak dibungkus if v_ok_murid < N tepat sebelum return v_hasil");
  } else if (Number(m[1]) !== 300) {
    masalah.push(`batas pencatatan ${m[1]}, bukan 300`);
  }
  // Batas pencatatan tidak boleh berubah jadi penolakan.
  if (/if v_ok_murid\s*(?:>=|>|<|<=|=)\s*\d+ then return\b/.test(b)) masalah.push("hitungan per murid menahan tampilan");
  const iSah = b.search(/if v_ok_klien >= 60 then return/);
  const iTolakTerakhir = b.lastIndexOf("'kode', 'batas_laju'");
  if (iSah < 0 || iTolakTerakhir > b.indexOf("public.nir_data_publik(sp.data)")) {
    masalah.push("ada penolakan batas_laju sesudah agregasi");
  }
  return masalah;
}

function ujiMutasi(asli, periksa, mutasi) {
  assert.deepEqual(periksa(asli), [], `badan asli melanggar: ${periksa(asli).join("; ")}`);
  for (const [nama, ubah] of Object.entries(mutasi)) {
    const hasil = ubah(asli);
    assert.notEqual(hasil, asli, `mutasi "${nama}" tidak mengubah apa pun; pola mutasi sudah usang`);
    assert.ok(periksa(hasil).length > 0, `mutasi "${nama}" lolos dari pemeriksa`);
  }
}

test("nir_klien: header bukan IP, kosong, atau lebih dari 45 karakter masuk ember tanpa-ip (K05, RA10, mutasi)", () => {
  const b = rapat(fungsiMenurutNama.get("nir_klien").badan);
  ujiMutasi(b, periksaEmberKlien, {
    // Perilaku lama: galat cast ditelan, header palsu acak jadi ember baru tiap permintaan.
    "galat cast ditelan": (s) => s.replace("exception when others then v_ip := 'tanpa-ip'; end;", "exception when others then null; end;"),
    "tanpa batas panjang": (s) => s.replace("if v_ip is null or pg_catalog.length(v_ip) > 45 then", "if v_ip is null then"),
    "batas panjang dilonggarkan": (s) => s.replace("pg_catalog.length(v_ip) > 45", "pg_catalog.length(v_ip) > 200"),
    "header kosong tidak ditangani": (s) => s.replace("if v_ip is null or pg_catalog.length(v_ip) > 45 then", "if pg_catalog.length(v_ip) > 45 then"),
    "cast di luar blok penangkap": (s) => s.replace("else begin v_net := v_ip::inet; ", "else v_net := v_ip::inet; begin "),
    "nilai sah tidak dikanonikkan": (s) => s.replace("else v_ip := pg_catalog.host(v_net); end if;", "end if;"),
    "header mentah dipakai sesudah normalisasi": (s) => s.replace("return public.nir_hmac('ip:' || v_ip);",
      "v_ip := coalesce(v_h ->> 'cf-connecting-ip', v_ip); return public.nir_hmac('ip:' || v_ip);"),
    "kembali ke bentuk lama": (s) => s.replace(
      "v_ip := nullif(trim(v_h ->> 'cf-connecting-ip'), ''); if v_ip is null or pg_catalog.length(v_ip) > 45 then v_ip := 'tanpa-ip'; else begin",
      "v_ip := coalesce(nullif(trim(v_h ->> 'cf-connecting-ip'), ''), 'tanpa-ip'); if v_ip <> 'tanpa-ip' then begin")
      .replace("exception when others then v_ip := 'tanpa-ip'; end;", "exception when others then null; end;"),
  });
});

test("nir_rapor_publik: pencatatan buka_ok berhenti di 300 per murid per 15 menit, rapor tetap dikirim (mutasi)", () => {
  const b = rapat(fungsiMenurutNama.get("nir_rapor_publik").badan);
  const SISIP = "insert into public.nir_akses_log (jenis, klien, school_id, murid_id) values ('buka_ok', v_klien, v_school, v_murid);";
  ujiMutasi(b, periksaBatasCatatBukaOk, {
    "pencatatan tanpa batas": (s) => s.replace(`if v_ok_murid < 300 then ${SISIP} end if;`, SISIP),
    "batas menahan tampilan": (s) => s.replace(`if v_ok_murid < 300 then ${SISIP} end if;`,
      `if v_ok_murid >= 300 then return jsonb_build_object('ok', false, 'kode', 'batas_laju'); end if; ${SISIP}`),
    "batas per klien, bukan per murid": (s) => s.replace("if v_ok_murid < 300 then", "if v_ok_klien < 300 then"),
    "batas dilonggarkan": (s) => s.replace("if v_ok_murid < 300 then", "if v_ok_murid < 3000 then"),
    "sisipan kedua di luar batas": (s) => s.replace("insert into public.nir_akses_log (jenis, klien, school_id, murid_id, jumlah) values ('murid_ramai'",
      `${SISIP} insert into public.nir_akses_log (jenis, klien, school_id, murid_id, jumlah) values ('murid_ramai'`),
    "hitungan per murid jadi per klien": (s) => s.replace("count(*) filter (where klien = v_klien), count(*) into", "count(*) filter (where klien = v_klien), count(*) filter (where klien = v_klien) into"),
  });
});

test("nir_klien menormalkan IPv6 ke awalan /64 sebelum HMAC, tanpa galat untuk nilai bukan IP", () => {
  const b = rapat(fungsiMenurutNama.get("nir_klien").badan);
  // Satu pelanggan IPv6 memegang satu /64; tanpa ini tiap alamatnya jadi ember lapis 1 dan 3 sendiri.
  assert.match(b, /pg_catalog\.set_masklen\(v_net, 64\)/, "IPv6 tidak dipotong ke /64");
  assert.match(b, /pg_catalog\.network\(pg_catalog\.set_masklen\(v_net, 64\)\)/, "bit host IPv6 tidak dinolkan");
  assert.match(b, /pg_catalog\.family\(v_net\) = 6/, "normalisasi /64 tidak dibatasi ke IPv6");
  // IPv4-mapped semuanya ada di ::/64; memotongnya menyatukan semua pengunjung IPv4 dalam satu ember.
  assert.match(b, /not \(v_net <<= '::ffff:0:0\/96'::inet\)/, "IPv4-mapped ikut dipotong ke /64");
  // Cast ke inet wajib di dalam blok exception supaya header aneh tidak menggagalkan nir_rapor_publik.
  const iCast = b.indexOf("v_net := v_ip::inet;");
  assert.ok(iCast > 0, "cast ke inet tidak ditemukan");
  const sebelum = b.slice(0, iCast);
  const sesudah = b.slice(iCast);
  assert.ok(sebelum.lastIndexOf("begin") > sebelum.lastIndexOf("end;"), "cast ke inet tidak di dalam blok begin");
  assert.match(sesudah, /^[\s\S]*?exception when others then v_ip := 'tanpa-ip'; end;/, "cast ke inet tanpa penangkap galat");
  // Ember bersama tidak ikut dicast, dan normalisasi terjadi sebelum HMAC.
  assert.match(b, /if v_ip is null or pg_catalog\.length\(v_ip\) > 45 then v_ip := 'tanpa-ip'; else begin v_net := v_ip::inet;/);
  assert.ok(b.indexOf("set_masklen") < b.lastIndexOf("public.nir_hmac('ip:' || v_ip)"), "HMAC dihitung sebelum normalisasi");
});

test("grant tabel: tanpa insert langsung untuk baris draf, tanpa kolom terlindung, baca per kolom bagi tabel wali kelas", () => {
  const TANPA_INSERT = ["nir_kelas", "nir_murid", "nir_murid_alias", "nir_siswa_periode", "nir_periode_admin", "nir_periode"];
  const KOLOM_TERLINDUNG = {
    nir_murid: ["token", "token_dibuat_pada", "aktif", "nonaktif_alasan", "nonaktif_pada", "kunci_nama", "school_id", "muat_id"],
    nir_kelas: ["walas_profile_id", "periode_id", "school_id", "kelas_kunci", "muat_id"],
    nir_tindak_lanjut: ["status", "ditinjau_oleh", "ditinjau_pada", "diganti_pada", "catatan_peninjau"],
    nir_sekolah: ["wali_kelas"],
    nir_siswa_periode: ["data", "murid_id", "kelas_id", "periode_id", "school_id", "kunci_sumber", "muat_id"],
    nir_periode_admin: ["template", "sumber", "sidik_formula_hasil", "ringkasan", "kelengkapan"],
  };
  for (const g of grantTabel) {
    const bagian = pisahArgumen(g.hak);
    for (const nama of g.tabel) {
      assert.ok(!TABEL_TERTUTUP.includes(nama), `${nama} tidak boleh di-grant`);
      for (const b of bagian) {
        const m = /^(select|insert|update|delete|all(?: privileges)?)\s*(?:\(([^)]*)\))?$/i.exec(b.trim());
        assert.ok(m, `bentuk grant tidak dikenal: ${b}`);
        const hak = m[1].toLowerCase();
        const kolom = m[2] ? m[2].split(",").map((x) => x.trim()) : null;
        assert.ok(!hak.startsWith("all"), `${nama}: grant all`);
        if (hak === "insert") assert.ok(!TANPA_INSERT.includes(nama), `${nama}: grant insert (wajib lewat fungsi, C1)`);
        if (hak === "update") {
          assert.ok(kolom || nama === "nir_template_wa", `${nama}: grant update tingkat tabel`);
          for (const k of kolom ?? []) {
            assert.ok(!(KOLOM_TERLINDUNG[nama] ?? []).includes(k), `${nama}: kolom ${k} di-grant update`);
          }
        }
        if (hak === "insert" && kolom) {
          for (const k of kolom) {
            if (nama === "nir_sekolah") assert.notEqual(k, "wali_kelas");
            if (nama === "nir_tindak_lanjut") assert.ok(!KOLOM_TERLINDUNG.nir_tindak_lanjut.includes(k), `insert ${k}`);
          }
        }
        if (hak === "insert" && !kolom) {
          assert.ok(!["nir_sekolah", "nir_tindak_lanjut"].includes(nama), `${nama}: insert tingkat tabel membuka kolom terlindung`);
        }
        if (hak === "select" && TABEL_DIBACA_WALAS.includes(nama)) {
          assert.ok(kolom, `${nama}: grant select tingkat tabel pada tabel yang dibaca wali kelas (K17)`);
        }
      }
    }
  }
  const muridBaca = grantTabel.find((g) => g.tabel.includes("nir_murid") && /^select\s*\(/i.test(g.hak));
  assert.ok(muridBaca && !/\bmuat_id\b/.test(muridBaca.hak), "nir_murid.muat_id tidak perlu terbaca");

  // K17: kolom tinjauan master tindak lanjut tidak terbaca wali kelas lewat grant umum.
  for (const g of grantTabel.filter((x) => x.tabel.includes("nir_tindak_lanjut"))) {
    for (const k of ["catatan_peninjau", "dibuat_oleh", "ditinjau_oleh"]) {
      assert.ok(!(/^select\b/i.test(g.hak) && new RegExp(`\\b${k}\\b`).test(g.hak)), `nir_tindak_lanjut.${k} di-grant select`);
    }
    assert.ok(!/^select\s*$/i.test(g.hak), "nir_tindak_lanjut di-grant select tingkat tabel");
  }
});

test("policy memakai pola InitPlan dan helper yang benar; wali kelas hanya menulis template WA miliknya", () => {
  for (const p of policy) {
    const t = rapat(p.teks);
    for (const m of t.matchAll(/(auth\.uid\(\)|public\.nir_boleh_kelola\(\))/g)) {
      const sebelum = t.slice(0, m.index);
      assert.match(sebelum, /\(select\s*$/i, `policy ${p.nama}: ${m[1]} tidak dibungkus (select ...)`);
    }
    for (const m of t.matchAll(/public\.(nir_\w+_saya)\(\)/g)) {
      const sebelum = t.slice(0, m.index);
      assert.match(sebelum, /(\(select\s*|from\s*)$/i, `policy ${p.nama}: ${m[1]} dipanggil per baris`);
    }
  }
  const tulisNonAdmin = policy.filter((p) => !/_admin(_baca)?$/.test(p.nama) && !/for\s+select\b/i.test(p.sisa));
  assert.deepEqual(tulisNonAdmin.map((p) => `${p.tabel}.${p.nama}`), ["nir_template_wa.nir_template_wa_pemilik"]);
  const pemilik = rapat(tulisNonAdmin[0].teks);
  assert.match(pemilik, /using \(profile_id = \(select auth\.uid\(\)\)\)/);
  assert.match(pemilik, /with check \(profile_id = \(select auth\.uid\(\)\)/);

  // Wali kelas: semua policy baca lewat helper periode terbit (K13, K16).
  const walas = policy.filter((p) => p.nama.endsWith("_walas"));
  assert.deepEqual(walas.map((p) => p.tabel).sort(), [...TABEL_DIBACA_WALAS].sort());
  for (const p of walas) assert.match(p.teks, /public\.nir_(kelas|periode|murid|template)_saya\(\)/);
  assert.match(rapat(walas.find((p) => p.tabel === "nir_tindak_lanjut").teks), /status = 'disetujui'/);
  const kelasSaya = fungsiMenurutNama.get("nir_kelas_saya").badan;
  assert.match(kelasSaya, /p\.status = 'terbit'/);
  assert.match(kelasSaya, /pr\.peran = 'WaliKelas'/);
  assert.match(kelasSaya, /k\.walas_profile_id = \(select auth\.uid\(\)\)/);
  assert.match(kelasSaya, /sm\.modul = 'nir' and sm\.aktif/);
  assert.ok(!/cakupan/.test(kelasSaya), "gerbang wali kelas tidak boleh memakai profiles.cakupan (A3)");

  // Semua tabel kecuali tabel tertutup punya policy admin; tabel tertutup tanpa policy apa pun.
  for (const nama of TABEL_DIHARAPKAN) {
    const ada = policy.filter((p) => p.tabel === nama);
    if (TABEL_TERTUTUP.includes(nama)) assert.equal(ada.length, 0, `${nama} punya policy`);
    else assert.ok(ada.some((p) => /nir_boleh_kelola/.test(p.teks)), `${nama}: tanpa policy admin`);
  }
  const log = policy.filter((p) => p.tabel === "nir_akses_log");
  assert.deepEqual(log.map((p) => /for\s+select\b/i.test(p.sisa)), [true], "nir_akses_log hanya boleh dibaca admin");
});

test("nir_ganti_token dan policy nir_murid_walas memakai helper yang sama (C14)", () => {
  assert.match(fungsiMenurutNama.get("nir_ganti_token").badan, /public\.nir_murid_saya\(\)/);
  assert.match(fungsiMenurutNama.get("nir_ganti_token").badan, /public\.nir_boleh_kelola\(\)/);
  assert.match(policy.find((p) => p.nama === "nir_murid_walas").teks, /public\.nir_murid_saya\(\)/);
  assert.match(fungsiMenurutNama.get("nir_ganti_token").badan, /insert into public\.nir_akses_log/);
});

test("nir_atur_murid_aktif dan fungsi status lain hanya untuk Admin Fammi", () => {
  for (const n of ["nir_atur_murid_aktif", "nir_terbitkan", "nir_tarik_terbit", "nir_setujui_tindak_lanjut", "nir_tolak_tindak_lanjut"]) {
    assert.deepEqual([...(grantFungsi.get(fungsiMenurutNama.get(n).tanda) ?? [])], ["authenticated"]);
    assert.match(fungsiMenurutNama.get(n).badan, /if not public\.nir_boleh_kelola\(\) then\s+raise exception 'nir:bukan_admin'/);
  }
});

test("migration aman dijalankan ulang", () => {
  for (const b of berkasNir) {
    const ps = b.pernyataan.map(rapat);
    ps.forEach((s, i) => {
      if (/^create\s+(unique\s+)?index\b/i.test(s)) assert.match(s, /index if not exists/i, `${b.nama}: ${s.slice(0, 80)}`);
      if (/^create\s+extension\b/i.test(s)) assert.match(s, /if not exists/i);
      if (/^create\s+(or\s+replace\s+)?function\b/i.test(s)) assert.match(s, /^create or replace function/i);
      const pol = /^create policy (\w+) on (public\.\w+)/i.exec(s);
      if (pol) {
        assert.ok(ps.slice(0, i).some((x) => x.toLowerCase() === `drop policy if exists ${pol[1]} on ${pol[2]}`.toLowerCase()),
          `${b.nama}: policy ${pol[1]} tanpa drop policy if exists`);
      }
      const trg = /^create trigger (\w+) .*? on (public\.\w+)/i.exec(s);
      if (trg) {
        assert.ok(ps.slice(0, i).some((x) => x.toLowerCase() === `drop trigger if exists ${trg[1]} on ${trg[2]}`.toLowerCase()),
          `${b.nama}: trigger ${trg[1]} tanpa drop trigger if exists`);
      }
      if (/^insert\s+into\b/i.test(s)) assert.match(s, /where not exists|on conflict/i, `${b.nama}: insert tingkat atas tidak idempoten`);
      if (/^alter table [\w.]+ add (constraint|column)\b/i.test(s)) assert.match(s, /if not exists/i);
    });
  }
});

test("setiap tabel nir punya comment on table", () => {
  for (const nama of namaTabel) {
    assert.ok(semuaPernyataan.some((p) => new RegExp(`^comment on table public\\.${nama} is `, "i").test(rapat(p.teks))),
      `${nama}: tanpa comment on table`);
  }
});

test("indeks untuk kolom yang dipakai RLS dan pencarian", () => {
  const indeks = semuaPernyataan
    .map((p) => /^create (?:unique )?index if not exists \w+ on public\.(\w+) \(([^)]*)\)/i.exec(rapat(p.teks)))
    .filter(Boolean)
    .map((m) => ({ tabel: m[1], kolom: m[2].split(",")[0].trim().split(" ")[0] }));
  const wajib = [
    ["nir_periode", "school_id"], ["nir_kelas", "walas_profile_id"], ["nir_kelas", "periode_id"],
    ["nir_kelas", "school_id"], ["nir_murid", "school_id"], ["nir_siswa_periode", "kelas_id"],
    ["nir_siswa_periode", "murid_id"], ["nir_murid_alias", "murid_id"], ["nir_akses_log", "klien"],
    ["nir_akses_log", "waktu"], ["nir_tindak_lanjut", "template_kode"], ["nir_tindak_lanjut", "school_id"],
    ["nir_laju_klien", "jendela"], ["nir_akses_log", "murid_id"],
  ];
  for (const [t, k] of wajib) {
    assert.ok(indeks.some((x) => x.tabel === t && x.kolom === k), `indeks ${t}(${k}) belum ada`);
  }
});

test("docs/nir/rollback.sql mencakup semua tabel dan fungsi, tabel dihapus sebelum fungsi, tanpa cascade", () => {
  assert.ok(rollbackMentah, "docs/nir/rollback.sql belum ada");
  const rb = rollbackPernyataan.map(rapat);
  for (const s of rb) assert.ok(!/\bcascade\b/i.test(s), `rollback memakai cascade: ${s.slice(0, 80)}`);
  const iTabel = (n) => rb.findIndex((s) => s.toLowerCase() === `drop table if exists public.${n}`);
  const iFungsi = (tanda) => rb.findIndex((s) => {
    const m = /^drop function if exists public\.(nir_\w+)\s*\(([^)]*)\)$/i.exec(s);
    return m && `${m[1]}(${tipeDariDaftar(m[2])})` === tanda;
  });
  const indeksTabel = namaTabel.map((n) => {
    const i = iTabel(n);
    assert.ok(i >= 0, `rollback tidak menghapus tabel ${n}`);
    return i;
  });
  const indeksFungsi = fungsi.map((f) => {
    const i = iFungsi(f.tanda);
    assert.ok(i >= 0, `rollback tidak menghapus fungsi ${f.tanda}`);
    return i;
  });
  assert.ok(Math.max(...indeksTabel) < Math.min(...indeksFungsi), "fungsi dihapus sebelum tabel (policy/trigger masih memakainya)");
  assert.ok(rb.some((s) => /^delete from public\.school_modules where modul = 'nir'$/i.test(s)), "rollback tidak mencabut entitlement nir");
  const iModul = rb.findIndex((s) => /^delete from public\.school_modules/i.test(s));
  assert.ok(iModul < Math.min(...indeksTabel), "entitlement wajib dicabut sebelum tabel dihapus");
  // Urutan hapus tabel mengikuti arah foreign key: anak sebelum induk.
  const urutan = (n) => iTabel(n);
  for (const [anak, induk] of [["nir_siswa_periode", "nir_kelas"], ["nir_siswa_periode", "nir_murid"],
    ["nir_kelas", "nir_periode"], ["nir_murid_alias", "nir_murid"], ["nir_periode_admin", "nir_periode"],
    ["nir_periode", "nir_sekolah"], ["nir_murid", "nir_sekolah"], ["nir_tindak_lanjut", "nir_sekolah"],
    ["nir_sekolah", "nir_template"], ["nir_periode", "nir_template"]]) {
    assert.ok(urutan(anak) < urutan(induk), `rollback menghapus ${induk} sebelum ${anak}`);
  }
});

test("lib/kontrak.js (bila sudah ada) terbaca dan sejalan dengan migration", (t) => {
  if (!existsSync(BERKAS_KONTRAK)) {
    t.skip("lib/kontrak.js belum ada (milik nir-mesin); uji lain memakai nilai arsitektur.md 9.1");
    return;
  }
  assert.equal(galatKontrak, null, `lib/kontrak.js gagal dimuat: ${galatKontrak?.message}`);
  for (const k of ["POLA_TOKEN", "KUNCI_DATA_PUBLIK", "PLACEHOLDER_WA", "KODE_GALAT_PUBLIK"]) {
    assert.ok(kontrakAsli[k] !== undefined, `kontrak.js tidak mengekspor ${k}`);
  }
  assert.equal(kontrakAsli.POLA_TOKEN.source, CADANGAN_KONTRAK.POLA_TOKEN.source);
});

test("nir_mulai_draf: logo sekolah wajib sesudah saringan K26", () => {
  const sql = readFileSync(join(DIR_MIGRATION, "20261216120000_nir_fungsi.sql"), "utf8");
  const badan = sql.slice(sql.indexOf("function public.nir_mulai_draf"));
  const saring = badan.indexOf("v_logo := null;");
  const wajib = badan.indexOf("raise exception 'nir:logo_wajib'");
  assert.ok(saring > 0 && wajib > saring);
});

test("CASE di dalam syarat IF/ELSIF selalu dikurung (PL/pgSQL memotong syarat di THEN pertama)", () => {
  // PL/pgSQL membaca syarat IF sampai THEN pertama di luar kurung. CASE tanpa kurung di syarat itu
  // membuat THEN milik CASE memotong syarat, dan pembuatan fungsi gagal dengan "syntax error at
  // end of input" (terjadi di nir_penghalang_terbit, ditemukan saat menguji seed). CASE di WHERE
  // atau di ruas kanan := tidak terkena, jadi hanya syarat IF/ELSIF yang diperiksa.
  for (const b of berkasNir) {
    const bersih = b.bersih.replace(/'(?:[^']|'')*'/g, "''");
    const re = /^\s*(?:if|elsif)\b/gim;
    let m;
    while ((m = re.exec(bersih))) {
      let kedalaman = 0;
      const sisa = bersih.slice(m.index + m[0].length);
      const token = /[()]|\b(?:case|then)\b/gi;
      let t;
      while ((t = token.exec(sisa))) {
        const kata = t[0].toLowerCase();
        if (kata === "(") kedalaman++;
        else if (kata === ")") kedalaman--;
        else if (kedalaman === 0 && kata === "then") break;
        else if (kedalaman === 0 && kata === "case") {
          assert.fail(`${b.nama}: CASE tanpa kurung di syarat IF: ${rapat(sisa.slice(0, 80))}`);
        }
      }
    }
  }
});

test("RA2: karakter_summary dan mi_input tertutup bagi akun wali kelas khusus Rapor Karakter", () => {
  const sql = readFileSync(join(DIR_MIGRATION, "20261217100000_nir_tutup_baca_modul_lain.sql"), "utf8");
  // Fungsi penanda: security definer, search_path kosong, akun dianggap khusus rapor hanya bila SEMUA cakupannya nir:.
  assert.match(sql, /function public\.nir_akun_rapor_saja\(\)[\s\S]*?security definer set search_path = ''/);
  assert.match(sql, /p\.peran = 'WaliKelas'/);
  assert.match(sql, /not exists \(select 1 from unnest\(p\.cakupan\)[^)]*\) where c\.v is null or c\.v not like 'nir:%'\)/);
  // Saringan lama di produksi tetap utuh; yang ditambahkan hanya pengecualian.
  assert.match(sql, /alter policy karakter_summary_baca[\s\S]*?sekolah_id = public\.my_school_id\(\)\)[\s\S]*?status = 'disetujui'::text\)[\s\S]*?and not \(select public\.nir_akun_rapor_saja\(\)\)\);/);
  assert.match(sql, /alter policy mi_input_baca[\s\S]*?sekolah_id = public\.my_school_id\(\)\)[\s\S]*?and not \(select public\.nir_akun_rapor_saja\(\)\)\);/);
  const rollback = readFileSync(BERKAS_ROLLBACK, "utf8");
  assert.ok(rollback.indexOf("alter policy karakter_summary_baca") < rollback.indexOf("drop function if exists public.nir_akun_rapor_saja()"));
});
