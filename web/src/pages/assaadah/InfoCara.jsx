import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { Info, X } from "@phosphor-icons/react";
import s from "./rapor.module.css";

/**
 * Tombol (i) di pojok kartu. Menekannya membuka dialog "Cara menghitung" berisi cara hitung,
 * sumber data, dan catatan. Dialog dipasang ke document.body (dibungkus .scope supaya token --as-*
 * tetap berlaku) agar tidak terpotong kartu atau grid. Saat rapor layar penuh, dialog dipasang ke
 * elemen layar penuh itu, karena isi di luarnya tidak tampil.
 */
export default function TombolInfo({ info, judul, className = "" }) {
  const [buka, setBuka] = useState(false);
  const tombolRef = useRef(null);
  if (!info?.cara) return null;
  return (
    <>
      <button
        ref={tombolRef}
        type="button"
        className={`${s.tombolInfo} ${className}`}
        aria-label={`Cara menghitung: ${judul}`}
        title="Cara menghitung"
        onClick={() => setBuka(true)}
      >
        <Info size={15} weight="bold" />
      </button>
      {createPortal(
        <AnimatePresence>
          {buka && (
            <DialogInfo
              info={info}
              judul={judul}
              onTutup={() => {
                setBuka(false);
                tombolRef.current?.focus();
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
