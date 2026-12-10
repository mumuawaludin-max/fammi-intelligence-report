import { useEffect, useId, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { CaretDown, Check } from '@phosphor-icons/react';
import c from './katalog.module.css';

const MUNCUL = { duration: 0.18, ease: [0.22, 1, 0.36, 1] };

/**
 * Dropdown pengganti <select> bawaan browser, senada dengan isian lain di layar ini.
 * pilihan: [{ nilai, label, keterangan?, warna? }]. Keyboard: panah, Home/End, Enter/Spasi, Esc, Tab.
 */
export function Pilih({ id, nilai, pilihan, onUbah, label, varian = 'isian' }) {
  const [buka, setBuka] = useState(false);
  const [aktif, setAktif] = useState(0);
  const akar = useRef(null);
  const pemicu = useRef(null);
  const daftar = useRef(null);
  const idDaftar = useId();
  const terpilih = pilihan.find((p) => p.nilai === nilai) || pilihan[0];

  useEffect(() => {
    if (!buka) return undefined;
    const tutup = (e) => { if (!akar.current?.contains(e.target)) setBuka(false); };
    document.addEventListener('pointerdown', tutup);
    return () => document.removeEventListener('pointerdown', tutup);
  }, [buka]);

  useEffect(() => {
    if (buka) daftar.current?.querySelector('[data-aktif]')?.scrollIntoView({ block: 'nearest' });
  }, [buka, aktif]);

  function bukaDaftar() {
    setAktif(Math.max(0, pilihan.findIndex((p) => p.nilai === nilai)));
    setBuka(true);
  }

  function pilih(p) {
    onUbah(p.nilai);
    setBuka(false);
    pemicu.current?.focus();
  }

  function tombol(e) {
    if (!buka) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); bukaDaftar(); }
      return;
    }
    const geser = { ArrowDown: (i) => Math.min(pilihan.length - 1, i + 1), ArrowUp: (i) => Math.max(0, i - 1), Home: () => 0, End: () => pilihan.length - 1 }[e.key];
    if (geser) { e.preventDefault(); setAktif(geser); return; }
    if (e.key === 'Escape') { e.preventDefault(); setBuka(false); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pilih(pilihan[aktif]); }
    else if (e.key === 'Tab') setBuka(false);
  }

  return (
    <div ref={akar} className={c.pilih}>
      <button
        ref={pemicu}
        id={id}
        type="button"
        className={varian === 'alat' ? c.pilihAlat : `${c.isian} ${c.pilihPemicu}`}
        aria-haspopup="listbox"
        aria-expanded={buka}
        aria-controls={buka ? idDaftar : undefined}
        aria-activedescendant={buka ? `${idDaftar}-${aktif}` : undefined}
        aria-label={varian === 'alat' ? `${label}: ${terpilih?.label}` : undefined}
        onClick={() => (buka ? setBuka(false) : bukaDaftar())}
        onKeyDown={tombol}
        data-buka={buka || undefined}
      >
        {terpilih?.warna && <span className={c.titikWarna} data-warna={terpilih.warna} aria-hidden="true" />}
        <span className={c.pilihTeks}>{terpilih?.label}</span>
        <CaretDown className={c.pilihPanah} size={15} weight="bold" aria-hidden="true" />
      </button>
      <AnimatePresence>
        {buka && (
          <motion.ul
            ref={daftar}
            id={idDaftar}
            role="listbox"
            aria-label={label}
            className={c.pilihDaftar}
            initial={{ opacity: 0, y: -6, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -4, scale: 0.98, transition: { duration: 0.12 } }}
            transition={MUNCUL}
          >
            {pilihan.map((p, i) => {
              const dipilih = p.nilai === nilai;
              return (
                <li
                  key={p.nilai}
                  id={`${idDaftar}-${i}`}
                  role="option"
                  aria-selected={dipilih}
                  data-aktif={i === aktif || undefined}
                  className={c.pilihOpsi}
                  onPointerEnter={() => setAktif(i)}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => pilih(p)}
                >
                  {p.warna ? <span className={c.titikWarna} data-warna={p.warna} aria-hidden="true" /> : <span className={c.titikKosong} aria-hidden="true" />}
                  <span className={c.pilihOpsiTeks}>
                    <span>{p.label}</span>
                    {p.keterangan && <span className={c.pilihKet}>{p.keterangan}</span>}
                  </span>
                  {dipilih && <Check size={16} weight="bold" className={c.pilihCentang} aria-hidden="true" />}
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
