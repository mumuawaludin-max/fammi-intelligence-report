// Komponen dasar bersama rapor web orang tua dan dashboard wali kelas. Tidak menghitung angka:
// persen, warna kategori, dan label datang dari dataset atau salinan template periode.

import { useEffect, useRef, useState } from "react";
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

/** Ikon di kotak berwarna. nada: ungu | lembut | abu | merah | oranye | hijau. */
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
 * Pemilih bertajuk (periode atau kelas). Daftar pilihan memakai listbox sendiri, bukan select
 * bawaan browser, supaya senada dengan palet modul (keputusan pemilik produk 2026-12-17).
 * Pola ARIA combobox select-only: tombol pemicu, listbox dengan aria-activedescendant, papan
 * ketik penuh (panah, Home, End, Enter, Spasi, Escape, Tab, huruf awal).
 * @param {{ id: string, judul: string, ikon?: string, pilihan: Array<{nilai: string, label: string}>,
 *   nilai: string, onGanti: (v: string) => void, keterangan?: string, gaya?: 'kartu'|'pil' }} props
 */
export function Pemilih({ id, judul, ikon, pilihan, nilai, onGanti, keterangan, className, gaya = "kartu" }) {
  const [buka, setBuka] = useState(false);
  const [aktif, setAktif] = useState(0);
  const akar = useRef(null);
  const pemicu = useRef(null);
  const daftar = useRef(null);
  const cari = useRef({ teks: "", waktu: 0 });
  const indeksTerpilih = Math.max(0, pilihan.findIndex((p) => p.nilai === nilai));
  const terpilih = pilihan[indeksTerpilih];
  const bisa = pilihan.length > 1;
  const idJudul = `${id}-judul`;
  const idDaftar = `${id}-daftar`;
  const idOpsi = (i) => `${id}-opsi-${i}`;

  const tutup = (kembalikanFokus = true) => {
    setBuka(false);
    if (kembalikanFokus) pemicu.current?.focus();
  };
  const bukaDaftar = (mulai = indeksTerpilih) => {
    if (!bisa) return;
    setAktif(mulai);
    setBuka(true);
  };
  const pilih = (i) => {
    const p = pilihan[i];
    if (p && p.nilai !== nilai) onGanti(p.nilai);
    tutup();
  };

  useEffect(() => {
    if (!buka) return undefined;
    daftar.current?.focus({ preventScroll: true });
    const luar = (e) => {
      if (akar.current && !akar.current.contains(e.target)) setBuka(false);
    };
    document.addEventListener("pointerdown", luar);
    return () => document.removeEventListener("pointerdown", luar);
  }, [buka]);

  useEffect(() => {
    if (buka) document.getElementById(idOpsi(aktif))?.scrollIntoView({ block: "nearest" });
    // idOpsi stabil selama id sama.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buka, aktif]);

  const lompatHuruf = (huruf, kini) => {
    const c = cari.current;
    c.teks = kini - c.waktu > 700 ? huruf : c.teks + huruf;
    c.waktu = kini;
    const kecil = c.teks.toLowerCase();
    const i = pilihan.findIndex((p) => String(p.label).toLowerCase().startsWith(kecil));
    if (i >= 0) setAktif(i);
  };

  const tombolPemicu = (e) => {
    if (["ArrowDown", "ArrowUp", "Enter", " "].includes(e.key)) {
      e.preventDefault();
      bukaDaftar(e.key === "ArrowUp" ? Math.max(0, indeksTerpilih - 1) : indeksTerpilih);
    }
  };

  const tombolDaftar = (e) => {
    const akhir = pilihan.length - 1;
    if (e.key === "ArrowDown") { e.preventDefault(); setAktif((i) => Math.min(akhir, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setAktif((i) => Math.max(0, i - 1)); }
    else if (e.key === "Home") { e.preventDefault(); setAktif(0); }
    else if (e.key === "End") { e.preventDefault(); setAktif(akhir); }
    else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pilih(aktif); }
    else if (e.key === "Escape") { e.preventDefault(); tutup(); }
    else if (e.key === "Tab") { setBuka(false); }
    else if (e.key.length === 1 && /\S/.test(e.key)) lompatHuruf(e.key, e.timeStamp);
  };

  return (
    <div ref={akar} className={kelas(css.pemilih, className)} data-gaya={gaya} data-buka={buka ? "ya" : undefined}>
      <button
        ref={pemicu}
        type="button"
        id={id}
        className={css.pemilihPemicu}
        aria-haspopup="listbox"
        aria-expanded={buka}
        aria-controls={buka ? idDaftar : undefined}
        aria-labelledby={`${idJudul} ${id}`}
        aria-disabled={bisa ? undefined : true}
        onClick={() => (buka ? tutup() : bukaDaftar())}
        onKeyDown={tombolPemicu}
      >
        {ikon && (
          <span className={css.pemilihIkon} aria-hidden="true">
            <Ikon nama={ikon} ukuran={20} />
          </span>
        )}
        <span className={css.pemilihTeks}>
          <span id={idJudul} className={css.pemilihJudul}>{judul}</span>
          <span className={css.pemilihNilai}>{terpilih?.label ?? ""}</span>
          {keterangan && <span className={css.pemilihKet}>{keterangan}</span>}
        </span>
        {bisa && (
          <span className={css.pemilihPanah} aria-hidden="true">
            <Ikon nama="expand_more" ukuran={20} />
          </span>
        )}
      </button>
      {buka && (
        <ul
          ref={daftar}
          id={idDaftar}
          role="listbox"
          tabIndex={-1}
          className={css.pemilihDaftar}
          aria-labelledby={idJudul}
          aria-activedescendant={idOpsi(aktif)}
          onKeyDown={tombolDaftar}
        >
          {pilihan.map((p, i) => (
            <li
              key={p.nilai}
              id={idOpsi(i)}
              role="option"
              aria-selected={p.nilai === nilai}
              className={css.pemilihOpsi}
              data-aktif={i === aktif ? "ya" : undefined}
              onPointerMove={() => setAktif(i)}
              onClick={() => pilih(i)}
            >
              <span className={css.pemilihOpsiTeks}>{p.label}</span>
              {p.nilai === nilai && <Ikon nama="check" ukuran={18} />}
            </li>
          ))}
        </ul>
      )}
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
