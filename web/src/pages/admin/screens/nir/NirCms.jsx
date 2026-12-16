// Admin CMS > Rapor Karakter (NIR). Enam layar dalam satu menu (arsitektur 8.3): Integrasi
// Superhuman, Template Laporan, Sekolah, Penarikan Periode, Tindak Lanjut, Akun & Tautan.
// Klien Supabase disuntik lewat prop supaya pratinjau dev bisa memakai Supabase tiruan.

import { useCallback, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Buildings, ChatCircleText, CloudArrowDown, FileText, LinkSimple, PlugsConnected, X,
} from "@phosphor-icons/react";
import { supabase } from "../../../../lib/supabase";
import { useKonfirmasi } from "../katalogBuku/Konfirmasi";
import { KonteksNir } from "./konteks.js";
import LayarIntegrasi from "./LayarIntegrasi.jsx";
import LayarTemplate from "./LayarTemplate.jsx";
import LayarSekolah from "./LayarSekolah.jsx";
import LayarPeriode from "./LayarPeriode.jsx";
import LayarTindakLanjut from "./LayarTindakLanjut.jsx";
import LayarAkun from "./LayarAkun.jsx";
import c from "./nirCms.module.css";

const LAYAR_NIR = [
  { id: "integrasi", label: "Integrasi Superhuman", Ikon: PlugsConnected, Layar: LayarIntegrasi },
  { id: "template", label: "Template Laporan", Ikon: FileText, Layar: LayarTemplate },
  { id: "sekolah", label: "Sekolah", Ikon: Buildings, Layar: LayarSekolah },
  { id: "periode", label: "Penarikan Periode", Ikon: CloudArrowDown, Layar: LayarPeriode },
  { id: "tindak-lanjut", label: "Tindak Lanjut", Ikon: ChatCircleText, Layar: LayarTindakLanjut },
  { id: "akun", label: "Akun & Tautan", Ikon: LinkSimple, Layar: LayarAkun },
];

/**
 * @param {{ klien?: object, layarAwal?: string, sekolahAwal?: string,
 *   berkasContoh?: object|null, izinkanTanpaPdf?: boolean }} props
 *   berkasContoh dan izinkanTanpaPdf hanya diisi pratinjau dev.
 */
export function NirCms({ klien = supabase, layarAwal = "integrasi", sekolahAwal = "", berkasContoh = null, izinkanTanpaPdf = false }) {
  const [layar, setLayar] = useState(LAYAR_NIR.some((l) => l.id === layarAwal) ? layarAwal : "integrasi");
  const [sekolahId, setSekolahId] = useState(sekolahAwal);
  const [toast, setToast] = useState([]);
  const [tanya, dialog] = useKonfirmasi();

  const beriTahu = useCallback((teks, nada = "info") => {
    const id = Math.random().toString(36).slice(2);
    setToast((t) => [...t.slice(-3), { id, teks, nada }]);
    setTimeout(() => setToast((t) => t.filter((x) => x.id !== id)), nada === "bahaya" ? 9000 : 5000);
  }, []);

  // Penjaga data sekali tampil (PIN belum diunduh). Disimpan di ref supaya tidak memicu render.
  const penjaga = useRef(null);
  const aturPenjaga = useCallback((pesan) => { penjaga.current = pesan || null; }, []);
  const bolehPindah = useCallback(async () => {
    if (!penjaga.current) return true;
    const ok = await tanya({ judul: "Tinggalkan halaman ini?", isi: penjaga.current, aksi: "Tinggalkan", bahaya: true });
    if (ok) penjaga.current = null;
    return ok;
  }, [tanya]);
  const pindahLayar = useCallback(async (id) => { if (await bolehPindah()) setLayar(id); }, [bolehPindah]);
  const pilihSekolah = useCallback(async (id) => { if (await bolehPindah()) setSekolahId(id); }, [bolehPindah]);

  const nilai = useMemo(() => ({
    klien, beriTahu, tanya, sekolahId, setSekolahId: pilihSekolah, berkasContoh, izinkanTanpaPdf, pindahLayar, aturPenjaga, bolehPindah,
  }), [klien, beriTahu, tanya, sekolahId, pilihSekolah, berkasContoh, izinkanTanpaPdf, pindahLayar, aturPenjaga, bolehPindah]);

  const aktif = LAYAR_NIR.find((l) => l.id === layar) ?? LAYAR_NIR[0];
  const { Layar } = aktif;

  return (
    <KonteksNir.Provider value={nilai}>
      <div className={c.akar}>
        <header className={c.kepala}>
          <div>
            <p className={c.eyebrow}>Rapor Karakter (NIR)</p>
            <h1 className={c.judulLayar}>{aktif.label}</h1>
          </div>
        </header>
        <nav className={c.tabBaris} aria-label="Layar Rapor Karakter">
          {LAYAR_NIR.map(({ id, label, Ikon }) => (
            <button key={id} type="button" className={c.tab} data-aktif={id === layar || undefined} aria-current={id === layar ? "page" : undefined} onClick={() => pindahLayar(id)}>
              <Ikon size={16} weight={id === layar ? "fill" : "regular"} aria-hidden="true" />
              {label}
            </button>
          ))}
        </nav>
        <Layar />
        {dialog}
        <div className={c.toastWadah} aria-live="polite">
          <AnimatePresence>
            {toast.map((t) => (
              <motion.div key={t.id} className={c.toast} data-nada={t.nada} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
                <span className={c.isi}>{t.teks}</span>
                <button type="button" aria-label="Tutup" onClick={() => setToast((x) => x.filter((y) => y.id !== t.id))}><X size={14} weight="bold" /></button>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </KonteksNir.Provider>
  );
}

export default NirCms;
