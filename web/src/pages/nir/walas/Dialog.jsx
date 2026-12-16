// Dialog modal memakai elemen <dialog> bawaan (showModal): fokus terkunci di dalam, Esc menutup,
// dan latar di luar tidak bisa diklik. Dipasang hanya saat terbuka.

import { useEffect, useRef, useState } from "react";
import { IkonKotak, Tombol } from "../bersama/Ui.jsx";
import { pulihkanFokus } from "./fokus.js";
import css from "./walas.module.css";

/**
 * @param {{ judul: string, ikon?: string, onTutup: () => void, children: any, kaki?: any, idJudul: string }} props
 */
export default function Dialog({ judul, ikon, onTutup, children, kaki, idJudul }) {
  const ref = useRef(null);
  const tutupRef = useRef(onTutup);
  // Tombol pemicu dicatat saat render pertama (sebelum showModal memindah fokus ke dalam dialog).
  const [pemicu] = useState(() => (typeof document === "undefined" ? null : document.activeElement));
  useEffect(() => {
    tutupRef.current = onTutup;
  }, [onTutup]);

  // Dialog ditutup dengan melepasnya dari DOM (pemanggil berhenti merender), bukan close(),
  // supaya efek ganda StrictMode tidak memicu event close yang menutup dialog sendiri. Karena
  // tidak lewat close(), fokus dikembalikan sendiri ke pemicu saat dialog dilepas. Cleanup efek
  // pasif berjalan sesudah elemen dialog lepas dari DOM, jadi fokus sudah jatuh ke body; pada
  // lepas-pasang StrictMode fokus masih di dalam dialog dan pulihkanFokus tidak merebutnya.
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal?.();
    const saatBatal = (e) => {
      e.preventDefault();
      tutupRef.current?.();
    };
    el?.addEventListener("cancel", saatBatal);
    return () => {
      el?.removeEventListener("cancel", saatBatal);
      pulihkanFokus(pemicu, document);
    };
  }, [pemicu]);

  return (
    <dialog ref={ref} className={css.dialog} aria-labelledby={idJudul}>
      <div className={css.dialogKotak}>
        <div className={css.dialogKepala}>
          <h2 id={idJudul} className={css.dialogJudul}>
            {ikon && <IkonKotak nama={ikon} nada="lembut" />}
            <span>{judul}</span>
          </h2>
          <Tombol ikon="close" onClick={() => tutupRef.current?.()}>Tutup</Tombol>
        </div>
        {children}
        {kaki && <div className={css.dialogKaki}>{kaki}</div>}
      </div>
    </dialog>
  );
}
