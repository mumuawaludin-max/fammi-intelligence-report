import { useCallback, useEffect, useMemo, useReducer, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { CheckCircle } from "@phosphor-icons/react";
import { TalentaKonteks } from "./konteks";
import { ID_WADAH_LEMBAR, INDUK_LAYAR, LAYAR_KELUARGA, PERAN_IDS, cariMasuk, cariPeran, masukSah } from "./layarTalenta.js";
import { muatKeadaan, simpanKeadaan, ubah } from "./keadaan.js";
import AplikasiKeluarga from "./keluarga/AplikasiKeluarga";
import DasborSekolah from "./sekolah/DasborSekolah";
import { KontrolTepi } from "./KontrolDemo";
import dasar from "./talenta.module.css";

const KUNCI_UI = "fammi.demo.talenta.ui.v1";
const NAV_AWAL = { tab: "peta", sekolahId: null, kelasId: null, siswaId: null };

function penyimpanan() {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

// Peran dan layar terakhir dipulihkan hanya bila pintu masuknya sama; pintu masuk lain mulai dari
// perannya sendiri (mis. tombol Kepala Sekolah selalu membuka dashboard kepala sekolah).
function uiAwal(masuk) {
  const awal = { masuk, peran: cariMasuk(masuk).peran, layar: { ortu: "beranda", anak: "beranda" }, param: null, nav: NAV_AWAL, kenal: false, pembuka: 0 };
  try {
    const s = JSON.parse(penyimpanan()?.getItem(KUNCI_UI) || "null");
    if (s && s.masuk === masuk && PERAN_IDS.includes(s.peran)) {
      return { ...awal, peran: s.peran, layar: { ...awal.layar, ...s.layar }, nav: { ...NAV_AWAL, ...s.nav }, kenal: Boolean(s.kenal) };
    }
  } catch {
    // Simpanan rusak: mulai dari awal.
  }
  return awal;
}

// Di aplikasi keluarga pesan singkat muncul di dalam bingkai ponsel, bukan di luar layarnya.
function Toast({ pesan, diPonsel }) {
  const isi = (
    <div key={pesan.n} className={`toast ${diPonsel ? "di-ponsel" : ""}`} aria-hidden="true">
      <CheckCircle size={18} weight="fill" color="#7BE07B" />
      {pesan.teks}
    </div>
  );
  const wadah = diPonsel ? document.getElementById(ID_WADAH_LEMBAR.ponsel) : null;
  return wadah ? createPortal(isi, wadah) : isi;
}

/**
 * Talent & Life Design: prototipe klik demo modul Minat Bakat Fammi (2026-11-14). Satu profil anak
 * terhubung dengan ortu dan kelasnya, jadi catatan di satu layar tampak di layar lain:
 *   - aplikasi keluarga (orang tua dan remaja, ponsel) yang berjalan seperti aplikasi sungguhan dari
 *     layar pembuka: Screening Berkala, Pemetaan Potensi, Misi Personal, Peran Orangtua, Refleksi &
 *     Portofolio;
 *   - dashboard wali kelas, kepala sekolah, dan yayasan (desktop): Insight Sekolah, hanya baca.
 *
 * Semuanya data contoh di browser tanpa panggilan server. Progres disimpan di sessionStorage supaya
 * bertahan saat pindah peran dan muat ulang. Dibuka dari penampil demo (DemoReportViewer, tampilan
 * berjenis "prototipe") dan dimuat terpisah (lazy).
 *
 * layarAwal: id pintu masuk dari registri demo (keluarga, walas, kepsek, yayasan).
 */
export default function TalentLifeDesign({ layarAwal }) {
  const masuk = masukSah(layarAwal);
  const [k, kirim] = useReducer(ubah, null, () => muatKeadaan(penyimpanan()));
  const [ui, setUi] = useState(() => uiAwal(masuk));
  const [pesan, setPesan] = useState(null);
  const timerRef = useRef(null);
  const nomorRef = useRef(0);

  useEffect(() => simpanKeadaan(penyimpanan(), k), [k]);
  useEffect(() => {
    try {
      penyimpanan()?.setItem(KUNCI_UI, JSON.stringify({ masuk: ui.masuk, peran: ui.peran, layar: ui.layar, nav: ui.nav, kenal: ui.kenal }));
    } catch {
      // Penyimpanan diblokir: demo tetap jalan dari memori.
    }
  }, [ui]);
  useEffect(() => () => window.clearTimeout(timerRef.current), []);

  const toast = useCallback((teks) => {
    window.clearTimeout(timerRef.current);
    nomorRef.current += 1;
    setPesan({ teks, n: nomorRef.current });
    timerRef.current = window.setTimeout(() => setPesan(null), 3200);
  }, []);

  const gantiPeran = useCallback((peran, layar) => {
    if (!PERAN_IDS.includes(peran)) return;
    setUi((u) => ({
      ...u,
      peran,
      param: null,
      // Berganti profil selalu mendarat di beranda profil itu, kecuali layar tujuannya disebut.
      layar: LAYAR_KELUARGA[peran] ? { ...u.layar, [peran]: LAYAR_KELUARGA[peran].includes(layar) ? layar : "beranda" } : u.layar,
      nav: u.peran === peran ? u.nav : NAV_AWAL,
    }));
  }, []);

  const buka = useCallback((layar, param = null) => {
    setUi((u) => (LAYAR_KELUARGA[u.peran]?.includes(layar) ? { ...u, layar: { ...u.layar, [u.peran]: layar }, param } : u));
  }, []);

  const kembali = useCallback(() => {
    setUi((u) => {
      const daftar = LAYAR_KELUARGA[u.peran] || [];
      const tujuan = [u.param?.dari, INDUK_LAYAR[u.layar[u.peran]], "beranda"].find((x) => daftar.includes(x));
      return { ...u, layar: { ...u.layar, [u.peran]: tujuan }, param: null };
    });
  }, []);

  const setNav = useCallback((ubahNav) => {
    setUi((u) => ({ ...u, nav: { ...u.nav, ...(typeof ubahNav === "function" ? ubahNav(u.nav) : ubahNav) } }));
  }, []);

  const muatContoh = useCallback((skenario, tahap) => {
    kirim({ jenis: "muat-contoh", skenario, tahap });
    // Dari awal: layar pembuka dan perkenalan diputar lagi. Tahap lain langsung ke dalam aplikasi.
    setUi((u) => ({ ...u, layar: { ortu: "beranda", anak: "beranda" }, param: null, nav: { ...NAV_AWAL, tab: u.nav.tab }, kenal: tahap !== "awal", pembuka: u.pembuka + 1 }));
  }, []);

  const sudahKenal = useCallback(() => setUi((u) => (u.kenal ? u : { ...u, kenal: true })), []);

  const nilai = useMemo(
    () => ({ k, kirim, peran: ui.peran, gantiPeran, layar: ui.layar[ui.peran], param: ui.param, buka, kembali, nav: ui.nav, setNav, muatContoh, toast, kenal: ui.kenal, sudahKenal, pembuka: ui.pembuka }),
    [k, ui, gantiPeran, buka, kembali, setNav, muatContoh, toast, sudahKenal],
  );

  const keluarga = cariPeran(ui.peran).kelompok === "keluarga";

  return (
    <TalentaKonteks.Provider value={nilai}>
      <div className={dasar.scope} data-tl-akar="">
        <div className="tl-latar" aria-hidden="true" />
        {keluarga ? <AplikasiKeluarga /> : <DasborSekolah />}
        <KontrolTepi />
        <div id={ID_WADAH_LEMBAR.akar} />
        <div className="sr" role="status" aria-live="polite">{pesan?.teks || ""}</div>
        {pesan && <Toast pesan={pesan} diPonsel={keluarga} />}
      </div>
    </TalentaKonteks.Provider>
  );
}
