import { useEffect, useId, useRef, useState } from "react";
import {
  LINKS, NAV, HERO, TRUST, LAYANAN, MANFAAT, ANGKA, CERITA, CARA_KERJA, FAQ, PENUTUP, FOOTER, META,
} from "./profilContent";
import { useActiveSection, useReducedMotion, scrollKeId } from "./profilHooks";
import styles from "./ProfilPage.module.css";

/**
 * ProfilPage: company profile Fammi, empat layanan dalam satu halaman.
 * Dibuka lewat path /profil (lihat main.jsx), lepas dari sesi login dan tidak
 * membaca data apa pun. Kerangka mengikuti pola landing page acuan: nav pil
 * melayang, hero dua kolom, strip logo, layanan bergantian teks-gambar, kartu
 * manfaat, blok angka, cerita pengguna, prinsip, FAQ, CTA penutup, footer.
 */
export default function ProfilPage() {
  const reduced = useReducedMotion();

  useEffect(() => {
    const titleSebelum = document.title;
    document.title = META.title;
    const metaDesc = document.querySelector('meta[name="description"]');
    const descSebelum = metaDesc?.getAttribute("content");
    metaDesc?.setAttribute("content", META.description);
    return () => {
      document.title = titleSebelum;
      if (descSebelum != null) metaDesc?.setAttribute("content", descSebelum);
    };
  }, []);

  return (
    <div className={styles.page}>
      <a className={styles.skip} href="#konten">Lewati ke konten</a>
      <Nav reduced={reduced} />
      <main id="konten">
        <Hero reduced={reduced} />
        <Trust reduced={reduced} />
        <Layanan reduced={reduced} />
        <Manfaat />
        <Angka />
        <Cerita />
        <CaraKerja />
        <Faq />
        <Penutup />
      </main>
      <Footer />
    </div>
  );
}

/* ---------- Potongan kecil ---------- */

function Aksen({ teks }) {
  return <>{teks.sebelum}<em className={styles.aksen}>{teks.aksen}</em>{teks.sesudah}</>;
}

/** Placeholder gambar: blok warna lembut berisi nama slot, rasio mengikuti slot asli. */
function Gambar({ slot, rasio = "3 / 2", alt, kelas = "" }) {
  return (
    <div className={`${styles.gambar} ${kelas}`} style={{ aspectRatio: rasio }} role="img" aria-label={alt || slot}>
      <span>{slot}</span>
    </div>
  );
}

function IcChevron({ size = 14 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6" /></svg>;
}
function IcArrow({ size = 16 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
}
function IcMenu({ open }) {
  return open
    ? <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
    : <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>;
}
function IcKutip() {
  return <svg width="28" height="28" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7.5 5C5 5 3 7 3 9.5c0 2.2 1.6 4 3.7 4.4-.4 1.6-1.5 2.9-3.2 3.6l.8 1.5C8 17.6 10 14.6 10 10.8 10 7.6 9 5 7.5 5zm10 0C15 5 13 7 13 9.5c0 2.2 1.6 4 3.7 4.4-.4 1.6-1.5 2.9-3.2 3.6l.8 1.5C18 17.6 20 14.6 20 10.8 20 7.6 19 5 17.5 5z" /></svg>;
}
function IcSosial({ jenis }) {
  const S = { width: 18, height: 18, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round", strokeLinejoin: "round", "aria-hidden": true };
  if (jenis === "ig") return <svg {...S}><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></svg>;
  if (jenis === "yt") return <svg {...S}><rect x="2.5" y="6" width="19" height="12" rx="3.5" /><path d="m10 9.5 5 2.5-5 2.5z" fill="currentColor" stroke="none" /></svg>;
  return <svg {...S}><rect x="3" y="3" width="18" height="18" rx="3" /><path d="M8 10v7M8 7v.5M12 17v-4a2 2 0 0 1 4 0v4M12 10v7" /></svg>;
}

/* ---------- Nav ---------- */

function Nav({ reduced }) {
  const [menuBuka, setMenuBuka] = useState(false);
  const [dropBuka, setDropBuka] = useState(false);
  const [padat, setPadat] = useState(false);
  const dropRef = useRef(null);
  const itemRefs = useRef([]);
  const dropId = useId();

  useEffect(() => {
    const onScroll = () => setPadat(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Tutup dropdown saat klik di luar atau Escape.
  useEffect(() => {
    if (!dropBuka) return undefined;
    const onDown = (e) => { if (!dropRef.current?.contains(e.target)) setDropBuka(false); };
    const onKey = (e) => { if (e.key === "Escape") { setDropBuka(false); dropRef.current?.querySelector("button")?.focus(); } };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => { document.removeEventListener("mousedown", onDown); document.removeEventListener("keydown", onKey); };
  }, [dropBuka]);

  // Kunci gulir body saat menu mobile terbuka.
  useEffect(() => {
    document.body.style.overflow = menuBuka ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [menuBuka]);

  function pergi(id) {
    setDropBuka(false);
    setMenuBuka(false);
    scrollKeId(id, reduced);
  }

  function onTriggerKey(e) {
    if (e.key === "ArrowDown" || e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      setDropBuka(true);
      requestAnimationFrame(() => itemRefs.current[0]?.focus());
    }
  }
  function onItemKey(e, i) {
    const n = NAV.layanan.length;
    if (e.key === "ArrowDown") { e.preventDefault(); itemRefs.current[(i + 1) % n]?.focus(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); itemRefs.current[(i - 1 + n) % n]?.focus(); }
    else if (e.key === "Home") { e.preventDefault(); itemRefs.current[0]?.focus(); }
    else if (e.key === "End") { e.preventDefault(); itemRefs.current[n - 1]?.focus(); }
    else if (e.key === "Tab") { setDropBuka(false); }
  }

  return (
    <header className={`${styles.nav} ${padat ? styles.navPadat : ""}`}>
      <div className={styles.navInner}>
        <a className={styles.wordmark} href="#konten" onClick={(e) => { e.preventDefault(); window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" }); }} aria-label="Fammi, ke atas halaman">
          <img src="/logo-purple.png" alt="Fammi" />
        </a>

        <nav className={styles.navTengah} aria-label="Navigasi utama">
          <div className={styles.drop} ref={dropRef}>
            <button
              type="button"
              className={styles.navLink}
              aria-haspopup="true"
              aria-expanded={dropBuka}
              aria-controls={dropId}
              onClick={() => setDropBuka((v) => !v)}
              onKeyDown={onTriggerKey}
            >
              Layanan <IcChevron />
            </button>
            {dropBuka && (
              <ul className={styles.dropMenu} id={dropId} role="menu" aria-label="Empat layanan Fammi">
                {NAV.layanan.map((l, i) => (
                  <li key={l.id} role="none">
                    <button
                      type="button"
                      role="menuitem"
                      ref={(el) => { itemRefs.current[i] = el; }}
                      className={styles.dropItem}
                      onClick={() => pergi(l.id)}
                      onKeyDown={(e) => onItemKey(e, i)}
                    >
                      {l.label}
                      {l.segeraHadir && <span className={styles.segera}>Segera hadir</span>}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          {NAV.lainnya.map((l) => (
            <a key={l.id} className={styles.navLink} href={`#${l.id}`} onClick={(e) => { e.preventDefault(); pergi(l.id); }}>{l.label}</a>
          ))}
        </nav>

        <div className={styles.navKanan}>
          <a className={styles.btnPrimer} href={LINKS.wa}>{NAV.cta}</a>
          <button
            type="button"
            className={styles.burger}
            aria-label={menuBuka ? "Tutup menu" : "Buka menu"}
            aria-expanded={menuBuka}
            aria-controls="menu-mobile"
            onClick={() => setMenuBuka((v) => !v)}
          >
            <IcMenu open={menuBuka} />
          </button>
        </div>
      </div>

      {menuBuka && (
        <div className={styles.menuMobile} id="menu-mobile">
          <p className={styles.menuMobileLabel}>Layanan</p>
          {NAV.layanan.map((l) => (
            <button key={l.id} type="button" className={styles.menuMobileItem} onClick={() => pergi(l.id)}>
              {l.label}{l.segeraHadir && <span className={styles.segera}>Segera hadir</span>}
            </button>
          ))}
          <div className={styles.menuMobileSekat} />
          {NAV.lainnya.map((l) => (
            <button key={l.id} type="button" className={styles.menuMobileItem} onClick={() => pergi(l.id)}>{l.label}</button>
          ))}
          <a className={`${styles.btnPrimer} ${styles.btnPenuh}`} href={LINKS.wa}>{NAV.cta}</a>
        </div>
      )}
    </header>
  );
}

/* ---------- Section 1: Hero ---------- */

function Hero({ reduced }) {
  return (
    <section className={styles.hero} aria-labelledby="hero-judul">
      <div className={styles.heroInner}>
        <div className={styles.heroTeks}>
          <p className={styles.eyebrow}>{HERO.eyebrow}</p>
          <h1 id="hero-judul" className={styles.h1}><Aksen teks={HERO.headline} /></h1>
          <p className={styles.heroSub}>{HERO.sub}</p>
          <div className={styles.ctaBaris}>
            <a className={styles.btnPrimer} href={LINKS.wa}>{HERO.ctaPrimer}</a>
            <a className={styles.btnSekunder} href="#layanan" onClick={(e) => { e.preventDefault(); scrollKeId("layanan", reduced); }}>
              {HERO.ctaSekunder} <IcArrow />
            </a>
          </div>
        </div>
        <Gambar slot={HERO.gambar} rasio="4 / 5" kelas={styles.heroGambar} alt="Kepala sekolah memegang tablet berisi dashboard" />
      </div>
    </section>
  );
}

/* ---------- Section 2: Trust strip ---------- */

function Trust({ reduced }) {
  return (
    <section className={styles.section} id="dipercaya" aria-labelledby="trust-judul">
      <div className={styles.wrap}>
        <h2 id="trust-judul" className={styles.h2}><Aksen teks={TRUST.headline} /></h2>
        <p className={styles.sub}>{TRUST.sub}</p>
        <ul className={styles.logoGrid} aria-label="Logo sekolah dan lembaga pengguna Fammi">
          {TRUST.logos.map((slot) => (
            <li key={slot} className={styles.logoSlot}><span>{slot}</span></li>
          ))}
        </ul>
        <a className={styles.linkKecil} href="#cerita" onClick={(e) => { e.preventDefault(); scrollKeId("cerita", reduced); }}>
          {TRUST.linkCerita} <IcArrow size={14} />
        </a>
      </div>
    </section>
  );
}

/* ---------- Section 3: Empat layanan ---------- */

const LAYANAN_IDS = LAYANAN.items.map((l) => l.id);

function Layanan({ reduced }) {
  const aktif = useActiveSection(LAYANAN_IDS);
  return (
    <section className={`${styles.section} ${styles.sectionLayanan}`} id="layanan" aria-labelledby="layanan-judul">
      <div className={styles.wrap}>
        <h2 id="layanan-judul" className={styles.h2}><Aksen teks={LAYANAN.headline} /></h2>
        <p className={styles.sub}>{LAYANAN.intro}</p>
      </div>

      <div className={styles.chipBar} role="navigation" aria-label="Pindah antar layanan">
        <div className={styles.chipInner}>
          {NAV.layanan.map((l) => (
            <a
              key={l.id}
              href={`#${l.id}`}
              className={`${styles.chip} ${aktif === l.id ? styles.chipAktif : ""}`}
              aria-current={aktif === l.id ? "true" : undefined}
              onClick={(e) => { e.preventDefault(); scrollKeId(l.id, reduced); }}
            >
              {l.label}{l.segeraHadir && <span className={styles.segera}>Segera hadir</span>}
            </a>
          ))}
        </div>
      </div>

      <div className={styles.wrap}>
        {LAYANAN.items.map((l, i) => (
          <article key={l.id} id={l.id} className={`${styles.layanan} ${i % 2 === 1 ? styles.layananBalik : ""}`} aria-labelledby={`${l.id}-nama`}>
            <div className={styles.layananTeks}>
              <p className={styles.eyebrow}>
                {l.eyebrow}
                {l.segeraHadir && <span className={styles.segeraEmas}>SEGERA HADIR</span>}
              </p>
              <h3 id={`${l.id}-nama`} className={styles.h3}>{l.nama}</h3>
              <p className={styles.tagline}>{l.tagline}</p>
              {l.paragraf.map((p, k) => <p key={k} className={styles.paragraf}>{p}</p>)}
              {l.poinBernomor
                ? <ol className={styles.poinNomor}>{l.poin.map((p, k) => <li key={k}>{p}</li>)}</ol>
                : <ul className={styles.poin}>{l.poin.map((p, k) => <li key={k}>{p}</li>)}</ul>}
              <a className={styles.linkKecil} href={l.cta.href}>{l.cta.label} <IcArrow size={14} /></a>
            </div>
            <Gambar slot={l.gambar} rasio="3 / 2" kelas={styles.layananGambar} alt={l.nama} />
          </article>
        ))}
      </div>
    </section>
  );
}

/* ---------- Section 4: Manfaat per pihak ---------- */

function Manfaat() {
  return (
    <section className={styles.section} id="manfaat" aria-labelledby="manfaat-judul">
      <div className={styles.wrap}>
        <h2 id="manfaat-judul" className={styles.h2}><Aksen teks={MANFAAT.headline} /></h2>
        <div className={styles.kartuGrid4}>
          {MANFAAT.kartu.map((k) => (
            <article key={k.judul} className={styles.kartuPeran}>
              <Gambar slot={k.gambar} rasio="4 / 5" alt={k.judul} />
              <h3 className={styles.h4}>{k.judul}</h3>
              <p className={styles.paragrafKecil}>{k.isi}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Section 5: Blok angka ---------- */

function Angka() {
  return (
    <section className={styles.section} id="angka" aria-labelledby="angka-judul">
      <div className={styles.wrap}>
        <h2 id="angka-judul" className={styles.h2}><Aksen teks={ANGKA.headline} /></h2>
        <div className={styles.angkaGrid}>
          {ANGKA.blok.map((b, i) => (
            <div key={i} className={`${styles.angkaBlok} ${styles[`angkaBlok${i + 1}`]}`}>
              <div className={styles.angkaIsi}>
                <span className={styles.angkaBesar} data-angka={b.angka ?? ""}>{b.angka ?? b.placeholder}</span>
                <span className={styles.angkaLabel}>{b.label}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Section 6: Cerita pengguna ---------- */

function Cerita() {
  const [indeks, setIndeks] = useState(0);
  const n = CERITA.kartu.length;
  const trackRef = useRef(null);

  function ke(i) {
    const next = (i + n) % n;
    setIndeks(next);
    const el = trackRef.current?.children[next];
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "start" });
  }

  return (
    <section className={`${styles.section} ${styles.sectionCerita}`} id="cerita" aria-labelledby="cerita-judul">
      <div className={styles.wrap}>
        <h2 id="cerita-judul" className={styles.h2}><Aksen teks={CERITA.headline} /></h2>

        <figure className={styles.ceritaUtama}>
          {CERITA.utama.foto
            ? <img className={styles.ceritaFoto} src={CERITA.utama.foto} alt="" />
            : <div className={styles.ceritaFotoKosong} aria-hidden="true"><span>{CERITA.utama.nama.charAt(0)}</span></div>}
          <div>
            <span className={styles.kutip}><IcKutip /></span>
            <blockquote className={styles.kutipanBesar}>{CERITA.utama.kutipan}</blockquote>
            <figcaption className={styles.sumber}>
              <strong>{CERITA.utama.nama}</strong>
              <span>{CERITA.utama.jabatan}, {CERITA.utama.lembaga}</span>
            </figcaption>
          </div>
        </figure>

        <div className={styles.carousel} role="region" aria-roledescription="carousel" aria-label="Kutipan pengguna lain">
          <ul className={styles.track} ref={trackRef}>
            {CERITA.kartu.map((k, i) => (
              <li key={i} className={styles.kartuKutip} aria-roledescription="slide" aria-label={`${i + 1} dari ${n}`}>
                <span className={styles.kutip}><IcKutip /></span>
                <blockquote>{k.kutipan}</blockquote>
                <p className={styles.sumber}><strong>{k.nama}</strong><span>{k.jabatan}, {k.lembaga}</span></p>
              </li>
            ))}
          </ul>
          <div className={styles.carouselKontrol}>
            <button type="button" className={styles.btnBulat} onClick={() => ke(indeks - 1)} aria-label="Kutipan sebelumnya"><IcArrow /></button>
            <button type="button" className={styles.btnBulat} onClick={() => ke(indeks + 1)} aria-label="Kutipan berikutnya"><IcArrow /></button>
          </div>
        </div>
      </div>
    </section>
  );
}

/* ---------- Section 7: Cara kami bekerja ---------- */

function CaraKerja() {
  return (
    <section className={styles.section} id="cara-kerja" aria-labelledby="cara-judul">
      <div className={styles.wrap}>
        <h2 id="cara-judul" className={styles.h2}><Aksen teks={CARA_KERJA.headline} /></h2>
        <p className={styles.sub}>{CARA_KERJA.intro}</p>
        <div className={styles.kartuGrid3}>
          {CARA_KERJA.kartu.map((k) => (
            <article key={k.judul} className={styles.kartuPrinsip}>
              <Gambar slot={k.gambar} rasio="1 / 1" kelas={styles.prinsipGambar} alt={k.judul} />
              <h3 className={styles.h4}>{k.judul}</h3>
              <p className={styles.paragrafKecil}>{k.isi}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------- Section 8: FAQ ---------- */

function Faq() {
  const [buka, setBuka] = useState(0);
  const baseId = useId();
  return (
    <section className={styles.section} id="faq" aria-labelledby="faq-judul">
      <div className={`${styles.wrap} ${styles.wrapSempit}`}>
        <h2 id="faq-judul" className={styles.h2}>{FAQ.headline}</h2>
        <div className={styles.akordeon}>
          {FAQ.items.map((item, i) => {
            const aktif = buka === i;
            const idTombol = `${baseId}-t-${i}`;
            const idPanel = `${baseId}-p-${i}`;
            return (
              <div key={i} className={`${styles.akordeonItem} ${aktif ? styles.akordeonBuka : ""}`}>
                <h3 className={styles.akordeonJudul}>
                  <button type="button" id={idTombol} aria-expanded={aktif} aria-controls={idPanel} onClick={() => setBuka(aktif ? -1 : i)}>
                    <span>{item.t}</span>
                    <IcChevron size={18} />
                  </button>
                </h3>
                <div id={idPanel} role="region" aria-labelledby={idTombol} className={styles.akordeonPanel} hidden={!aktif}>
                  <p>{item.j}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

/* ---------- Section 9: Penutup ---------- */

function Penutup() {
  return (
    <section className={styles.section} id="kontak" aria-labelledby="penutup-judul">
      <div className={styles.wrap}>
        <div className={styles.penutup}>
          <h2 id="penutup-judul" className={styles.h2Putih}><Aksen teks={PENUTUP.headline} /></h2>
          <p className={styles.penutupSub}>{PENUTUP.sub}</p>
          <a className={`${styles.btnPrimer} ${styles.btnTerang}`} href={LINKS.wa}>{PENUTUP.cta}</a>
        </div>
      </div>
    </section>
  );
}

/* ---------- Footer ---------- */

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={`${styles.wrap} ${styles.footerGrid}`}>
        <div>
          <img className={styles.footerLogo} src="/logo-purple.png" alt="Fammi" />
          <p className={styles.footerTeks}>{FOOTER.perusahaan}</p>
          <p className={styles.footerTeks}><a href={LINKS.email}>{FOOTER.email}</a></p>
          <p className={styles.footerTeks}><a href={LINKS.wa}>{FOOTER.wa}</a></p>
        </div>
        <div>
          <p className={styles.footerJudul}>Layanan</p>
          <ul className={styles.footerDaftar}>
            {LAYANAN.items.map((l) => <li key={l.id}><a href={`#${l.id}`}>{l.nama}</a></li>)}
          </ul>
        </div>
        <div>
          <p className={styles.footerJudul}>Ikuti Fammi</p>
          <ul className={styles.footerDaftar}>
            {FOOTER.sosial.map((s) => (
              <li key={s.label}><a href={s.href} className={styles.footerSosial}><IcSosial jenis={s.ikon} />{s.label} <span className={styles.footerHandle}>{s.handle}</span></a></li>
            ))}
          </ul>
        </div>
      </div>
      <div className={`${styles.wrap} ${styles.footerBawah}`}>
        <p>{FOOTER.privasi}</p>
        <p>{FOOTER.copyright}</p>
      </div>
    </footer>
  );
}
