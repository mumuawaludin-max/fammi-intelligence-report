import { useEffect, useRef, useState } from "react";
import { ArrowClockwise, CheckCircle, DownloadSimple, Trash, WarningCircle, X } from "@phosphor-icons/react";
import t from "./TombolSimpan.module.css";
import { OFFLINE } from "./bukuKonten";
import { berkasOffline } from "./bukuData";
import {
  batalSimpan, bisaOffline, formatUkuran, hapusOffline, mulaiSimpan, useDaring, useProsesSimpan, useTersimpan,
} from "./bukuOffline";

/**
 * Tombol simpan offline ala YouTube: ketuk untuk menyimpan, cincin kemajuan selama menyimpan
 * (ketuk lagi untuk batal), lalu tanda centang. Ketuk buku tersimpan untuk menu hapus atau
 * perbarui. `varian` "besar" untuk halaman detail, "ikon" untuk bilah pembaca. `kelas` adalah
 * kelas tombol dari halaman pemakai supaya bentuknya menyatu.
 */
export default function TombolSimpan({ buku, varian = "besar", kelas = "" }) {
  const simpanan = useTersimpan()[buku.slug];
  const proses = useProsesSimpan()[buku.slug];
  const daring = useDaring();
  const [menu, setMenu] = useState(false);
  const akarRef = useRef(null);

  useEffect(() => {
    if (!menu) return undefined;
    const tutup = (e) => { if (!akarRef.current?.contains(e.target)) setMenu(false); };
    const esc = (e) => { if (e.key === "Escape") { e.stopPropagation(); setMenu(false); } };
    document.addEventListener("pointerdown", tutup);
    document.addEventListener("keydown", esc, true);
    return () => {
      document.removeEventListener("pointerdown", tutup);
      document.removeEventListener("keydown", esc, true);
    };
  }, [menu]);

  if (!bisaOffline() || !buku.pdf_path || !buku.boleh_unduh) return null;

  const ikon = varian === "ikon";
  const simpan = () => mulaiSimpan(buku, berkasOffline(buku));
  const menyimpan = proses && !proses.galat;
  const versiLama = simpanan && simpanan.versi !== (buku.updated_at || null);

  let isi;
  if (menyimpan) {
    const label = OFFLINE.menyimpan(proses.persen);
    isi = (
      <button type="button" className={`${kelas} ${t.tombol}`} onClick={() => batalSimpan(buku.slug)} aria-label={`${label}. ${OFFLINE.batal}`} title={OFFLINE.batal}>
        <Cincin persen={proses.persen} />
        {!ikon && <span aria-hidden="true">{label}</span>}
      </button>
    );
  } else if (simpanan) {
    const label = simpanan.ukuran ? OFFLINE.tersimpanUkuran(formatUkuran(simpanan.ukuran)) : OFFLINE.tersimpan;
    isi = (
      <button
        type="button"
        className={`${kelas} ${t.tombol} ${t.tersimpan}`}
        onClick={() => setMenu((m) => !m)}
        aria-haspopup="menu"
        aria-expanded={menu}
        aria-label={`${label}. ${OFFLINE.menuLabel}`}
        title={label}
      >
        <CheckCircle size={20} weight="fill" aria-hidden="true" />
        {!ikon && <span>{label}</span>}
        {versiLama && <span className={t.titik} aria-label={OFFLINE.versiLama} />}
      </button>
    );
  } else if (proses?.galat) {
    const label = OFFLINE.galat[proses.galat];
    isi = (
      <button type="button" className={`${kelas} ${t.tombol} ${t.galat}`} onClick={simpan} disabled={!daring} aria-label={label} title={label}>
        <WarningCircle size={20} weight="fill" aria-hidden="true" />
        {!ikon && <span>{label}</span>}
      </button>
    );
  } else {
    const label = ikon ? OFFLINE.simpan : OFFLINE.simpanPanjang;
    isi = (
      <button
        type="button"
        className={`${kelas} ${t.tombol}`}
        onClick={simpan}
        disabled={!daring}
        aria-label={daring ? label : `${label}. ${OFFLINE.perluInternet}`}
        title={daring ? label : OFFLINE.perluInternet}
      >
        <DownloadSimple size={20} aria-hidden="true" />
        {!ikon && <span>{label}</span>}
      </button>
    );
  }

  return (
    <span ref={akarRef} className={`${t.akar} ${ikon ? t.akarIkon : ""}`}>
      {isi}
      {menu && simpanan && (
        <span className={`${t.menu} ${ikon ? t.menuGelap : ""}`} role="menu" aria-label={OFFLINE.menuLabel}>
          {versiLama && daring && (
            <button type="button" role="menuitem" onClick={() => { setMenu(false); simpan(); }}>
              <ArrowClockwise size={18} aria-hidden="true" /> {OFFLINE.perbarui}
            </button>
          )}
          <button type="button" role="menuitem" onClick={() => { setMenu(false); hapusOffline(buku.slug); }}>
            <Trash size={18} aria-hidden="true" /> {OFFLINE.hapus}
          </button>
        </span>
      )}
    </span>
  );
}

/** Cincin kemajuan dengan tanda silang di tengah (ketuk untuk batal). */
function Cincin({ persen }) {
  const r = 9;
  const keliling = 2 * Math.PI * r;
  return (
    <span className={t.cincin} aria-hidden="true">
      <svg viewBox="0 0 24 24" width="24" height="24">
        <circle cx="12" cy="12" r={r} className={t.cincinJalur} />
        <circle
          cx="12" cy="12" r={r}
          className={t.cincinIsi}
          strokeDasharray={keliling}
          strokeDashoffset={keliling * (1 - Math.max(4, persen) / 100)}
        />
      </svg>
      <X size={10} weight="bold" className={t.cincinX} />
    </span>
  );
}
