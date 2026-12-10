import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Info, X } from "@phosphor-icons/react";
import s from "./rapor.module.css";

/**
 * Pembungkus angka atau kartu yang bisa diklik untuk membuka dialog "Cara menghitung" (cara hitung,
 * sumber data, catatan). Menggantikan tombol (i) yang dulu ada di tiap kartu (instruksi pemilik
 * produk 2026-12-10: angkanya sendiri yang diklik, tanpa ikon yang berulang). Saat tetikus di atasnya,
 * latarnya menyala dan muncul label "Lihat cara hitung"; dengan keyboard, Enter atau Spasi.
 * Tanpa `info.cara` ia hanya elemen biasa.
 *
 * Dialog dipasang ke document.body (dibungkus .scope supaya token --as-* tetap berlaku) agar tidak
 * terpotong kartu atau grid. Saat rapor layar penuh, dialog dipasang ke elemen layar penuh itu,
 * karena isi di luarnya tidak tampil.
 */
export default function BisaDijelaskan({ info, judul, as: Tag = "div", className = "", children, "aria-label": label, ...lain }) {
  const [buka, setBuka] = useState(false);
  const pemicuRef = useRef(null);
  if (!info?.cara) {
    return (
      <Tag className={className} aria-label={label} {...lain}>
        {children}
      </Tag>
    );
  }
  const bukaDialog = () => setBuka(true);
  return (
    <>
      <Tag
        ref={pemicuRef}
        className={`${className} ${s.jelas}`}
        role="button"
        tabIndex={0}
        aria-haspopup="dialog"
        aria-label={`${label ?? judul}. Lihat cara menghitung`}
        onClick={bukaDialog}
        onKeyDown={(e) => {
          if (e.target !== e.currentTarget) return;
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            bukaDialog();
          }
        }}
        {...lain}
      >
        {children}
      </Tag>
      {createPortal(
        <AnimatePresence>
          {buka && (
            <DialogInfo
              info={info}
              judul={judul}
              onTutup={() => {
                setBuka(false);
                pemicuRef.current?.focus();
              }}
            />
          )}
        </AnimatePresence>,
        document.fullscreenElement ?? document.body,
      )}
    </>
  );
}

function DialogInfo({ info, judul, onTutup }) {
  const idJudul = useId();
  const tutupRef = useRef(null);
  useEffect(() => {
    tutupRef.current?.focus();
    const tekan = (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        onTutup();
      }
    };
    window.addEventListener("keydown", tekan, true);
    return () => window.removeEventListener("keydown", tekan, true);
  }, [onTutup]);

  return (
    <div className={s.scope}>
      <motion.div className={s.infoTirai} onClick={onTutup} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.section
        role="dialog"
        aria-modal="true"
        aria-labelledby={idJudul}
        className={s.infoDialog}
        initial={{ opacity: 0, y: 16, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 10, scale: 0.98 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={s.infoKepala}>
          <span className={s.infoUbin}>
            <Info size={18} weight="bold" />
          </span>
          <div style={{ minWidth: 0, flex: 1 }}>
            <p className={s.infoLabel}>Cara menghitung</p>
            <h2 id={idJudul} className={s.infoJudul}>
              {judul}
            </h2>
          </div>
          <button ref={tutupRef} type="button" className={s.infoTutup} onClick={onTutup} aria-label="Tutup">
            <X size={18} />
          </button>
        </div>
        <dl className={s.infoIsi}>
          <dt>Cara hitung</dt>
          <dd>{info.cara}</dd>
          {info.sumber && (
            <>
              <dt>Sumber data</dt>
              <dd>{info.sumber}</dd>
            </>
          )}
          {info.catatan && (
            <>
              <dt>Catatan</dt>
              <dd>{info.catatan}</dd>
            </>
          )}
        </dl>
      </motion.section>
    </div>
  );
}
