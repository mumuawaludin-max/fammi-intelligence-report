import { useCallback, useState } from 'react';
import { Konfirmasi } from './DialogKonfirmasi';

/**
 * Dialog konfirmasi pengganti window.confirm.
 * const [tanya, dialog] = useKonfirmasi(); if (!(await tanya({ judul, isi, aksi, bahaya }))) return;
 * Render `dialog` sekali di layar. Dipasang lewat portal ke body supaya posisi fixed tidak ikut
 * transform animasi induknya.
 */
export function useKonfirmasi() {
  const [isi, setIsi] = useState(null);
  const tanya = useCallback((opsi) => new Promise((selesai) => setIsi({ ...opsi, selesai })), []);
  const jawab = useCallback((ya) => {
    setIsi((lama) => { lama?.selesai(ya); return null; });
  }, []);
  return [tanya, <Konfirmasi key="konfirmasi" isi={isi} onJawab={jawab} />];
}
