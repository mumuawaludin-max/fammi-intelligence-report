import { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import { Question, Warning } from '@phosphor-icons/react';
import c from './katalog.module.css';

/** Dialog konfirmasi; dipakai lewat useKonfirmasi() di Konfirmasi.jsx. */
export function Konfirmasi({ isi, onJawab }) {
  const batal = useRef(null);
  const lanjut = useRef(null);

  useEffect(() => {
    if (!isi) return undefined;
    const kembali = document.activeElement;
    // Aksi berbahaya: fokus awal di Batal supaya Enter tidak langsung menghapus.
    (isi.bahaya ? batal : lanjut).current?.focus();
    const tombol = (e) => {
      if (e.key === 'Escape') { e.preventDefault(); onJawab(false); }
      if (e.key === 'Tab') {
        // Fokus berputar di dua tombol dialog.
        const urutan = [batal.current, lanjut.current];
        const i = urutan.indexOf(document.activeElement);
        e.preventDefault();
        urutan[(i + (e.shiftKey ? -1 : 1) + 2) % 2]?.focus();
      }
    };
    document.addEventListener('keydown', tombol);
    return () => { document.removeEventListener('keydown', tombol); kembali?.focus?.(); };
  }, [isi, onJawab]);

  const Ikon = isi?.bahaya ? Warning : Question;
  return createPortal(
    <AnimatePresence>
      {isi && (
        <motion.div
          className={c.lapisan}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.18 }}
          onPointerDown={(e) => { if (e.target === e.currentTarget) onJawab(false); }}
        >
          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="kb-konfirmasi-judul"
            aria-describedby="kb-konfirmasi-isi"
            className={c.dialog}
            initial={{ opacity: 0, y: 12, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 34 }}
          >
            <span className={c.dialogIkon} data-bahaya={isi.bahaya || undefined}><Ikon size={22} weight="fill" aria-hidden="true" /></span>
            <h2 id="kb-konfirmasi-judul" className={c.dialogJudul}>{isi.judul}</h2>
            <div id="kb-konfirmasi-isi" className={c.dialogIsi}>
              {String(isi.isi || '').split('\n').filter(Boolean).map((baris) => <p key={baris}>{baris}</p>)}
            </div>
            <div className={c.dialogAksi}>
              <button ref={batal} type="button" className={c.tombolAbu} onClick={() => onJawab(false)}>{isi.batal || 'Batal'}</button>
              <button ref={lanjut} type="button" className={isi.bahaya ? c.tombolBahaya : c.tombolUtama} onClick={() => onJawab(true)}>{isi.aksi}</button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body,
  );
}
