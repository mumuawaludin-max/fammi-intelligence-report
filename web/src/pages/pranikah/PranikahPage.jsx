import { useEffect, useState } from "react";
import {
  ArrowRight, CaretDown, ChartBar, EnvelopeSimple, EyeSlash, Footprints, Lightbulb, List, LockKey,
  Plant, Question, ShieldCheck, Stethoscope, X,
} from "@phosphor-icons/react";
import lg from "../login/loginTokens.module.css";
import { MerekFammi, Stabilo, JaringLatar } from "../login/MerekFammi";
import s from "./pranikah.module.css";
import {
  META, NAV, NAV_CTA, CHIP_MEREK, HERO, CONTOH_LAPORAN, ASPEK_INTRO, ASPEK, KESIAPAN, LAPORAN, CARA,
  PRIVASI, TANYA, IKUT, FOOTER, TAUTAN_DAFTAR, MAILTO,
} from "./pranikahKonten";

/**
 * Landing page Asesmen PROTEK Pra Nikah di fammi.id/pranikah, publik tanpa login (lihat main.jsx).
 * Produk B2C: kuesioner diisi di luar FIR, diolah tim ahli Fammi ke Excel olahan, lalu peserta
 * membaca laporan pribadinya di sini (polanya sama dengan laporan pegawai modul wa). Halaman masuk
 * dan laporan menyusul; halaman ini hanya menjelaskan produk dan cara ikut.
 * Nada dan palet mengikuti halaman masuk dan /buku (--lg-* dari loginTokens.module.css).
 */

const IKON_LAPORAN = { skor: ChartBar, arti: Lightbulb, kuat: Plant, langkah: Footprints, refleksi: Question };
const IKON_PRIVASI = [LockKey, EyeSlash, ShieldCheck, Stethoscope];

function gulirKe(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const kurang = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  el.scrollIntoView({ behavior: kurang ? "auto" : "smooth", block: "start" });
}

function keBagian(e, id, sesudah) {
  e.preventDefault();
  sesudah?.();
  window.history.replaceState(window.history.state, "", `/pranikah${window.location.search}#${id}`);
  gulirKe(id);
}

/** Tombol daftar: tautan formulir bila sudah ada, selain itu email ke tim Fammi. */
function tautanIkut() {
  return TAUTAN_DAFTAR
    ? { href: TAUTAN_DAFTAR, target: "_blank", rel: "noreferrer" }
    : { href: MAILTO };
}

export default function PranikahPage() {
  useEffect(() => {
    const judulSebelum = document.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    const descSebelum = metaDesc?.getAttribute("content");
    document.title = META.title;
    metaDesc?.setAttribute("content", META.description);
    // Datang dari tautan berjangkar (mis. /pranikah#privasi): gulir setelah halaman terpasang.
    const jangkar = window.location.hash.slice(1);
    if (jangkar) requestAnimationFrame(() => gulirKe(jangkar));
    return () => {
      document.title = judulSebelum;
      if (descSebelum != null) metaDesc?.setAttribute("content", descSebelum);
    };
  }, []);

  return (
    <div className={`${lg.scope} ${s.halaman}`}>
      <a href="#isi" className={s.lewati}>Lewati ke isi</a>
      <Navigasi />
      <main id="isi">
        <Hero />
        <BagianAspek />
        <BagianLaporan />
        <BagianCara />
        <BagianPrivasi />
        <BagianTanya />
        <BagianIkut />
      </main>
      <Kaki />
    </div>
  );
}

/* ================= Navigasi ================= */

function Navigasi() {
  const [tergulir, setTergulir] = useState(false);
  const [buka, setBuka] = useState(false);

  useEffect(() => {
    const onScroll = () => setTergulir(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const tutup = () => setBuka(false);

  return (
    <header className={`${s.nav} ${tergulir || buka ? s.navTergulir : ""}`}>
      <div className={s.navIsi}>
        <a
          href="/pranikah"
          className={s.merek}
          aria-label="Asesmen PROTEK Pra Nikah, ke atas halaman"
          onClick={(e) => { e.preventDefault(); tutup(); window.history.replaceState(window.history.state, "", `/pranikah${window.location.search}`); window.scrollTo({ top: 0, behavior: "smooth" }); }}
        >
          <MerekFammi className={s.merekLogo} />
          <span className={s.merekChip}>{CHIP_MEREK}</span>
        </a>
        <nav className={`${s.navTautan} ${buka ? s.navTautanBuka : ""}`} aria-label="Bagian halaman">
          {NAV.map((n) => (
            <a key={n.id} href={`/pranikah#${n.id}`} onClick={(e) => keBagian(e, n.id, tutup)} className={s.navLink}>
              {n.label}
            </a>
          ))}
        </nav>
        <a href="/pranikah#ikut" onClick={(e) => keBagian(e, "ikut", tutup)} className={`${s.tombol} ${s.tombolUtama} ${s.navCta}`}>
          {NAV_CTA}
        </a>
        <button
          type="button"
          className={s.burger}
          aria-expanded={buka}
          aria-label={buka ? "Tutup menu" : "Buka menu"}
          onClick={() => setBuka((b) => !b)}
        >
          {buka ? <X size={22} aria-hidden="true" /> : <List size={22} aria-hidden="true" />}
        </button>
      </div>
    </header>
  );
}

/* ================= Hero ================= */

function Hero() {
  return (
    <section className={s.hero}>
      <JaringLatar className={s.heroJaring} />
      <div className={`${s.wadah} ${s.heroGrid}`}>
        <div className={s.heroTeks}>
          <p className={s.eyebrow}>{HERO.eyebrow}</p>
          <h1 className={s.h1}>
            <span className={s.h1Tipis}>{HERO.judulTipis}</span>{" "}
            <span className={s.h1Tebal}>
              {HERO.judulTebal.sebelum}<Stabilo>{HERO.judulTebal.stabilo}</Stabilo>{HERO.judulTebal.sesudah}
            </span>
          </h1>
          <p className={s.heroSub}>{HERO.sub}</p>
          <div className={s.heroAksi}>
            <a href="/pranikah#ikut" className={`${s.tombol} ${s.tombolUtama} ${s.tombolBesar}`} onClick={(e) => keBagian(e, "ikut")}>
              {HERO.ctaUtama} <ArrowRight size={18} weight="bold" aria-hidden="true" />
            </a>
            <a href="/pranikah#aspek" className={`${s.tombol} ${s.tombolKedua} ${s.tombolBesar}`} onClick={(e) => keBagian(e, "aspek")}>
              {HERO.ctaKedua}
            </a>
          </div>
          <dl className={s.angka}>
            {HERO.angka.map((a) => (
              <div key={a.label}><dt>{a.label}</dt><dd>{a.nilai}</dd></div>
            ))}
          </dl>
        </div>
        <div className={s.heroVisual}>
          <KartuContoh />
        </div>
      </div>
    </section>
  );
}

/** Pratinjau laporan pribadi. Angkanya contoh tampilan dan diberi penanda, bukan hasil siapa pun. */
function KartuContoh() {
  const c = CONTOH_LAPORAN;
  return (
    <figure className={s.contoh} aria-label={`${c.penanda} laporan PROTEK`}>
      <div className={s.contohKepala}>
        <span className={s.contohSapa}>{c.sapa}</span>
        <span className={s.contohPenanda}>{c.penanda}</span>
      </div>
      <div className={s.contohSkor}>
        <Cincin pct={c.pct} />
        <div>
          <p className={s.contohJudul}>{c.judul}</p>
          <span className={s.contohKategori}>{c.kategori}</span>
        </div>
      </div>
      <ul className={s.contohDaftar}>
        {ASPEK.map((a, i) => (
          <li key={a.kunci} style={{ "--tunda": `${0.35 + i * 0.08}s`, "--pct": `${c.aspek[a.kunci]}%` }}>
            <span className={s.contohHuruf}>{a.huruf}</span>
            <span className={s.contohBaris}>
              <span className={s.contohAtas}><span>{a.label}</span><b>{c.aspek[a.kunci]}%</b></span>
              <span className={s.contohBar}><span /></span>
            </span>
          </li>
        ))}
      </ul>
      <figcaption className={s.contohCatatan}>{c.catatan}</figcaption>
    </figure>
  );
}

function Cincin({ pct }) {
  const r = 30;
  const keliling = 2 * Math.PI * r;
  return (
    <span className={s.cincin} style={{ "--keliling": keliling, "--sisa": keliling * (1 - pct / 100) }}>
      <svg viewBox="0 0 72 72" aria-hidden="true" focusable="false">
        <circle cx="36" cy="36" r={r} className={s.cincinJalur} />
        <circle cx="36" cy="36" r={r} className={s.cincinIsi} />
      </svg>
      <b>{pct}%</b>
    </span>
  );
}

/* ================= Isi ================= */

function KepalaBagian({ eyebrow, judul, sub, terang = false }) {
  return (
    <div className={s.kepala}>
      <p className={`${s.eyebrow} ${terang ? s.eyebrowTerang : ""}`}>{eyebrow}</p>
      <h2 className={`${s.h2} ${terang ? s.h2Terang : ""}`}>{judul}</h2>
      {sub && <p className={`${s.subBagian} ${terang ? s.subTerang : ""}`}>{sub}</p>}
    </div>
  );
}

function BagianAspek() {
  return (
    <section id="aspek" className={`${s.bagian} ${s.bagianPutih}`}>
      <div className={s.wadah}>
        <KepalaBagian {...ASPEK_INTRO} />
        <ol className={s.aspekGrid}>
          {ASPEK.map((a) => (
            <li key={a.kunci} className={s.aspek}>
              <span className={s.aspekHuruf} aria-hidden="true">{a.huruf}</span>
              <h3 className={s.aspekNama}>{a.label}</h3>
              <p className={s.aspekTanya}>{a.tanya}</p>
            </li>
          ))}
        </ol>
        <div className={s.kesiapan}>
          <p className={s.kesiapanJudul}>{KESIAPAN.judul}</p>
          <ul className={s.chipBaris}>
            {KESIAPAN.topik.map((t) => <li key={t} className={s.chip}>{t}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

function BagianLaporan() {
  return (
    <section id="laporan" className={s.bagian}>
      <div className={s.wadah}>
        <KepalaBagian {...LAPORAN} />
        <ul className={s.laporanGrid}>
          {LAPORAN.isi.map((l) => {
            const Ikon = IKON_LAPORAN[l.ikon];
            return (
              <li key={l.judul} className={s.laporanKartu}>
                <span className={s.ubinIkon}><Ikon size={22} weight="fill" aria-hidden="true" /></span>
                <h3>{l.judul}</h3>
                <p>{l.isi}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function BagianCara() {
  return (
    <section id="cara" className={`${s.bagian} ${s.bagianPutih}`}>
      <div className={s.wadah}>
        <KepalaBagian eyebrow={CARA.eyebrow} judul={CARA.judul} />
        <ol className={s.langkahGrid}>
          {CARA.langkah.map((l, i) => (
            <li key={l.judul} className={s.langkah}>
              <span className={s.langkahNomor} aria-hidden="true">{i + 1}</span>
              <h3>{l.judul}</h3>
              <p>{l.isi}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

function BagianPrivasi() {
  return (
    <section id="privasi" className={`${s.bagian} ${s.bagianGelap}`}>
      <div className={s.wadah}>
        <KepalaBagian eyebrow={PRIVASI.eyebrow} judul={PRIVASI.judul} terang />
        <ul className={s.privasiGrid}>
          {PRIVASI.poin.map((p, i) => {
            const Ikon = IKON_PRIVASI[i];
            return (
              <li key={p.judul} className={s.privasi}>
                <Ikon size={24} weight="fill" className={s.privasiIkon} aria-hidden="true" />
                <h3>{p.judul}</h3>
                <p>{p.isi}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function BagianTanya() {
  return (
    <section id="tanya" className={s.bagian}>
      <div className={`${s.wadah} ${s.tanyaGrid}`}>
        <KepalaBagian eyebrow={TANYA.eyebrow} judul={TANYA.judul} />
        <div className={s.tanyaDaftar}>
          {TANYA.daftar.map((q) => (
            <details key={q.t} className={s.tanya}>
              <summary>
                <span>{q.t}</span>
                <CaretDown size={18} weight="bold" className={s.tanyaPanah} aria-hidden="true" />
              </summary>
              <p>{q.j}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function BagianIkut() {
  const daftar = Boolean(TAUTAN_DAFTAR);
  return (
    <section id="ikut" className={s.bagianIkut}>
      <div className={s.wadah}>
        <div className={s.ikut}>
          <h2 className={s.h2}>{IKUT.judul}</h2>
          <p className={s.subBagian}>{IKUT.sub}</p>
          <a {...tautanIkut()} className={`${s.tombol} ${s.tombolUtama} ${s.tombolBesar}`}>
            {daftar ? null : <EnvelopeSimple size={18} weight="bold" aria-hidden="true" />}
            {daftar ? IKUT.ctaDaftar : IKUT.cta}
            {daftar ? <ArrowRight size={18} weight="bold" aria-hidden="true" /> : null}
          </a>
          <p className={s.ikutCatatan}>{IKUT.sudahAkun}</p>
        </div>
      </div>
    </section>
  );
}

/* ================= Kaki ================= */

function Kaki() {
  return (
    <footer className={s.footer}>
      <div className={`${s.wadah} ${s.footerGrid}`}>
        <div>
          <div className={s.footerMerek}>
            <img src="/favicon-512.png" alt="" width="40" height="40" />
            <span>
              <strong>Fammi</strong>
              <small>{FOOTER.slogan}</small>
            </span>
          </div>
          <p className={s.footerPt}>{FOOTER.pt}</p>
          <address className={s.footerAlamat}>
            {FOOTER.alamat.map((b) => <span key={b}>{b}</span>)}
          </address>
        </div>
        <div className={s.footerKolom}>
          <p className={s.footerJudul}>{FOOTER.kolomHalaman}</p>
          {NAV.map((n) => <a key={n.id} href={`/pranikah#${n.id}`} onClick={(e) => keBagian(e, n.id)}>{n.label}</a>)}
        </div>
        <div className={s.footerKolom}>
          <p className={s.footerJudul}>{FOOTER.kolomKontak}</p>
          <a href={`mailto:${FOOTER.email}`}>{FOOTER.email}</a>
          <a href={FOOTER.situs.href} target="_blank" rel="noreferrer">{FOOTER.situs.label}</a>
        </div>
      </div>
      <div className={`${s.wadah} ${s.footerBawah}`}>
        <span>{FOOTER.hakCipta(new Date().getFullYear())}</span>
        <span>{FOOTER.penutup}</span>
      </div>
    </footer>
  );
}
