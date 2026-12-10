import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowLeft, ArrowRight, ArrowsIn, ArrowsOut, CalendarBlank, SquaresFour, CalendarDots, CaretDown, Check, DownloadSimple, List, SignOut, X } from "@phosphor-icons/react";
import LogoAssaadah from "./LogoAssaadah";
import RaporHalaman from "./RaporHalaman";
import { Ikon } from "./ikonRapor";
import { HALAMAN, cariHalaman, halamanSah, tombolDock } from "./raporMeta";
import { nomorHalaman } from "./raporAturan";
import { RAPOR_CONTOH } from "./raporContoh";
import s from "./rapor.module.css";

const DOCK = tombolDock();

// Di desktop satu halaman rapor tampil sebagai slide 16:9 seukuran layar (instruksi pemilik produk
// 2026-12-10): slide ditata pada ukuran tetap ini lalu diperbesar/diperkecil dengan `zoom` supaya
// mengisi ruang di antara kepala dan dock. Di layar sempit atau pendek, halaman tetap mengalir dan
// bisa digulir.
export const LEBAR_SLIDE = 1280;
export const TINGGI_SLIDE = 720;
// Di PDF, slide berbagi halaman 720 px dengan kepala cetak (40 px + jarak 12 px + bantalan 2 x 20 px).
const SKALA_CETAK = (TINGGI_SLIDE - 92) / TINGGI_SLIDE;
// Di luar layar penuh slide tidak diperkecil di bawah ini supaya huruf tetap terbaca; bila jendela
// terlalu pendek, slide menggulir sedikit di dalam panggung. Layar penuh selalu pas satu layar.
const SKALA_MIN = 0.8;
const MEDIA_SLIDE = "screen and (min-width: 881px) and (min-height: 520px)";

function useSlide(panggungRef, penuh) {
  const [aktif, setAktif] = useState(() => typeof window !== "undefined" && window.matchMedia?.(MEDIA_SLIDE).matches === true);
  const [skala, setSkala] = useState(1);

  useEffect(() => {
    const mq = window.matchMedia?.(MEDIA_SLIDE);
    if (!mq) return undefined;
    const ubah = () => setAktif(mq.matches);
    mq.addEventListener("change", ubah);
    return () => mq.removeEventListener("change", ubah);
  }, []);

  useLayoutEffect(() => {
    const el = panggungRef.current;
    if (!aktif || !el || typeof ResizeObserver === "undefined") return undefined;
    const ukur = () => {
      const { width, height } = el.getBoundingClientRect();
      if (width <= 0 || height <= 0) return;
      const pas = Math.min(width / LEBAR_SLIDE, height / TINGGI_SLIDE);
      setSkala(penuh ? pas : Math.max(pas, Math.min(SKALA_MIN, width / LEBAR_SLIDE)));
    };
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, [aktif, panggungRef, penuh]);

  return { aktif, skala };
}

// Layar penuh (instruksi pemilik produk 2026-12-10): hanya slide dan dock mengambang yang tampil.
// Yang dibuat layar penuh adalah akar rapor, jadi kepala aplikasi dan bilah demo ikut hilang.
function useLayarPenuh(akarRef) {
  const [penuh, setPenuh] = useState(false);
  const [diam, setDiam] = useState(false);
  const bisa = typeof document !== "undefined" && document.fullscreenEnabled === true;

  useEffect(() => {
    const ubah = () => {
      setPenuh(document.fullscreenElement != null && document.fullscreenElement === akarRef.current);
      setDiam(false);
    };
    document.addEventListener("fullscreenchange", ubah);
    return () => document.removeEventListener("fullscreenchange", ubah);
  }, [akarRef]);

  const alih = useCallback(() => {
    if (!bisa) return;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    else akarRef.current?.requestFullscreen?.().catch(() => {});
  }, [akarRef, bisa]);

  // Saat layar penuh, dock dan kursor disembunyikan setelah tetikus diam sebentar.
  useEffect(() => {
    if (!penuh) return undefined;
    let t = window.setTimeout(() => setDiam(true), 2500);
    const bangun = () => {
      setDiam(false);
      window.clearTimeout(t);
      t = window.setTimeout(() => setDiam(true), 2500);
    };
    window.addEventListener("mousemove", bangun);
    window.addEventListener("touchstart", bangun);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("mousemove", bangun);
      window.removeEventListener("touchstart", bangun);
    };
  }, [penuh]);

  return { bisa, penuh, diam: penuh && diam, alih };
}

/**
 * Rapor Yayasan Islam Assa'adah: laporan sembilan halaman untuk pimpinan yayasan (TKIT dan SDIT),
 * dari kanvas desain pemilik produk "Slide Yayasan v2" (2026-12-10). Halaman berpindah lewat panah,
 * tombol dock di bawah, laci menu, atau tombol panah keyboard; Download Laporan mencetak kesembilan
 * halaman berurutan (simpan sebagai PDF lewat dialog cetak browser).
 *
 * Tampilan ini tidak menghitung apa pun: semua angka, nada warna, dan kalimat temuan dibaca dari
 * `data` (bentuknya di raporContoh.js). Selama `data.contoh` benar, penanda Data contoh tampil.
 *
 * Dipakai di dua tempat:
 *   - demo Education & Character (prototipe "rapor-yayasan-assaadah", tombol Yayasan), lewat
 *     DemoReportViewer; `layarAwal` = id halaman pembuka;
 *   - pratinjau dev server ?preview=rapor-assaadah;
 *   - akun Yayasan yang yayasannya bertampilan 'rapor-yayasan', lewat RaporYayasanApp (data asli
 *     dari tabel rapor_yayasan). `onKeluar` memunculkan tombol Keluar di laci menu.
 */
export default function RaporYayasanAssaadah({ data = RAPOR_CONTOH, layarAwal, onGantiPeriode, onKeluar }) {
  const [halamanId, setHalamanId] = useState(() => halamanSah(layarAwal));
  const [arah, setArah] = useState(1);
  const [laciBuka, setLaciBuka] = useState(false);
  const [cetak, setCetak] = useState(false);
  const akarRef = useRef(null);
  const panggungRef = useRef(null);
  const layarPenuh = useLayarPenuh(akarRef);
  // Dock bisa diperkecil jadi satu tombol di tengah supaya tidak menutupi isi slide.
  const [dockKecil, setDockKecil] = useState(false);
  const slide = useSlide(panggungRef, layarPenuh.penuh);
  const alihLayarPenuh = layarPenuh.alih;

  const meta = cariHalaman(halamanId);
  const halaman = data.halaman?.[halamanId];
  const indeks = meta.indeks;

  const pindah = useCallback(
    (id) => {
      const tujuan = cariHalaman(id);
      if (!tujuan || tujuan.id === halamanId) return;
      setArah(tujuan.indeks > indeks ? 1 : -1);
      setHalamanId(tujuan.id);
      setLaciBuka(false);
      // Halaman baru dibaca dari atas; penampil demo menggulir di wadahnya sendiri.
      akarRef.current?.scrollIntoView?.({ block: "start", behavior: "smooth" });
    },
    [halamanId, indeks],
  );

  const geser = useCallback(
    (langkah) => {
      const tujuan = HALAMAN[indeks + langkah];
      if (tujuan) pindah(tujuan.id);
    },
    [indeks, pindah],
  );

  // Panah kiri/kanan berpindah halaman, kecuali saat mengetik atau saat laci terbuka.
  useEffect(() => {
    const tekan = (e) => {
      if (laciBuka || e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = e.target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || e.target?.isContentEditable) return;
      if (e.key === "ArrowRight") geser(1);
      if (e.key === "ArrowLeft") geser(-1);
      if (e.key === "f" || e.key === "F") alihLayarPenuh();
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [geser, laciBuka, alihLayarPenuh]);

  // Cetak: render kesembilan halaman dulu, baru buka dialog cetak.
  useEffect(() => {
    if (!cetak) return undefined;
    if (document.fullscreenElement) document.exitFullscreen?.().catch(() => {});
    const selesai = () => setCetak(false);
    window.addEventListener("afterprint", selesai);
    const t = window.setTimeout(() => window.print(), 120);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("afterprint", selesai);
    };
  }, [cetak]);

  return (
    <MotionConfig reducedMotion="user">
      <div ref={akarRef} className={`${s.scope} ${s.halaman}`} data-slide={slide.aktif ? "" : undefined} data-penuh={layarPenuh.penuh ? "" : undefined} data-diam={layarPenuh.diam ? "" : undefined}>
        <div className={s.bingkai}>
          <header className={s.kepala}>
            <button type="button" className={`${s.pil} ${s.pilMenu}`} onClick={() => setLaciBuka(true)} aria-label="Buka daftar halaman">
              <List size={20} weight="bold" aria-hidden="true" />
              <LogoAssaadah className={s.logoKecil} judul="" />
              <span>{data.yayasan.nama}</span>
            </button>
            <div className={s.kepalaKanan}>
              {data.contoh && <span className={s.penandaContoh}>Data contoh</span>}
              <PilihPeriode data={data} onGanti={onGantiPeriode} />
              <button type="button" className={s.pil} onClick={() => setCetak(true)} aria-label="Download Laporan">
                <DownloadSimple size={18} weight="bold" aria-hidden="true" />
                <span className={s.pilUnduhTeks}>Download Laporan</span>
              </button>
            </div>
          </header>

          <div ref={panggungRef} className={s.panggung}>
          <main
            className={`${s.kartuUtama} ${slide.aktif ? s.slide : ""}`}
            aria-live="polite"
            style={slide.aktif ? { width: LEBAR_SLIDE, height: TINGGI_SLIDE, zoom: slide.skala } : undefined}
          >
            <div className={s.judulBaris}>
              <h1 className={s.judul}>{halaman?.judul}</h1>
              <div className={s.navHalaman}>
                {halaman?.tahunAjaran && (
                  <span className={s.chipTa}>
                    <CalendarBlank size={14} weight="fill" aria-hidden="true" />
                    {halaman.tahunAjaran}
                  </span>
                )}
                <span className={s.nomor} aria-label={`Halaman ${indeks + 1} dari ${HALAMAN.length}`}>
                  {nomorHalaman(indeks)}
                </span>
                <button type="button" className={s.tombolBulat} onClick={() => geser(-1)} disabled={indeks === 0} aria-label="Halaman sebelumnya">
                  <ArrowLeft size={20} weight="bold" />
                </button>
                <button
                  type="button"
                  className={s.tombolBulat}
                  onClick={() => geser(1)}
                  disabled={indeks === HALAMAN.length - 1}
                  aria-label="Halaman berikutnya"
                >
                  <ArrowRight size={20} weight="bold" />
                </button>
              </div>
            </div>

            <AnimatePresence mode="wait" initial={false} custom={arah}>
              <motion.div
                key={halamanId}
                custom={arah}
                initial={{ opacity: 0, x: arah * 24 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: arah * -24 }}
                transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
                className={s.isiSlide}
              >
                {halaman ? <RaporHalaman halaman={halaman} contoh={data.contoh} /> : null}
              </motion.div>
            </AnimatePresence>
          </main>
          </div>

          <Dock aktif={halamanId} onPilih={pindah} layarPenuh={layarPenuh} kecil={dockKecil} onKecil={setDockKecil} />
        </div>

        <AnimatePresence>
          {laciBuka && <LaciMenu data={data} aktif={halamanId} onPilih={pindah} onTutup={() => setLaciBuka(false)} onKeluar={onKeluar} />}
        </AnimatePresence>

        {cetak && <SemuaHalamanCetak data={data} />}
      </div>
    </MotionConfig>
  );
}

function PilihPeriode({ data, onGanti }) {
  const [buka, setBuka] = useState(false);
  const wadahRef = useRef(null);
  const daftar = data.periodeTersedia?.length ? data.periodeTersedia : [data.periode];

  useEffect(() => {
    if (!buka) return undefined;
    const luar = (e) => {
      if (!wadahRef.current?.contains(e.target)) setBuka(false);
    };
    const esc = (e) => e.key === "Escape" && setBuka(false);
    document.addEventListener("pointerdown", luar);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("pointerdown", luar);
      document.removeEventListener("keydown", esc);
    };
  }, [buka]);

  return (
    <div ref={wadahRef} className={s.periodeWadah}>
      <button type="button" className={s.pil} aria-haspopup="listbox" aria-expanded={buka} onClick={() => setBuka((b) => !b)}>
        <CalendarDots size={20} weight="fill" aria-hidden="true" />
        <span className={`${s.pilLabel} ${s.pilPeriodeTeks}`}>Periode</span>
        <span className={s.pilPeriode}>{data.periode.label}</span>
        <CaretDown size={14} weight="bold" aria-hidden="true" />
      </button>
      <AnimatePresence>
        {buka && (
          <motion.ul
            className={s.periodeDaftar}
            role="listbox"
            aria-label="Pilih periode"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
          >
            {daftar.map((p) => {
              const terpilih = p.id === data.periode.id;
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={terpilih}
                    className={s.periodeOpsi}
                    onClick={() => {
                      setBuka(false);
                      if (!terpilih) onGanti?.(p.id);
                    }}
                  >
                    {p.label}
                    {terpilih && <Check size={16} weight="bold" aria-hidden="true" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}

function Dock({ aktif, onPilih, layarPenuh, kecil, onKecil }) {
  if (kecil) {
    return (
      <nav className={s.dockWadah} aria-label="Halaman laporan">
        <motion.button
          type="button"
          className={s.dockMini}
          onClick={() => onKecil(false)}
          aria-label="Tampilkan navigasi halaman"
          title="Tampilkan navigasi halaman"
          initial={{ scale: 0.6, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
        >
          <SquaresFour size={22} weight="fill" />
        </motion.button>
      </nav>
    );
  }
  return (
    <nav className={s.dockWadah} aria-label="Halaman laporan">
      <motion.div
        className={s.dock}
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
      >
        {DOCK.map((t) => {
          const diSini = t.halaman.includes(aktif);
          const label = t.halaman.map((id) => cariHalaman(id).label).join(", ");
          // Tombol berkelompok (Karakter) berputar ke halaman berikutnya di kelompoknya bila sudah aktif.
          const tujuan = diSini ? t.halaman[(t.halaman.indexOf(aktif) + 1) % t.halaman.length] : t.halaman[0];
          return (
            <div key={t.id} style={{ display: "contents" }}>
              <div className={s.dockItem}>
                <button
                  type="button"
                  className={s.dockTombol}
                  data-nada={t.nada ?? ""}
                  aria-current={diSini ? "page" : undefined}
                  aria-label={label}
                  title={label}
                  onClick={() => onPilih(tujuan)}
                >
                  <Ikon nama={t.ikon} size={20} weight={t.ikon === "ringkasan" ? "bold" : "fill"} />
                </button>
                <span className={s.dockTitik} aria-hidden="true">
                  {t.halaman.map((id) => (
                    <span key={id} data-aktif={id === aktif ? "ya" : "tidak"} />
                  ))}
                </span>
              </div>
              {t.pemisah && <span className={s.dockPemisah} aria-hidden="true" />}
            </div>
          );
        })}
        {layarPenuh?.bisa && (
          <>
            <span className={s.dockPemisah} aria-hidden="true" />
            <div className={s.dockItem}>
              <button
                type="button"
                className={s.dockTombol}
                aria-pressed={layarPenuh.penuh}
                aria-label={layarPenuh.penuh ? "Keluar dari layar penuh" : "Layar penuh"}
                title={layarPenuh.penuh ? "Keluar dari layar penuh (F)" : "Layar penuh (F)"}
                onClick={layarPenuh.alih}
              >
                {layarPenuh.penuh ? <ArrowsIn size={20} weight="bold" /> : <ArrowsOut size={20} weight="bold" />}
              </button>
              <span className={s.dockTitik} aria-hidden="true" />
            </div>
          </>
        )}
        <div className={s.dockItem}>
          <button
            type="button"
            className={`${s.dockTombol} ${s.dockPerkecil}`}
            aria-label="Perkecil navigasi"
            title="Perkecil navigasi"
            onClick={() => onKecil(true)}
          >
            <CaretDown size={18} weight="bold" />
          </button>
          <span className={s.dockTitik} aria-hidden="true" />
        </div>
      </motion.div>
    </nav>
  );
}

function LaciMenu({ data, aktif, onPilih, onTutup, onKeluar }) {
  const tutupRef = useRef(null);
  useEffect(() => {
    tutupRef.current?.focus();
    const esc = (e) => e.key === "Escape" && onTutup();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [onTutup]);

  return (
    <>
      <motion.div className={s.tirai} onClick={onTutup} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.aside
        className={s.laci}
        role="dialog"
        aria-modal="true"
        aria-label="Daftar halaman laporan"
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
      >
        <div className={s.laciKepala}>
          <div>
            <LogoAssaadah className={s.logoBesar} />
            <p className={s.laciNama}>{data.yayasan.nama}</p>
            <p className={s.laciSub}>Laporan Yayasan · {data.periode.label}</p>
          </div>
          <button ref={tutupRef} type="button" className={s.tombolBulat} onClick={onTutup} aria-label="Tutup daftar halaman">
            <X size={18} weight="bold" />
          </button>
        </div>
        <ul className={s.laciDaftar}>
          {HALAMAN.map((h) => (
            <li key={h.id}>
              <button
                type="button"
                className={s.laciItem}
                aria-current={h.id === aktif ? "page" : undefined}
                onClick={() => onPilih(h.id)}
              >
                <span className={s.laciKode}>{h.kode}</span>
                <span style={{ flex: 1 }}>{data.halaman?.[h.id]?.judul ?? h.label}</span>
              </button>
            </li>
          ))}
        </ul>
        <p className={s.laciKaki}>
          {data.contoh ? "Angka di laporan ini data contoh dari desain, belum diolah dari berkas sekolah." : `Sumber: rekap TKIT dan SDIT ${data.yayasan.singkat}.`}
        </p>
        {onKeluar && (
          <button type="button" className={s.laciKeluar} onClick={onKeluar}>
            <SignOut size={18} weight="bold" aria-hidden="true" />
            Keluar
          </button>
        )}
      </motion.aside>
    </>
  );
}

// Dirender ke document.body lewat portal: penampil demo menggulir di bingkai ber-overflow, dan
// isi di dalamnya akan terpotong saat dicetak.
function SemuaHalamanCetak({ data }) {
  const daftar = useMemo(() => HALAMAN.map((h) => ({ meta: h, isi: data.halaman?.[h.id] })).filter((x) => x.isi), [data]);
  return createPortal(
    <div className={`${s.scope} ${s.cetakSaja}`} aria-hidden="true">
      {/* Satu halaman PDF = satu slide 16:9 (13,33 x 7,5 inci). Dipasang hanya selama cetak supaya
          tidak mengubah ukuran kertas halaman FIR lain. */}
      <style>{`@page { size: ${LEBAR_SLIDE}px ${TINGGI_SLIDE}px; margin: 0; }`}</style>
      <MotionConfig reducedMotion="always">
        {daftar.map(({ meta, isi }, i) => (
          // Satu halaman rapor = satu halaman PDF 16:9 (1280 x 720 px, sama dengan slide layar).
          <section key={meta.id} className={s.cetakHalaman}>
            <div className={s.cetakKepala}>
              <LogoAssaadah className={s.logoKecil} judul="" />
              <span className={s.cetakNama}>Laporan {data.yayasan.nama}</span>
              <span className={s.cetakPeriode}>
                Periode {data.periode.label}
                {data.contoh ? " · Data contoh" : ""}
              </span>
            </div>
            <div className={`${s.kartuUtama} ${s.slide}`} style={{ width: LEBAR_SLIDE, height: TINGGI_SLIDE, zoom: SKALA_CETAK }}>
              <div className={s.judulBaris}>
                <h2 className={s.judul}>{isi.judul}</h2>
                <span className={s.nomor}>
                  {nomorHalaman(i)}
                  {isi.tahunAjaran ? ` · ${isi.tahunAjaran}` : ""}
                </span>
              </div>
              <div className={s.isiSlide}>
                <RaporHalaman halaman={isi} contoh={data.contoh} />
              </div>
            </div>
          </section>
        ))}
      </MotionConfig>
    </div>,
    document.body,
  );
}
