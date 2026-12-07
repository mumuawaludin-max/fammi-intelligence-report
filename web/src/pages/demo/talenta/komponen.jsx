import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { Check, Flask, Wrench, X } from "@phosphor-icons/react";
import { cariArah } from "./data/instrumen.js";
import { cariC } from "./data/misi.js";
import { ID_WADAH_LEMBAR } from "./layarTalenta.js";

/** Judul kartu ala laporan Keuangan: ubin ikon, judul, keterangan, dan aksi di kanan. */
export function JudulKartu({ ikon: Ikon, jenis = "", judul, sub, children, sebagai: Tag = "h2" }) {
  return (
    <div className="jk">
      {Ikon && (
        <span className={`ubin ${jenis}`} aria-hidden="true">
          <Ikon size={20} weight="fill" />
        </span>
      )}
      <div className="jk-teks">
        <Tag className="jk-judul">{judul}</Tag>
        {sub && <p className="jk-sub">{sub}</p>}
      </div>
      {children && <div className="jk-aksi">{children}</div>}
    </div>
  );
}

export function ArahPil({ id, awalan }) {
  const arah = cariArah(id);
  if (!arah) return null;
  return (
    <span className="pil arah" data-arah={id} title={arah.ringkas}>
      <i className="titik" aria-hidden="true" />
      {awalan ? `${awalan} ${arah.label}` : arah.label}
    </span>
  );
}

export function C4({ id }) {
  const c = cariC(id);
  if (!c) return null;
  return <span className="c4" data-c={id} title={c.arti}>{c.label}</span>;
}

/** Enam tahap perjalanan. status: hasil statusPerjalanan (keadaan.js). */
export function Perjalanan({ status, datar = false, ringkas = true }) {
  if (datar) {
    return (
      <ol className="jalan-datar" aria-label="Enam tahap perjalanan Talent & Life Design">
        {status.map((t, i) => (
          <li key={t.id} className={t.status}>
            <span className="jalan-nomor" aria-hidden="true">{t.status === "selesai" ? <Check size={14} weight="bold" /> : i + 1}</span>
            <span className="jalan-label">{t.label}</span>
            <span className="sr">{t.status === "selesai" ? "selesai" : t.status === "aktif" ? "sedang berjalan" : "belum dimulai"}</span>
          </li>
        ))}
      </ol>
    );
  }
  return (
    <ol className="jalan" aria-label="Enam tahap perjalanan Talent & Life Design">
      {status.map((t, i) => (
        <li key={t.id} className={`jalan-butir ${t.status}`}>
          <span className="jalan-nomor" aria-hidden="true">{t.status === "selesai" ? <Check size={14} weight="bold" /> : i + 1}</span>
          <div>
            <p className="jalan-label">{t.label}</p>
            {ringkas && <p className="jalan-ringkas">{t.ringkas}</p>}
            <span className="sr">{t.status === "selesai" ? "selesai" : t.status === "aktif" ? "sedang berjalan" : "belum dimulai"}</span>
          </div>
        </li>
      ))}
    </ol>
  );
}

/**
 * Lembar dialog. Di aplikasi ponsel menempel di bawah bingkai ponsel; `tengah` menaruhnya di tengah
 * bingkai penampil (dashboard). Escape dan ketuk latar menutup, fokus pindah ke dalam lalu kembali.
 */
export function Lembar({ judul, onTutup, tengah = false, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const sebelum = document.activeElement;
    ref.current?.focus({ preventScroll: true });
    const tekan = (e) => {
      if (e.key === "Escape") onTutup();
    };
    document.addEventListener("keydown", tekan);
    return () => {
      document.removeEventListener("keydown", tekan);
      if (sebelum instanceof HTMLElement) sebelum.focus({ preventScroll: true });
    };
  }, [onTutup]);

  const isi = (
    <div className={`lembar-latar ${tengah ? "tengah" : ""}`} onMouseDown={(e) => e.target === e.currentTarget && onTutup()}>
      <div className="lembar" role="dialog" aria-modal="true" aria-label={judul} tabIndex={-1} ref={ref}>
        <div className="lembar-kepala">
          <h2 className="lembar-judul">{judul}</h2>
          <button type="button" className="tb-ikon" onClick={onTutup} aria-label="Tutup">
            <X size={20} weight="bold" />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
  // Dirender di wadah milik bingkai ponsel atau akar prototipe, supaya posisinya tidak ikut
  // tergulir atau terpengaruh animasi layar.
  const wadah = document.getElementById(tengah ? ID_WADAH_LEMBAR.akar : ID_WADAH_LEMBAR.ponsel) || document.getElementById(ID_WADAH_LEMBAR.akar);
  return wadah ? createPortal(isi, wadah) : isi;
}

export function Kosong({ ikon: Ikon, judul, teks, children }) {
  return (
    <div className="kartu kosong">
      {Ikon && (
        <span className="ubin besar" aria-hidden="true">
          <Ikon size={26} weight="duotone" />
        </span>
      )}
      <p className="kosong-judul">{judul}</p>
      {teks && <p className="redup kecil">{teks}</p>}
      {children}
    </div>
  );
}

// Tiga panel komik es mencair. Versi revisi menambahkan garis panas di panel tengah.
function PanelKomik({ versi }) {
  const garis = { fill: "none", stroke: "#2E1A78", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  return (
    <>
      <div className="komik-panel">
        <svg viewBox="0 0 100 80" aria-hidden="true">
          <path d="M30 22h40l-5 44H35z" {...garis} fill="#EAF3FF" />
          <rect x="38" y="30" width="13" height="13" rx="2" {...garis} fill="#fff" />
          <rect x="50" y="42" width="13" height="13" rx="2" {...garis} fill="#fff" />
        </svg>
      </div>
      <div className="komik-panel">
        <svg viewBox="0 0 100 80" aria-hidden="true">
          <circle cx="78" cy="18" r="8" {...garis} fill="#FFD66B" />
          <path d="M78 4v4M64 18h4M68 8l3 3M88 8l-3 3" {...garis} stroke="#E59A00" />
          <rect x="34" y="40" width="20" height="18" rx="4" {...garis} fill="#fff" />
          <path d="M30 66c6-5 12 5 18 0s12 5 18 0" {...garis} stroke="#2F7BE5" />
          <path d="M60 46v6M64 52v5" {...garis} stroke="#2F7BE5" />
          {versi === "revisi" && (
            <path d="M68 28c-5 2-3 6-8 8M60 22c-5 2-3 6-8 8M52 26c-4 2-2 5-6 7" {...garis} stroke="#FF8A00" strokeDasharray="1 5" strokeWidth="3" />
          )}
        </svg>
      </div>
      <div className="komik-panel">
        <svg viewBox="0 0 100 80" aria-hidden="true">
          <path d="M34 34h32l-3 32H37z" fill="#BFDcff" />
          <path d="M30 22h40l-5 44H35z" {...garis} />
          <path d="M34 34c5-3 10 3 16 0s10 3 16 0" {...garis} stroke="#2F7BE5" />
        </svg>
      </div>
    </>
  );
}

/**
 * Bukti karya contoh. Untuk proyek komik: tiga panel dengan kalimat panel tengah. Proyek lain:
 * ubin foto contoh. versi: "draf" atau "revisi".
 */
export function Bukti({ misi, versi, teks }) {
  const label = versi === "revisi" ? "Sesudah diperbaiki" : "Draf pertama";
  if (misi.ilustrasi === "komik") {
    return (
      <figure style={{ margin: 0 }}>
        <div className="komik" role="img" aria-label={`${label} komik tiga panel. Panel tengah: ${teks}`}>
          <PanelKomik versi={versi} />
          <p className="komik-teks">“{teks}”</p>
        </div>
      </figure>
    );
  }
  const Ikon = misi.ilustrasi === "eksperimen" ? Flask : Wrench;
  return (
    <div className="bukti-ubin">
      <span className={`ubin ${versi === "revisi" ? "hijau" : ""}`} aria-hidden="true">
        <Ikon size={20} weight="fill" />
      </span>
      <div>
        <p className="tebal">Foto contoh · {label.toLowerCase()}</p>
        <p className="redup">{teks}</p>
      </div>
    </div>
  );
}
