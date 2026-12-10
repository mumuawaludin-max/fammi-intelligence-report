import { useCallback, useEffect, useLayoutEffect, useImperativeHandle, useRef, useState } from "react";
import {
  ArrowLeft, ArrowsIn, ArrowsOut, BookOpen, CaretDown, CaretLeft, CaretRight, CaretUp, MagnifyingGlassMinus,
  MagnifyingGlassPlus, Rows, SpeakerHigh, SpeakerSlash,
} from "@phosphor-icons/react";
// Build legacy supaya tetap jalan di browser ponsel yang agak lama; build modern pdf.js v6
// memakai API JavaScript terbaru.
import * as pdfjs from "pdfjs-dist/legacy/build/pdf.mjs";
import s from "./PembacaPdf.module.css";
import { PEMBACA } from "./bukuKonten";
import BukuBalik from "./BukuBalik";
import TombolSimpan from "./TombolSimpan";
import { URL_RENDERER, URL_WORKER } from "./pdfPekerja";

pdfjs.GlobalWorkerOptions.workerSrc = URL_WORKER;
pdfjs.GlobalWorkerOptions.rendererSrc = URL_RENDERER;

const ZOOM_MIN = 0.5;
const ZOOM_MAKS = 3;
const LANGKAH_ZOOM = 0.25;
const LEBAR_MAKS = 920; // lebar halaman paling lebar saat "pas lebar", supaya tidak raksasa di monitor lebar
const JARAK = 16;       // jarak antarhalaman (px), sama dengan gap di CSS
const KUNCI_MODE = "fammi.buku.mode";
const KUNCI_SUARA = "fammi.buku.suara";

function bacaPilihan(kunci, bawaan) {
  try { return localStorage.getItem(kunci) || bawaan; } catch { return bawaan; }
}
/** Mode tersimpan; nilai dari versi sebelumnya ("gulir", "satu", "dua") dipetakan ke dua mode kini. */
function modeAwal() {
  const m = bacaPilihan(KUNCI_MODE, "buku");
  return m === "memanjang" || m === "gulir" ? "memanjang" : "buku";
}
const MODE = [["buku", BookOpen], ["memanjang", Rows]];

function simpanPilihan(kunci, nilai) {
  try { localStorage.setItem(kunci, nilai); } catch { /* mode privat: pilihan tidak diingat */ }
}

/**
 * Penampil PDF layar penuh dengan dua cara membaca: "buku" (flipbook; dua halaman di layar lebar,
 * satu halaman di layar sempit) dan "memanjang" (halaman berderet ke bawah). Keduanya bisa
 * diperbesar. Pilihan terakhir diingat di perangkat. Penampil PDF bawaan browser tidak dipakai karena Chrome Android dan
 * sebagian browser ponsel tidak menampilkan PDF di dalam halaman, hanya mengunduhnya.
 *
 * Tidak ada tombol unduh berkas: buku disimpan untuk dibaca offline di dalam aplikasi
 * (TombolSimpan), dan pembaca memakai salinan itu bila ada (lihat sumberPdf di bukuData.js).
 */
export default function PembacaPdf({ buku, seri, ambilSumber, onTutup }) {
  const akarRef = useRef(null);
  const tutupRef = useRef(null);
  const tampilanRef = useRef(null); // ref imperatif mode aktif: { keHalaman, maju?, mundur? }

  const [doc, setDoc] = useState(null);
  const [ukuran, setUkuran] = useState([]); // [{ w, h }] tiap halaman pada skala 1
  const [progres, setProgres] = useState(0);
  const [galat, setGalat] = useState(null); // null, "belumAda", "gagal", atau "offline"
  const [percobaan, setPercobaan] = useState(0);
  const [mode, setMode] = useState(modeAwal);
  const modeBuku = mode === "buku";
  const [suara, setSuara] = useState(() => bacaPilihan(KUNCI_SUARA, "nyala") === "nyala");
  const [zoom, setZoom] = useState(1);
  const [kini, setKini] = useState(1);
  const [kedua, setKedua] = useState(null); // halaman kanan pada tampilan dua halaman
  const [isianHalaman, setIsianHalaman] = useState(null); // null = tidak sedang diketik
  const [layarPenuh, setLayarPenuh] = useState(false);

  // ---- Muat dokumen ----
  useEffect(() => {
    let batal = false;
    let tugas = null;
    (async () => {
      try {
        const sumber = await ambilSumber(buku);
        if (!sumber) { if (!batal) setGalat("belumAda"); return; }
        tugas = pdfjs.getDocument({ ...sumber, isEvalSupported: false });
        tugas.onProgress = ({ loaded, total }) => {
          if (!batal && total) setProgres(Math.min(99, Math.round((loaded / total) * 100)));
        };
        const dokumen = await tugas.promise;
        if (batal) return;
        // Ukuran halaman pertama dipakai sebagai perkiraan semua halaman; tiap halaman
        // mengoreksi ukurannya sendiri begitu dimuat (mode gulir).
        const p1 = await dokumen.getPage(1);
        const v = p1.getViewport({ scale: 1 });
        if (batal) return;
        setUkuran(Array.from({ length: dokumen.numPages }, () => ({ w: v.width, h: v.height })));
        setDoc(dokumen);
      } catch {
        if (!batal) setGalat(navigator.onLine === false ? "offline" : "gagal");
      }
    })();
    return () => {
      batal = true;
      // Menghancurkan tugas muat ikut melepas dokumen dan worker-nya.
      tugas?.destroy();
    };
  }, [buku, ambilSumber, percobaan]);

  function cobaLagi() {
    setGalat(null);
    setProgres(0);
    setPercobaan((n) => n + 1);
  }

  // ---- Kunci gulir halaman di belakang, fokus ----
  useEffect(() => {
    const sebelum = document.activeElement;
    const overflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    tutupRef.current?.focus();
    return () => {
      document.documentElement.style.overflow = overflow;
      if (sebelum && typeof sebelum.focus === "function") sebelum.focus();
    };
  }, []);

  const ubahZoom = useCallback((arah) => {
    setZoom((z) => {
      const baru = arah === 0 ? 1 : z + arah * LANGKAH_ZOOM;
      return Math.round(Math.min(ZOOM_MAKS, Math.max(ZOOM_MIN, baru)) * 100) / 100;
    });
  }, []);

  const jumlah = doc?.numPages || 0;
  const keHalaman = useCallback((n) => {
    tampilanRef.current?.keHalaman(n);
    setIsianHalaman(null);
  }, []);
  const maju = useCallback(() => {
    if (modeBuku) tampilanRef.current?.maju();
    else tampilanRef.current?.keHalaman(kini + 1);
  }, [modeBuku, kini]);
  const mundur = useCallback(() => {
    if (modeBuku) tampilanRef.current?.mundur();
    else tampilanRef.current?.keHalaman(kini - 1);
  }, [modeBuku, kini]);

  // ---- Papan ketik ----
  useEffect(() => {
    function onKey(e) {
      if (e.key === "Escape" && !document.fullscreenElement) { e.preventDefault(); onTutup(); return; }
      if (e.target?.tagName === "INPUT") return;
      if (modeBuku) {
        if (["ArrowRight", "PageDown"].includes(e.key)) { e.preventDefault(); maju(); }
        if (["ArrowLeft", "PageUp"].includes(e.key)) { e.preventDefault(); mundur(); }
        if (e.key === "Home") { e.preventDefault(); keHalaman(1); }
        if (e.key === "End") { e.preventDefault(); keHalaman(jumlah); }
      }
      if (e.key === "+" || e.key === "=") { e.preventDefault(); ubahZoom(1); }
      if (e.key === "-") { e.preventDefault(); ubahZoom(-1); }
      if (e.key === "0") { e.preventDefault(); ubahZoom(0); }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onTutup, ubahZoom, modeBuku, maju, mundur, keHalaman, jumlah]);

  // Jebak Tab di dalam dialog.
  function jebakTab(e) {
    if (e.key !== "Tab") return;
    const fokus = akarRef.current?.querySelectorAll('button:not([disabled]), a[href], input:not([disabled])');
    if (!fokus?.length) return;
    const awal = fokus[0];
    const akhir = fokus[fokus.length - 1];
    if (e.shiftKey && document.activeElement === awal) { e.preventDefault(); akhir.focus(); }
    else if (!e.shiftKey && document.activeElement === akhir) { e.preventDefault(); awal.focus(); }
  }

  function gantiMode(baru) {
    if (baru === mode) return;
    simpanPilihan(KUNCI_MODE, baru);
    setKedua(null);
    setZoom(1);
    setMode(baru);
  }
  function alihSuara() {
    setSuara((v) => { simpanPilihan(KUNCI_SUARA, v ? "mati" : "nyala"); return !v; });
  }

  const laporHalaman = useCallback((pertama, keduaBaru = null) => {
    setKini(pertama);
    setKedua(keduaBaru);
  }, []);

  const koreksiUkuran = useCallback((i, w, h) => {
    setUkuran((lama) => {
      if (!lama[i] || (Math.abs(lama[i].w - w) < 0.5 && Math.abs(lama[i].h - h) < 0.5)) return lama;
      const baru = lama.slice();
      baru[i] = { w, h };
      return baru;
    });
  }, []);

  // ---- Layar penuh ----
  const bisaLayarPenuh = typeof document !== "undefined" && document.fullscreenEnabled;
  useEffect(() => {
    const onUbah = () => setLayarPenuh(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onUbah);
    return () => document.removeEventListener("fullscreenchange", onUbah);
  }, []);
  function alihLayarPenuh() {
    if (document.fullscreenElement) document.exitFullscreen?.();
    else akarRef.current?.requestFullscreen?.().catch(() => {});
  }

  const diAkhir = Boolean(doc) && (kedua || kini) >= jumlah;
  const teksPosisi = kedua ? `${kini}–${kedua}` : String(kini);

  const kotakHalaman = (
    <form className={s.nomor} onSubmit={(e) => { e.preventDefault(); keHalaman(Number(isianHalaman ?? kini)); }}>
      <input
        value={isianHalaman ?? teksPosisi}
        onFocus={() => setIsianHalaman(String(kini))}
        onChange={(e) => setIsianHalaman(e.target.value.replace(/\D/g, "").slice(0, 4))}
        onBlur={() => setIsianHalaman(null)}
        inputMode="numeric"
        aria-label={`Halaman, dari ${jumlah}`}
        disabled={!doc}
        className={kedua && isianHalaman === null ? s.nomorLebar : ""}
      />
      <span aria-hidden="true">/ {jumlah || "–"}</span>
    </form>
  );

  return (
    <div
      ref={akarRef}
      className={s.akar}
      role="dialog"
      aria-modal="true"
      aria-label={`Membaca ${buku.judul}`}
      onKeyDown={jebakTab}
    >
      <header className={s.bilah}>
        <button ref={tutupRef} type="button" className={s.ikon} onClick={onTutup} aria-label="Tutup pembaca">
          <ArrowLeft size={20} />
        </button>
        <div className={s.judul}>
          <span className={s.judulBuku}>{buku.judul}</span>
          {seri?.nama && <span className={s.judulSeri}>{seri.nama}{buku.bagian ? ` · Bagian ${buku.bagian}` : ""}</span>}
        </div>

        <div className={s.kendali}>
          <div className={s.mode} role="radiogroup" aria-label={PEMBACA.mode.label}>
            {MODE.map(([id, Ikon]) => (
              <button
                key={id}
                type="button"
                role="radio"
                aria-checked={mode === id}
                title={PEMBACA.mode.keterangan[id]}
                className={`${s.modeTombol} ${mode === id ? s.modeAktif : ""}`}
                onClick={() => gantiMode(id)}
              >
                <Ikon size={18} weight={mode === id ? "fill" : "regular"} aria-hidden="true" />
                <span>{PEMBACA.mode[id]}</span>
              </button>
            ))}
          </div>

          {mode === "memanjang" && (
              <div className={s.kelompok} aria-label="Halaman">
                <button type="button" className={s.ikon} onClick={mundur} disabled={!doc || kini <= 1} aria-label={PEMBACA.sebelumnya}>
                  <CaretUp size={18} />
                </button>
                {kotakHalaman}
                <button type="button" className={s.ikon} onClick={maju} disabled={!doc || kini >= jumlah} aria-label={PEMBACA.berikutnya}>
                  <CaretDown size={18} />
                </button>
              </div>
          )}
              <div className={`${s.kelompok} ${s.kelompokZoom}`} aria-label="Perbesaran">
                <button type="button" className={s.ikon} onClick={() => ubahZoom(-1)} disabled={zoom <= ZOOM_MIN} aria-label="Perkecil">
                  <MagnifyingGlassMinus size={18} />
                </button>
                <button type="button" className={s.persen} onClick={() => ubahZoom(0)} aria-label="Kembalikan ukuran semula">
                  {Math.round(zoom * 100)}%
                </button>
                <button type="button" className={s.ikon} onClick={() => ubahZoom(1)} disabled={zoom >= ZOOM_MAKS} aria-label="Perbesar">
                  <MagnifyingGlassPlus size={18} />
                </button>
              </div>

          {modeBuku && (
            <button type="button" className={s.ikon} onClick={alihSuara} aria-label={suara ? PEMBACA.suaraNyala : PEMBACA.suaraMati} aria-pressed={suara}>
              {suara ? <SpeakerHigh size={20} /> : <SpeakerSlash size={20} />}
            </button>
          )}
          {bisaLayarPenuh && (
            <button type="button" className={`${s.ikon} ${s.sembunyiPonsel}`} onClick={alihLayarPenuh} aria-label={layarPenuh ? "Keluar layar penuh" : "Layar penuh"}>
              {layarPenuh ? <ArrowsIn size={20} /> : <ArrowsOut size={20} />}
            </button>
          )}
          <TombolSimpan buku={buku} varian="ikon" kelas={s.ikon} />
        </div>
      </header>

      <div className={s.isi}>
        {galat ? (
          <div className={s.pesan} role="alert">
            <p className={s.pesanJudul}>{PEMBACA[galat].judul}</p>
            <p>{PEMBACA[galat].isi}</p>
            <div className={s.pesanAksi}>
              {(galat === "gagal" || galat === "offline") && <button type="button" className={s.tombolUtama} onClick={cobaLagi}>{PEMBACA.gagal.aksi}</button>}
              {galat !== "gagal" && <button type="button" className={galat === "belumAda" ? s.tombolUtama : s.tombolTerang} onClick={onTutup}>{PEMBACA.tutupBuku}</button>}
            </div>
          </div>
        ) : !doc ? (
          <div className={s.pesan} role="status">
            <div className={s.batang}><span style={{ width: `${Math.max(6, progres)}%` }} /></div>
            <p>{PEMBACA.memuat(progres)}</p>
          </div>
        ) : modeBuku ? (
          <>
            <div className={s.ruangBuku}>
              <BukuBalik
                ref={tampilanRef}
                doc={doc}
                ukuranDasar={ukuran[0]}
                awal={kini}
                onHalaman={laporHalaman}
                suara={suara}
                zoom={zoom}
              />
            </div>
            <button type="button" className={`${s.panah} ${s.panahKiri}`} onClick={mundur} disabled={kini <= 1} aria-label={PEMBACA.sebelumnya}>
              <CaretLeft size={26} weight="bold" />
            </button>
            <button type="button" className={`${s.panah} ${s.panahKanan}`} onClick={maju} disabled={diAkhir} aria-label={PEMBACA.berikutnya}>
              <CaretRight size={26} weight="bold" />
            </button>
          </>
        ) : (
          <ModeGulir
            ref={tampilanRef}
            doc={doc}
            ukuran={ukuran}
            zoom={zoom}
            awal={kini}
            onKini={laporHalaman}
            onUkuran={koreksiUkuran}
            onTutup={onTutup}
          />
        )}
      </div>

      {doc && !galat && modeBuku && (
        <div className={s.kaki}>
          <div className={s.navBawah}>
            <button type="button" className={s.ikon} onClick={mundur} disabled={kini <= 1} aria-label={PEMBACA.sebelumnya}>
              <CaretLeft size={20} />
            </button>
            {kotakHalaman}
            <button type="button" className={s.ikon} onClick={maju} disabled={diAkhir} aria-label={PEMBACA.berikutnya}>
              <CaretRight size={20} />
            </button>
            {diAkhir && <button type="button" className={s.tutupKecil} onClick={onTutup}>{PEMBACA.tutupBuku}</button>}
          </div>
          {kini === 1 && !diAkhir && <p className={s.petunjuk}>{PEMBACA.petunjukBalik}</p>}
        </div>
      )}
      {doc && !galat && mode === "memanjang" && (
        <div className={s.penunjuk} aria-hidden="true">{kini} / {jumlah}</div>
      )}
    </div>
  );
}

/* ================= Mode gulir ================= */

/** Halaman berderet ke bawah; tiap halaman dirender saat dekat layar dan dilepas saat jauh. */
function ModeGulir({ ref, doc, ukuran, zoom, awal, onKini, onUkuran, onTutup }) {
  const gulirRef = useRef(null);
  const halamanRef = useRef([]);
  const [lebarWadah, setLebarWadah] = useState(0);

  // ---- Lebar wadah untuk "pas lebar" ----
  useLayoutEffect(() => {
    const el = gulirRef.current;
    if (!el) return undefined;
    const ukur = () => setLebarWadah(el.clientWidth);
    ukur();
    const ro = new ResizeObserver(ukur);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const lebarDasar = ukuran[0]?.w || 595;
  const bantalan = lebarWadah < 600 ? 16 : 48;
  const skalaPas = lebarWadah ? Math.min(lebarWadah - bantalan, LEBAR_MAKS) / lebarDasar : 1;
  const skala = Math.max(0.1, skalaPas * zoom);

  // ---- Halaman yang sedang dibaca: halaman yang menutupi garis 35% tinggi layar ----
  const kiniRef = useRef(awal);
  useEffect(() => {
    const el = gulirRef.current;
    if (!el) return undefined;
    let jadwal = 0;
    const hitung = () => {
      jadwal = 0;
      const garis = el.scrollTop + el.clientHeight * 0.35;
      let n = 1;
      for (let i = 0; i < halamanRef.current.length; i += 1) {
        const h = halamanRef.current[i];
        if (h && h.offsetTop <= garis) n = i + 1;
        else break;
      }
      kiniRef.current = n;
      onKini(n);
    };
    const onScroll = () => { if (!jadwal) jadwal = requestAnimationFrame(hitung); };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => { el.removeEventListener("scroll", onScroll); cancelAnimationFrame(jadwal); };
  }, [onKini]);

  // Saat lebar atau zoom berubah (termasuk pertama kali dibuka dari mode buku), pertahankan
  // halaman yang sedang dibaca di posisinya.
  useLayoutEffect(() => {
    const el = halamanRef.current[kiniRef.current - 1];
    if (el && gulirRef.current && kiniRef.current > 1) gulirRef.current.scrollTop = el.offsetTop - JARAK;
  }, [skala]);

  useImperativeHandle(ref, () => ({
    keHalaman(n) {
      const tujuan = Math.min(doc.numPages, Math.max(1, Math.round(n) || 1));
      const el = halamanRef.current[tujuan - 1];
      if (el && gulirRef.current) {
        const kurang = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
        gulirRef.current.scrollTo({ top: el.offsetTop - JARAK, behavior: kurang ? "auto" : "smooth" });
      }
    },
  }), [doc]);

  return (
    <div ref={gulirRef} className={s.gulir} tabIndex={-1}>
      <div className={s.halamanDaftar}>
        {ukuran.map((u, i) => (
          <Halaman
            key={i}
            doc={doc}
            nomor={i + 1}
            skala={skala}
            lebar={u.w * skala}
            tinggi={u.h * skala}
            akarGulir={gulirRef}
            daftarRef={(el) => { halamanRef.current[i] = el; }}
            onUkuran={onUkuran}
          />
        ))}
        <div className={s.akhir}>
          <p>{PEMBACA.akhir}</p>
          <button type="button" className={s.tombolUtama} onClick={onTutup}>{PEMBACA.tutupBuku}</button>
        </div>
      </div>
    </div>
  );
}

/** Satu halaman: canvas dirender saat dekat layar, dilepas saat jauh. */
function Halaman({ doc, nomor, skala, lebar, tinggi, akarGulir, daftarRef, onUkuran }) {
  // onUkuran stabil (useCallback di induk), dipanggil dengan indeks halaman.
  const wadahRef = useRef(null);
  const canvasRef = useRef(null);
  const [dekat, setDekat] = useState(false);
  // Skala terakhir yang selesai dirender; halaman dianggap siap kalau sama dengan skala kini.
  const [skalaTerender, setSkalaTerender] = useState(null);
  const siap = dekat && skalaTerender === skala;

  useEffect(() => {
    const el = wadahRef.current;
    if (!el) return undefined;
    const io = new IntersectionObserver(
      ([e]) => setDekat(e.isIntersecting),
      { root: akarGulir.current, rootMargin: "1200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [akarGulir]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    if (!dekat) {
      // Lepas memori canvas halaman yang jauh dari layar.
      canvas.width = 0;
      canvas.height = 0;
      return undefined;
    }
    let batal = false;
    let tugas = null;
    (async () => {
      try {
        const page = await doc.getPage(nomor);
        if (batal) return;
        const dasar = page.getViewport({ scale: 1 });
        onUkuran(nomor - 1, dasar.width, dasar.height);
        const rasio = Math.min(window.devicePixelRatio || 1, 2);
        const viewport = page.getViewport({ scale: skala * rasio });
        // Render ke canvas sementara lalu salin, supaya halaman tidak berkedip kosong saat zoom.
        const sementara = document.createElement("canvas");
        sementara.width = Math.floor(viewport.width);
        sementara.height = Math.floor(viewport.height);
        tugas = page.render({ canvas: sementara, viewport });
        await tugas.promise;
        if (batal) return;
        canvas.width = sementara.width;
        canvas.height = sementara.height;
        canvas.getContext("2d").drawImage(sementara, 0, 0);
        sementara.width = 0;
        setSkalaTerender(skala);
      } catch (e) {
        if (e?.name !== "RenderingCancelledException") console.warn("Halaman PDF gagal dirender", nomor, e);
      }
    })();
    return () => { batal = true; tugas?.cancel(); };
  }, [doc, nomor, skala, dekat, onUkuran]);

  return (
    <div
      ref={(el) => { wadahRef.current = el; daftarRef(el); }}
      className={`${s.halaman} ${siap ? s.halamanSiap : ""}`}
      style={{ width: `${lebar}px`, height: `${tinggi}px` }}
      aria-label={`Halaman ${nomor}`}
      role="img"
    >
      <canvas ref={canvasRef} className={s.canvas} />
      {!siap && <span className={s.nomorKosong}>{nomor}</span>}
    </div>
  );
}
