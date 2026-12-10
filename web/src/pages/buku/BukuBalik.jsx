import { useCallback, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from "react";
import { PageFlip } from "page-flip/dist/js/page-flip.module.js";
import s from "./BukuBalik.module.css";

// Gerak balik meniru patokan Heyzine (diukur 2026-12-10): 800 ms, ease-out kubik, 60 fps stabil.
const WAKTU_BALIK = 800;      // ms, lama satu balikan penuh
const WAKTU_BALIK_HEMAT = 200; // ms, bila pengguna meminta gerak dikurangi
const JEDA_SETELAH_BALIK = 250; // ms diam sesudah balikan sebelum render dilanjutkan; balikan beruntun tidak diselingi render
const JENDELA_MUNDUR = 2;     // halaman di belakang posisi baca yang tetap dirender
const JENDELA_MAJU = 5;       // halaman di depan posisi baca yang dirender lebih dulu
const LEPAS_JAUH = 10;        // halaman lebih jauh dari ini dilepas dari memori
const LEBAR_SATU = 820;       // lebar paling besar satu halaman di layar sempit/tegak (px)

/**
 * Mode baca Buku: halaman PDF dibalik seperti buku sungguhan (pustaka page-flip). Jumlah halaman
 * dipilih otomatis: di layar lebar dua halaman berdampingan (sampul berdiri sendiri) yang muat
 * utuh; di layar sempit atau tegak satu halaman selebar mungkin (paling lebar LEBAR_SATU), yang
 * bisa digulir bila lebih tinggi dari layar. `zoom` memperbesar keduanya. Halaman dirender pdf.js
 * ke canvas hanya di sekitar posisi baca, dan tidak pernah selama halaman sedang dibalik.
 *
 * page-flip memindahkan elemen halaman ke DOM miliknya sendiri, jadi elemen-elemen itu dibuat
 * di luar React dan ditempel ke `panggung`, yang tidak punya anak React.
 *
 * Ref: { keHalaman(n), maju(), mundur() }. `onHalaman(nomorPertama, nomorKedua|null)`.
 */
export default function BukuBalik({ ref, doc, ukuranDasar, awal = 1, onHalaman, suara = false, zoom = 1 }) {
  const hostRef = useRef(null);
  const panggungRef = useRef(null);
  const pfRef = useRef(null);
  const [lembar] = useState(() => buatLembar(doc.numPages)); // elemen halaman, sekali per dokumen
  const terenderRef = useRef(null);    // lebar canvas (px) yang sudah dirender per halaman
  const antreanRef = useRef(Promise.resolve());
  const indeksRef = useRef(Math.max(0, awal - 1));
  const suaraRef = useRef(suara);
  const [tata, setTata] = useState(null); // { dua, lebar, geser } lebar satu halaman (px)
  // Penjaga antrean render: selama halaman dibalik, pdf.js tidak boleh merebut main thread.
  const gerakRef = useRef({ sibuk: false, penunggu: [], tugas: null, jeda: 0 });

  useEffect(() => { suaraRef.current = suara; }, [suara]);

  const jumlah = doc.numPages;
  const rasio = ukuranDasar.w / ukuranDasar.h;

  // ---- Ukuran panggung: muat utuh di ruang yang tersedia ----
  useLayoutEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    let jadwal = 0;
    const ukur = () => {
      jadwal = 0;
      const lebarAda = host.clientWidth;
      const tinggiAda = host.clientHeight;
      if (!lebarAda || !tinggiAda) return;
      const pasTinggi = tinggiAda * rasio;
      const satuPas = Math.min(lebarAda, pasTinggi);
      const duaPas = Math.min(lebarAda / 2, pasTinggi);
      // Dua halaman hanya bila tiap halaman tidak menyusut jauh dibanding satu halaman yang muat.
      const pakaiDua = lebarAda >= 640 && duaPas >= satuPas * 0.8;
      const dasar = pakaiDua
        ? duaPas
        : Math.min(lebarAda, Math.max(pasTinggi, Math.min(lebarAda, LEBAR_SATU)));
      const lebar = Math.floor(dasar * zoom);
      // Lebih besar dari ruang: panggung digulir, dan gerak tegak di layar sentuh dipakai menggulir.
      const geser = (pakaiDua ? lebar * 2 : lebar) > lebarAda + 1 || lebar / rasio > tinggiAda + 1;
      setTata((lama) => (lama && lama.dua === pakaiDua && lama.geser === geser && Math.abs(lama.lebar - lebar) < 2
        ? lama : { dua: pakaiDua, lebar, geser }));
    };
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(jadwal);
      jadwal = requestAnimationFrame(ukur);
    });
    ro.observe(host);
    ukur();
    return () => { ro.disconnect(); cancelAnimationFrame(jadwal); };
  }, [rasio, zoom]);

  // ---- Render halaman di sekitar posisi baca ----
  const renderSekitar = useCallback((indeks, lebar) => {
    const rasioLayar = Math.min(window.devicePixelRatio || 1, 2);
    // Dibatasi supaya halaman yang diperbesar tidak menghabiskan memori ponsel.
    const target = Math.min(2600, Math.round(lebar * rasioLayar));
    if (!terenderRef.current) terenderRef.current = Array(jumlah).fill(0);
    const urutan = [];
    for (let d = 0; d <= JENDELA_MAJU; d += 1) urutan.push(indeks + d);
    for (let d = 1; d <= JENDELA_MUNDUR; d += 1) urutan.push(indeks - d);

    urutan.filter((i) => i >= 0 && i < jumlah).forEach((i) => {
      if (terenderRef.current[i] >= target * 0.9) return;
      terenderRef.current[i] = target; // tandai supaya tidak diantrekan dua kali
      antreanRef.current = antreanRef.current.then(async () => {
        const el = lembar[i];
        if (!el) return;
        const gerak = gerakRef.current;
        try {
          const page = await doc.getPage(i + 1);
          const dasar = page.getViewport({ scale: 1 });
          const viewport = page.getViewport({ scale: target / dasar.width });
          const sementara = document.createElement("canvas");
          sementara.width = Math.floor(viewport.width);
          sementara.height = Math.floor(viewport.height);
          // Render yang dibatalkan karena halaman mulai dibalik diulang sesudah animasi selesai.
          for (let selesai = false; !selesai;) {
            await tungguDiam(gerak);
            const tugas = page.render({ canvas: sementara, viewport });
            gerak.tugas = tugas;
            try {
              await tugas.promise;
              selesai = true;
            } catch (galat) {
              if (galat?.name !== "RenderingCancelledException") throw galat;
            } finally {
              if (gerak.tugas === tugas) gerak.tugas = null;
            }
          }
          // Menyalin ke canvas yang tampil ikut memakan waktu GPU; jangan saat halaman bergerak.
          await tungguDiam(gerak);
          const canvas = el.querySelector("canvas");
          canvas.width = sementara.width;
          canvas.height = sementara.height;
          canvas.getContext("2d").drawImage(sementara, 0, 0);
          sementara.width = 0;
          el.classList.add(s.siap);
        } catch {
          terenderRef.current[i] = 0;
        }
      });
    });

    // Lepas memori halaman yang jauh.
    lembar.forEach((el, i) => {
      if (Math.abs(i - indeks) <= LEPAS_JAUH || !terenderRef.current[i]) return;
      const canvas = el.querySelector("canvas");
      canvas.width = 0;
      canvas.height = 0;
      terenderRef.current[i] = 0;
      el.classList.remove(s.siap);
    });
  }, [doc, jumlah, lembar]);

  // ---- Bangun page-flip; dibangun ulang bila mode atau ukuran berubah ----
  useEffect(() => {
    const panggung = panggungRef.current;
    const gerak = gerakRef.current;
    if (!tata || !panggung) return undefined;
    const { dua: pakaiDua, lebar, geser } = tata;
    const tinggi = Math.round(lebar / rasio);
    const kurangGerak = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    const akar = document.createElement("div");
    panggung.style.width = `${pakaiDua ? lebar * 2 : lebar}px`;
    panggung.style.height = `${tinggi}px`;
    panggung.dataset.dua = pakaiDua ? "ya" : "tidak";
    panggung.append(akar);

    const pf = new PageFlip(akar, {
      width: lebar,
      height: tinggi,
      size: "stretch",
      // page-flip memilih satu halaman bila lebar < 2 x minWidth; nilai ini memaksa pilihan kita.
      minWidth: pakaiDua ? Math.floor(lebar * 0.5) : Math.floor(lebar * 0.75),
      maxWidth: lebar,
      minHeight: 1,
      maxHeight: tinggi,
      startPage: indeksRef.current,
      showCover: true,
      usePortrait: !pakaiDua,
      drawShadow: true,
      maxShadowOpacity: 0.45,
      flippingTime: kurangGerak ? WAKTU_BALIK_HEMAT : WAKTU_BALIK,
      mobileScrollSupport: geser,
      showPageCorners: true,
      autoSize: true,
    });
    pf.loadFromHTML(lembar);
    pasangGerakHalus(pf, kurangGerak ? WAKTU_BALIK_HEMAT : WAKTU_BALIK);
    pfRef.current = pf;

    let pertamaKali = true;
    const lapor = (indeks) => {
      // Halaman baru dibaca dari atas.
      if (!pertamaKali && geser) hostRef.current?.scrollTo({ top: 0 });
      pertamaKali = false;
      indeksRef.current = indeks;
      let pertama = indeks;
      let kedua = null;
      if (pakaiDua && indeks > 0) {
        pertama = indeks % 2 === 1 ? indeks : indeks - 1;
        kedua = pertama + 1 < jumlah ? pertama + 1 : null;
      }
      // Bentuk bayangan buku mengikuti halaman yang terbuka (sampul atau halaman akhir sendirian).
      panggung.dataset.tampil = !pakaiDua ? "satu"
        : indeks === 0 ? "kanan"
          : kedua === null && pertama % 2 === 1 ? "kiri" : "dua";
      onHalaman?.(pertama + 1, kedua === null ? null : kedua + 1);
      renderSekitar(pertama, lebar);
    };
    pf.on("flip", (e) => lapor(e.data));
    pf.on("changeState", (e) => {
      if (e.data === "flipping" && suaraRef.current) bunyiBalik();
      aturSibuk(gerak, e.data === "flipping" || e.data === "user_fold");
    });
    lapor(indeksRef.current);

    return () => {
      aturSibuk(gerak, false);
      pfRef.current = null;
      // destroy() ikut membuang akar; elemen halaman dilepas dulu supaya bisa dipakai ulang.
      lembar.forEach((el) => el.remove());
      try { pf.destroy(); } catch { akar.remove(); }
    };
  }, [tata, rasio, jumlah, lembar, onHalaman, renderSekitar]);

  useImperativeHandle(ref, () => ({
    keHalaman(n) {
      const pf = pfRef.current;
      if (!pf) return;
      const tujuan = Math.min(jumlah, Math.max(1, Math.round(n) || 1)) - 1;
      // Lompatan dekat dibalik dengan animasi; lompatan jauh langsung (keduanya memicu event flip).
      if (Math.abs(tujuan - indeksRef.current) <= 2) pf.flip(tujuan);
      else pf.turnToPage(tujuan);
    },
    maju() { pfRef.current?.flipNext(); },
    mundur() { pfRef.current?.flipPrev(); },
  }), [jumlah]);

  return (
    <div ref={hostRef} className={s.host}>
      <div ref={panggungRef} className={s.panggung} />
    </div>
  );
}

/* ---------------- Gerak halus ---------------- */

const easeOutKubik = (t) => 1 - (1 - t) ** 3;

/**
 * page-flip bawaan menggerakkan sudut halaman dengan kecepatan tetap (linear) dan menggambar ulang
 * semua halaman di setiap frame walau buku diam. Dua hal itu ditimpa di instance, tanpa mengubah
 * pustakanya:
 * 1. startAnimation: frame bawaan adalah titik-titik lintasan lurus yang berjarak sama. Titik itu
 *    dipilih ulang menurut ease-out kubik (cepat di awal, mengendap panjang), dicuplik 120 kali per
 *    detik, dengan lama sebanding panjang lintasan. Lintasan penuh kira-kira 1,9 x lebar halaman.
 * 2. drawFrame: dilewati selama buku diam dan tidak ada yang berubah, supaya main thread lapang.
 * Nama properti dalam (animation, drawFrame, startAnimation) tetap utuh di build page-flip 2.0.7;
 * periksa lagi bila versinya dinaikkan.
 */
function pasangGerakHalus(pf, waktuPenuh) {
  const render = pf.getRender?.();
  if (!render || typeof render.startAnimation !== "function" || typeof render.drawFrame !== "function") return;

  const mulaiAsli = render.startAnimation.bind(render);
  render.startAnimation = (frames, durasi, selesai) => {
    if (!Array.isArray(frames) || frames.length < 2) { mulaiAsli(frames, durasi, selesai); return; }
    const lebarHalaman = render.getRect?.().pageWidth || 1;
    const porsi = Math.min(1, frames.length / (1.9 * lebarHalaman));
    const lama = Math.max(Math.min(waktuPenuh, 260), waktuPenuh * porsi);
    const n = Math.max(2, Math.ceil(lama / (1000 / 120)));
    const akhir = frames.length - 1;
    const halus = Array.from({ length: n + 1 }, (_, k) => frames[Math.round(easeOutKubik(k / n) * akhir)]);
    mulaiAsli(halus, lama, selesai);
  };

  const gambarAsli = render.drawFrame.bind(render);
  let jejak = "";
  let ekor = 0;
  render.drawFrame = () => {
    const bergerak = render.animation != null || pf.getState?.() !== "read";
    const r = render.getRect?.() || {};
    const kini = `${pf.getCurrentPageIndex?.()}|${render.getOrientation?.()}|${r.width}x${r.height}|${r.left}`;
    if (bergerak || kini !== jejak) ekor = 3; // beberapa frame susulan untuk membersihkan bayangan
    else if (ekor === 0) return;
    else ekor -= 1;
    jejak = kini;
    gambarAsli();
  };
}

/** Tandai buku sedang dibalik; render pdf.js yang sedang jalan dibatalkan lalu diulang nanti. */
function aturSibuk(gerak, sibuk) {
  clearTimeout(gerak.jeda);
  if (sibuk) {
    gerak.sibuk = true;
    gerak.tugas?.cancel();
    return;
  }
  gerak.jeda = setTimeout(() => {
    gerak.sibuk = false;
    const penunggu = gerak.penunggu.splice(0);
    penunggu.forEach((lanjut) => lanjut());
  }, JEDA_SETELAH_BALIK);
}

function tungguDiam(gerak) {
  if (!gerak.sibuk) return Promise.resolve();
  return new Promise((lanjut) => gerak.penunggu.push(lanjut));
}

/** Elemen halaman untuk page-flip: canvas pdf.js plus nomor halaman selama belum dirender. */
function buatLembar(jumlah) {
  return Array.from({ length: jumlah }, (_, i) => {
    const el = document.createElement("div");
    el.className = s.lembar;
    if (i === 0 || i === jumlah - 1) el.dataset.density = "hard";
    // Sisi halaman pada tampilan dua halaman: indeks ganjil di kiri (sampul berdiri sendiri).
    el.dataset.sisi = i % 2 === 1 ? "kiri" : "kanan";
    el.setAttribute("aria-label", `Halaman ${i + 1}`);
    el.setAttribute("role", "img");
    const nomor = document.createElement("span");
    nomor.className = s.nomor;
    nomor.textContent = String(i + 1);
    const canvas = document.createElement("canvas");
    canvas.className = s.canvas;
    el.append(nomor, canvas);
    return el;
  });
}

/* ---------------- Suara kertas, disintesis tanpa berkas audio ---------------- */

let ctxAudio = null;
function bunyiBalik() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctxAudio = ctxAudio || new AC();
    const ctx = ctxAudio;
    if (ctx.state === "suspended") ctx.resume();
    const lama = 0.42;
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * lama), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) {
      const x = i / data.length;
      // Desis kertas: derau dengan selubung naik cepat lalu meluruh, sedikit bergelombang.
      const selubung = Math.min(1, x * 12) * Math.pow(1 - x, 2.2) * (0.75 + 0.25 * Math.sin(x * 38));
      data[i] = (Math.random() * 2 - 1) * selubung;
    }
    const sumber = ctx.createBufferSource();
    sumber.buffer = buf;
    const saring = ctx.createBiquadFilter();
    saring.type = "bandpass";
    saring.Q.value = 0.8;
    saring.frequency.setValueAtTime(1400, ctx.currentTime);
    saring.frequency.exponentialRampToValueAtTime(3800, ctx.currentTime + lama);
    const kuat = ctx.createGain();
    kuat.gain.value = 0.16;
    sumber.connect(saring).connect(kuat).connect(ctx.destination);
    sumber.start();
  } catch { /* suara hanya hiasan */ }
}
