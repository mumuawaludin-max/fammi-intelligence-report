import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useInView, useReducedMotion } from "motion/react";
import { CheckCircle, Circle, Footprints, Lightbulb, Question } from "@phosphor-icons/react";
import { ASPEK, CARA, CONTOH_LAPORAN, LAYAR, PENANDA_CONTOH } from "./pranikahKonten";
import s from "./alur.module.css";

/**
 * Bagian "Cara kerja": tiga langkah di kiri, ponsel berisi cuplikan layar yang berjalan sendiri di
 * kanan. Langkah 2 menampilkan tiga cuplikan laporan bergantian, bentuknya disalin dari laporan
 * pegawai modul wa (ringkasan skor, penjelasan aspek, pernyataan kuat dan perlu penguatan).
 * Putaran hanya berjalan saat bagian ini terlihat, berhenti saat disentuh atau difokus, dan mati
 * untuk pengguna yang memilih kurangi gerak (langkah tetap bisa diketuk).
 */

const FRAME = [
  { langkah: 0, layar: "isi", durasi: 5600 },
  { langkah: 1, layar: "ringkasan", durasi: 4000 },
  { langkah: 1, layar: "arti", durasi: 4400 },
  { langkah: 1, layar: "kuatPerlu", durasi: 4000 },
  { langkah: 2, layar: "langkah", durasi: 5600 },
];

const framePertama = (langkah) => FRAME.findIndex((f) => f.langkah === langkah);

export default function AlurCara() {
  const akar = useRef(null);
  const terlihat = useInView(akar, { amount: 0.35 });
  const kurangGerak = useReducedMotion();
  const [idx, setIdx] = useState(0);
  const [jeda, setJeda] = useState(false);
  const jalan = terlihat && !jeda && !kurangGerak;
  const frame = FRAME[idx];

  useEffect(() => {
    if (!jalan) return undefined;
    const t = setTimeout(() => setIdx((i) => (i + 1) % FRAME.length), frame.durasi);
    return () => clearTimeout(t);
  }, [jalan, idx, frame.durasi]);

  return (
    <div
      ref={akar}
      className={s.alur}
      onMouseEnter={() => setJeda(true)}
      onMouseLeave={() => setJeda(false)}
      onFocusCapture={() => setJeda(true)}
      onBlurCapture={() => setJeda(false)}
    >
      <ol className={s.langkahDaftar}>
        {CARA.langkah.map((l, i) => {
          const aktif = frame.langkah === i;
          const frameLangkah = FRAME.map((f, j) => ({ ...f, j })).filter((f) => f.langkah === i);
          return (
            <li key={l.judul}>
              <button
                type="button"
                className={`${s.langkah} ${aktif ? s.langkahAktif : ""}`}
                onClick={() => setIdx(framePertama(i))}
                aria-current={aktif ? "step" : undefined}
              >
                <span className={s.nomor} aria-hidden="true">{i + 1}</span>
                <span className={s.langkahTeks}>
                  <span className={s.langkahJudul}>{l.judul}</span>
                  <span className={s.langkahIsi}>{l.isi}</span>
                  <span className={s.kemajuan} aria-hidden="true">
                    {frameLangkah.map((f) => (
                      <span key={f.j} className={s.ruas}>
                        <span
                          key={`${f.j}-${idx}`}
                          className={`${s.ruasIsi} ${f.j < idx ? s.ruasPenuh : ""} ${f.j === idx ? s.ruasJalan : ""}`}
                          style={{ animationDuration: `${f.durasi}ms`, animationPlayState: jalan ? "running" : "paused" }}
                        />
                      </span>
                    ))}
                  </span>
                </span>
              </button>
            </li>
          );
        })}
      </ol>

      <div className={s.ponselWadah}>
        <div className={s.ponsel} aria-label={`${PENANDA_CONTOH}: ${CARA.langkah[frame.langkah].judul}`} role="img">
          <div className={s.layar}>
            <div className={s.bilah}>
              <span className={s.bilahMerek}>
                <img src="/favicon-512.png" alt="" width="22" height="22" />
                Fammi
              </span>
              <span className={s.penanda}>{PENANDA_CONTOH}</span>
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={frame.layar}
                className={s.isiLayar}
                initial={{ opacity: 0, x: 28 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -28 }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {frame.layar === "isi" && <LayarIsi jalan={!kurangGerak} />}
                {frame.layar === "ringkasan" && <LayarRingkasan />}
                {frame.layar === "arti" && <LayarArti />}
                {frame.layar === "kuatPerlu" && <LayarKuatPerlu />}
                {frame.layar === "langkah" && <LayarLangkah jalan={!kurangGerak} />}
              </motion.div>
            </AnimatePresence>
          </div>
        </div>
        <div className={s.titik} role="group" aria-label="Pilih cuplikan">
          {FRAME.map((f, j) => (
            <button
              key={f.layar}
              type="button"
              className={`${s.titikSatu} ${j === idx ? s.titikAktif : ""}`}
              onClick={() => setIdx(j)}
              aria-label={`Cuplikan ${j + 1} dari ${FRAME.length}`}
              aria-pressed={j === idx}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

/* ================= Layar ================= */

const masuk = (tunda = 0) => ({
  initial: { opacity: 0, y: 10 },
  animate: { opacity: 1, y: 0 },
  transition: { delay: tunda, duration: 0.4, ease: [0.22, 1, 0.36, 1] },
});

/** Langkah 1: satu pernyataan per layar, pilihan skala diketuk lalu lanjut ke pernyataan berikut. */
function LayarIsi({ jalan }) {
  const d = LAYAR.isi;
  const [tahap, setTahap] = useState(jalan ? 0 : 1);
  useEffect(() => {
    if (!jalan) return undefined;
    const t = [setTimeout(() => setTahap(1), 1300), setTimeout(() => setTahap(2), 2500), setTimeout(() => setTahap(3), 3900)];
    return () => t.forEach(clearTimeout);
  }, [jalan]);
  const kedua = tahap >= 2;
  const ke = d.ke + (kedua ? 1 : 0);
  const pilih = tahap === 1 ? 5 : tahap === 3 ? 4 : null;
  return (
    <div className={s.isiScreening}>
      <p className={s.layarJudul}>{d.judul}</p>
      <div className={s.kemajuanIsi}>
        <span>Pernyataan {ke} dari {d.total}</span>
        <span className={s.barTipis}><motion.span animate={{ width: `${(ke / d.total) * 100}%` }} transition={{ duration: 0.5 }} /></span>
      </div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.p
          key={kedua ? "b" : "a"}
          className={s.pernyataan}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
        >
          {d.pernyataan[kedua ? 1 : 0]}
        </motion.p>
      </AnimatePresence>
      <div className={s.skala}>
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <motion.span
            key={n}
            className={`${s.skalaTitik} ${pilih === n ? s.skalaPilih : ""}`}
            animate={pilih === n ? { scale: [1, 0.85, 1.08, 1] } : { scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            {n}
          </motion.span>
        ))}
      </div>
      <div className={s.skalaLabel}><span>{d.skalaKiri}</span><span>{d.skalaKanan}</span></div>
    </div>
  );
}

/** Langkah 2a: ringkasan skor dan enam aspek. */
function LayarRingkasan() {
  const c = CONTOH_LAPORAN;
  return (
    <div>
      <motion.p className={s.sapa} {...masuk(0)}>{c.sapa}</motion.p>
      <motion.div className={s.skorKartu} {...masuk(0.08)}>
        <CincinKecil pct={c.pct} />
        <div>
          <p className={s.skorJudul}>{c.judul}</p>
          <span className={s.kategori}>{c.kategori}</span>
        </div>
      </motion.div>
      <ul className={s.aspekDaftar}>
        {ASPEK.map((a, i) => (
          <motion.li key={a.kunci} {...masuk(0.15 + i * 0.06)}>
            <span className={s.huruf}>{a.huruf}</span>
            <span className={s.aspekBaris}>
              <span className={s.aspekAtas}><span>{a.label}</span><b>{c.aspek[a.kunci]}%</b></span>
              <span className={s.bar}>
                <motion.span
                  initial={{ width: 0 }}
                  animate={{ width: `${c.aspek[a.kunci]}%` }}
                  transition={{ delay: 0.3 + i * 0.06, duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                />
              </span>
            </span>
          </motion.li>
        ))}
      </ul>
    </div>
  );
}

/** Langkah 2b: lembar penjelasan satu aspek, seperti yang terbuka saat aspek diketuk. */
function LayarArti() {
  const d = LAYAR.arti;
  return (
    <div className={s.lembar}>
      <motion.div className={s.lembarKepala} {...masuk(0)}>
        <span className={`${s.huruf} ${s.hurufBesar}`}>{d.huruf}</span>
        <span>
          <span className={s.lembarJudul}>{d.label}</span>
          <span className={s.lembarNilai}><b>{d.pct}%</b><span className={s.kategori}>{d.kategori}</span></span>
        </span>
      </motion.div>
      <motion.div className={`${s.blok} ${s.blokArti}`} {...masuk(0.15)}>
        <span className={s.blokLabel}><Lightbulb size={15} weight="fill" aria-hidden="true" /> Artinya untuk Anda</span>
        <p>{d.arti}</p>
      </motion.div>
      <motion.div className={`${s.blok} ${s.blokLangkah}`} {...masuk(0.3)}>
        <span className={s.blokLabel}><Footprints size={15} weight="fill" aria-hidden="true" /> Yang bisa dilakukan</span>
        <p>{d.langkah}</p>
      </motion.div>
    </div>
  );
}

/** Langkah 2c: tiga pernyataan terkuat dan tiga yang perlu penguatan. */
function LayarKuatPerlu() {
  const d = LAYAR.kuatPerlu;
  return (
    <div className={s.tumpuk}>
      <DaftarTop judul="Sudah kuat" item={d.kuat} jenis="kuat" tunda={0} />
      <DaftarTop judul="Perlu penguatan" item={d.perlu} jenis="perlu" tunda={0.25} />
    </div>
  );
}

function DaftarTop({ judul, item, jenis, tunda }) {
  return (
    <motion.div className={s.top} {...masuk(tunda)}>
      <span className={`${s.topLencana} ${jenis === "perlu" ? s.topPerlu : ""}`}>TOP 3 · {judul}</span>
      {item.map((it, i) => (
        <div key={it.teks} className={s.topBaris}>
          <span className={s.topTeks}>{it.teks}</span>
          <span className={s.topNilai}>
            <b>{it.pct}%</b>
            <span className={s.bar}>
              <motion.span
                className={jenis === "perlu" ? s.barPerlu : ""}
                initial={{ width: 0 }}
                animate={{ width: `${it.pct}%` }}
                transition={{ delay: tunda + 0.2 + i * 0.08, duration: 0.6 }}
              />
            </span>
          </span>
        </div>
      ))}
    </motion.div>
  );
}

/** Langkah 3: langkah kecil dicentang satu per satu, lalu pertanyaan refleksi. */
function LayarLangkah({ jalan }) {
  const d = LAYAR.langkah;
  const [centang, setCentang] = useState(jalan ? 0 : 2);
  useEffect(() => {
    if (!jalan) return undefined;
    const t = [setTimeout(() => setCentang(1), 1400), setTimeout(() => setCentang(2), 2700)];
    return () => t.forEach(clearTimeout);
  }, [jalan]);
  return (
    <div className={s.tumpuk}>
      <motion.p className={s.layarJudul} {...masuk(0)}>{d.judul}</motion.p>
      {d.daftar.map((l, i) => {
        const sudah = i < centang;
        return (
          <motion.div key={l.judul} className={`${s.kecil} ${sudah ? s.kecilSudah : ""}`} {...masuk(0.1 + i * 0.1)}>
            <motion.span className={s.cek} animate={sudah ? { scale: [1, 1.3, 1] } : { scale: 1 }} transition={{ duration: 0.35 }}>
              {sudah ? <CheckCircle size={22} weight="fill" aria-hidden="true" /> : <Circle size={22} aria-hidden="true" />}
            </motion.span>
            <span className={s.kecilIsi}>
              <span className={s.jangka}><Footprints size={12} weight="fill" aria-hidden="true" /> {l.jangka}</span>
              <b>{l.judul}</b>
              <small>{l.alasan}</small>
            </span>
          </motion.div>
        );
      })}
      <motion.div className={s.refleksi} {...masuk(0.5)}>
        <Question size={20} weight="fill" aria-hidden="true" />
        <p>{d.refleksi}</p>
      </motion.div>
    </div>
  );
}

function CincinKecil({ pct }) {
  const r = 24;
  const k = 2 * Math.PI * r;
  return (
    <span className={s.cincin}>
      <svg viewBox="0 0 60 60" aria-hidden="true" focusable="false">
        <circle cx="30" cy="30" r={r} className={s.cincinJalur} />
        <motion.circle
          cx="30" cy="30" r={r} className={s.cincinIsi}
          strokeDasharray={k}
          initial={{ strokeDashoffset: k }}
          animate={{ strokeDashoffset: k * (1 - pct / 100) }}
          transition={{ delay: 0.2, duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
        />
      </svg>
      <b>{pct}%</b>
    </span>
  );
}
