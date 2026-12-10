import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ArrowLeft, ArrowRight, CalendarBlank, CalendarDots, CaretDown, Check, DownloadSimple, List, SignOut, X } from "@phosphor-icons/react";
import LogoAssaadah from "./LogoAssaadah";
import RaporHalaman from "./RaporHalaman";
import { Ikon } from "./ikonRapor";
import { HALAMAN, cariHalaman, halamanSah, tombolDock } from "./raporMeta";
import { nomorHalaman } from "./raporAturan";
import { RAPOR_CONTOH } from "./raporContoh";
import s from "./rapor.module.css";

const DOCK = tombolDock();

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
    };
    window.addEventListener("keydown", tekan);
    return () => window.removeEventListener("keydown", tekan);
  }, [geser, laciBuka]);

  // Cetak: render kesembilan halaman dulu, baru buka dialog cetak.
  useEffect(() => {
    if (!cetak) return undefined;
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
      <div ref={akarRef} className={`${s.scope} ${s.halaman}`}>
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

          <main className={s.kartuUtama} aria-live="polite">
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
              >
                {halaman ? <RaporHalaman halaman={halaman} contoh={data.contoh} /> : null}
              </motion.div>
            </AnimatePresence>
          </main>

          <Dock aktif={halamanId} onPilih={pindah} />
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

function Dock({ aktif, onPilih }) {
  return (
    <nav className={s.dockWadah} aria-label="Halaman laporan">
      <div className={s.dock}>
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
      </div>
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
      <MotionConfig reducedMotion="always">
        {daftar.map(({ meta, isi }, i) => (
          <section key={meta.id} className={s.cetakHalaman}>
            {i === 0 && (
              <div className={s.cetakSampul}>
                <LogoAssaadah varian="lengkap" />
                <div>
                  <p className={s.laciNama}>Laporan {data.yayasan.nama}</p>
                  <p className={s.laciSub}>
                    Periode {data.periode.label}
                    {data.contoh ? " · Data contoh" : ""}
                  </p>
                </div>
              </div>
            )}
            <div className={s.kartuUtama}>
              <div className={s.judulBaris}>
                <h2 className={s.judul}>{isi.judul}</h2>
                <span className={s.nomor}>
                  {nomorHalaman(i)}
                  {isi.tahunAjaran ? ` · ${isi.tahunAjaran}` : ""}
                </span>
              </div>
              <RaporHalaman halaman={isi} contoh={data.contoh} />
            </div>
          </section>
        ))}
      </MotionConfig>
    </div>,
    document.body,
  );
}
