// Komponen dasar bersama rapor web orang tua dan dashboard wali kelas. Tidak menghitung angka:
// persen, warna kategori, dan label datang dari dataset atau salinan template periode.

import Ikon from "./Ikon.jsx";
import { warnaKategori } from "./warna.js";
import css from "./ui.module.css";

/** Gabung nama class, abaikan yang kosong. */
function kelas(...daftar) {
  return daftar.filter(Boolean).join(" ");
}

export function Kartu({ as: Tag = "div", className, children, ...lain }) {
  return (
    <Tag className={kelas(css.kartu, className)} {...lain}>
      {children}
    </Tag>
  );
}

/** Ikon di kotak berwarna. nada: ungu | lembut | abu | merah | hijau. */
export function IkonKotak({ nama, nada = "lembut", ukuran = 20, className }) {
  return (
    <span className={kelas(css.ikonKotak, className)} data-nada={nada}>
      <Ikon nama={nama} ukuran={ukuran} />
    </span>
  );
}

/**
 * Bar persen. `persen` dipakai apa adanya sebagai lebar (null = kosong); nilainya dibatasi 0..100
 * hanya supaya bar tidak keluar kotak, bukan perhitungan nilai.
 * @param {{ persen: number|null, warna?: string, tebal?: 'kecil'|'sedang'|'besar', label?: string }} props
 */
export function BarPersen({ persen, warna = "var(--nir-ungu)", tebal = "sedang", label, className }) {
  const lebar = typeof persen === "number" && Number.isFinite(persen) ? Math.min(100, Math.max(0, persen)) : 0;
  return (
    <div
      className={kelas(css.bar, className)}
      data-tebal={tebal}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {lebar > 0 && <div className={css.barIsi} style={{ width: `${lebar}%`, background: warna }} />}
    </div>
  );
}

/** Label kategori skala (warna dari kode warna template, jatuh ke abu bila tidak dikenal). */
export function LabelKategori({ tingkat, className }) {
  const w = warnaKategori(tingkat?.warna);
  return (
    <span className={kelas(css.label, className)} style={{ background: w.latar, color: w.teks }}>
      {tingkat?.label ?? ""}
    </span>
  );
}

/** Label status bebas dengan kode warna kategori (mis. Tercapai/Belum Tercapai). */
export function LabelStatus({ warna, children, className }) {
  const w = warnaKategori(warna);
  return (
    <span className={kelas(css.label, className)} style={{ background: w.latar, color: w.teks }}>
      {children}
    </span>
  );
}

const IKON_LENCANA = { terbaik: "person_add", perlu_perhatian: "person_remove", belum_lengkap: "error" };

/** Lencana dashboard: terbaik | perlu_perhatian | belum_lengkap. */
export function Lencana({ jenis, children }) {
  return (
    <span className={css.lencana} data-jenis={jenis}>
      {IKON_LENCANA[jenis] && <Ikon nama={IKON_LENCANA[jenis]} ukuran={14} />}
      {children}
    </span>
  );
}

/**
 * Pemilih bertajuk (periode atau kelas) dengan select bawaan, supaya pembaca layar dan papan
 * ketik ponsel bekerja tanpa komponen tambahan.
 * @param {{ id: string, judul: string, ikon?: string, pilihan: Array<{nilai: string, label: string}>,
 *   nilai: string, onGanti: (v: string) => void, keterangan?: string }} props
 */
export function Pemilih({ id, judul, ikon, pilihan, nilai, onGanti, keterangan, className }) {
  return (
    <div className={kelas(css.pemilih, className)}>
      {ikon && <Ikon nama={ikon} ukuran={20} />}
      <div className={css.pemilihTeks}>
        <label htmlFor={id} className={css.pemilihJudul}>{judul}</label>
        <div className={css.pemilihBungkus}>
          <select
            id={id}
            className={css.pemilihSelect}
            value={nilai}
            onChange={(e) => onGanti(e.target.value)}
            disabled={pilihan.length < 2}
          >
            {pilihan.map((p) => (
              <option key={p.nilai} value={p.nilai}>{p.label}</option>
            ))}
          </select>
          {pilihan.length > 1 && (
            <span className={css.pemilihPanah}>
              <Ikon nama="expand_more" ukuran={20} />
            </span>
          )}
        </div>
        {keterangan && <span className={css.pemilihKet}>{keterangan}</span>}
      </div>
    </div>
  );
}

/** Keadaan kosong, galat, atau tautan tidak berlaku. nada: lembut | merah | abu. */
export function KeadaanPesan({ ikon = "info", nada = "lembut", judul, children, aksi, peran = "status" }) {
  return (
    <div className={css.keadaan} role={peran}>
      <IkonKotak nama={ikon} nada={nada} />
      {judul && <h2 className={css.keadaanJudul}>{judul}</h2>}
      {children && <p className={css.keadaanIsi}>{children}</p>}
      {aksi}
    </div>
  );
}

/** Blok abu berdenyut untuk keadaan memuat. */
export function Kerangka({ lebar = "100%", tinggi = 14, className }) {
  return <span className={kelas(css.kerangka, className)} style={{ width: lebar, height: tinggi }} aria-hidden="true" />;
}

/**
 * Tombol dashboard. gaya: biasa | isi | garis | bahaya | tahan.
 * Ikon opsional di kiri; `ikonSaja` menyembunyikan teks secara visual tapi tetap dibaca pembaca layar.
 */
export function Tombol({ gaya = "biasa", ikon, ikonSaja = false, children, className, type = "button", ...lain }) {
  return (
    <button type={type} className={kelas(css.tombol, className)} data-gaya={gaya} {...lain}>
      {ikon && <Ikon nama={ikon} ukuran={18} />}
      {ikonSaja ? <span className={css.srOnly}>{children}</span> : children}
    </button>
  );
}
