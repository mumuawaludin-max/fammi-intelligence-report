import { useEffect, useRef, useState } from "react";
import { Ikon } from "../komponen";
import { Penjaga } from "./GambarGim";
import { isiPoster } from "./gimAturan";

/**
 * Poster pencapaian "Fammi · Sekolah PROTEKSI" untuk dibagikan ke WhatsApp, Instagram, dan TikTok,
 * supaya remaja bangga menolong. Poster digambar di kanvas 1080 x 1350 (rasio 4:5 feed Instagram):
 * karakter, level, gelar, tempat yang diterangi, dan lencana. Sengaja TANPA nama asli, nama sekolah,
 * dan lencana Lapor Aman (lencana itu pribadi). Berbagi memakai lembar bagikan bawaan ponsel
 * (Web Share API dengan berkas) bila tersedia, karena hanya itu yang bisa mengirim gambar ke Instagram
 * dan TikTok dari browser; bila tidak, WhatsApp dibuka dengan teks lewat wa.me dan poster disimpan.
 */
const W = 1080;
const H = 1350;

const PERISAI = new Path2D("M0,-40 L34,-27 L31,14 Q24,36 0,46 Q-24,36 -31,14 L-34,-27 Z");

/** Ubah SVG di layar jadi gambar: warna var(--...) diganti warna jadinya, kelas animasi dibuang. */
async function svgKeGambar(svg, ukuran) {
  const klon = svg.cloneNode(true);
  const asli = svg.querySelectorAll("*");
  klon.querySelectorAll("*").forEach((el, i) => {
    const cs = getComputedStyle(asli[i]);
    for (const attr of ["fill", "stroke"]) {
      const v = el.getAttribute(attr);
      if (v && v.includes("var(")) el.setAttribute(attr, cs[attr]);
    }
    el.removeAttribute("class");
  });
  klon.removeAttribute("class");
  klon.removeAttribute("style");
  klon.setAttribute("width", ukuran);
  klon.setAttribute("height", ukuran);
  klon.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const img = new Image();
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(klon))}`;
  await img.decode();
  return img;
}

function kotakBulat(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fill();
}

/** Gambar poster ke kanvas dan kembalikan PNG. */
async function buatPoster(svgAvatar, isi) {
  if (document.fonts?.ready) await document.fonts.ready;
  const kanvas = document.createElement("canvas");
  kanvas.width = W;
  kanvas.height = H;
  const ctx = kanvas.getContext("2d");
  const font = '"Google Sans Flex", "Google Sans", system-ui, sans-serif';

  ctx.fillStyle = "#F6F1FD";
  ctx.fillRect(0, 0, W, H);
  // perisai hiasan tipis di latar
  ctx.fillStyle = "rgba(79, 29, 184, 0.06)";
  for (const [x, y, s] of [[120, 300, 1.6], [960, 260, 2.2], [930, 820, 1.4], [150, 900, 1.9], [540, 1180, 1.1]]) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    ctx.fill(PERISAI);
    ctx.restore();
  }
  ctx.fillStyle = "#FFF4D6";
  ctx.beginPath();
  ctx.arc(W / 2, 560, 330, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = "#4F1DB8";
  ctx.font = `600 52px ${font}`;
  ctx.textAlign = "left";
  ctx.fillText("Fammi", 72, 118);
  ctx.textAlign = "right";
  ctx.font = `600 30px ${font}`;
  ctx.fillStyle = "#2E1A78";
  ctx.fillText("SEKOLAH PROTEKSI", W - 72, 112);

  const avatar = await svgKeGambar(svgAvatar, 560);
  ctx.drawImage(avatar, W / 2 - 280, 270, 560, 560);

  ctx.textAlign = "center";
  ctx.fillStyle = "#211B2E";
  ctx.font = `600 40px ${font}`;
  ctx.fillText(`${isi.karakter.nama} · ${isi.karakter.peran}`, W / 2, 900);
  ctx.fillStyle = "#4F1DB8";
  ctx.font = `600 104px ${font}`;
  ctx.fillText(`Lv ${isi.level}`, W / 2, 1010);
  ctx.fillStyle = "#4A4458";
  ctx.font = `400 40px ${font}`;
  ctx.fillText(isi.gelar, W / 2, 1066);

  const chip = [isi.diterangi ? `${isi.diterangi} tempat diterangi` : `${isi.xp} XP`, `${isi.lencana} lencana`];
  ctx.font = `600 32px ${font}`;
  const lebar = chip.map((t) => ctx.measureText(t).width + 64);
  let x = W / 2 - (lebar[0] + lebar[1] + 24) / 2;
  chip.forEach((t, i) => {
    ctx.fillStyle = "#FFFFFF";
    kotakBulat(ctx, x, 1100, lebar[i], 72, 36);
    ctx.fillStyle = "#211B2E";
    ctx.fillText(t, x + lebar[i] / 2, 1147);
    x += lebar[i] + 24;
  });

  ctx.fillStyle = "#211B2E";
  ctx.font = `600 38px ${font}`;
  ctx.fillText(isi.ajakan, W / 2, 1236);
  ctx.fillStyle = "#7C7689";
  ctx.font = `400 28px ${font}`;
  ctx.fillText(`${isi.sekolah} · #SekolahPROTEKSI`, W / 2, 1290);

  return new Promise((ok) => kanvas.toBlob(ok, "image/png"));
}

function simpan(blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sekolah-proteksi.png";
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 2000);
}

const APP = [
  { id: "whatsapp", label: "WhatsApp", Ikon: IkonWhatsApp },
  { id: "instagram", label: "Instagram", Ikon: IkonInstagram },
  { id: "tiktok", label: "TikTok", Ikon: IkonTiktok },
];

/** Lembar bagikan: pratinjau poster dan tombol ke tiap aplikasi. */
export function LembarBagikan({ state, onTutup, onToast }) {
  const avatar = useRef(null);
  const blob = useRef(null);
  const [url, setUrl] = useState(null);
  const [gagal, setGagal] = useState(false);
  const isi = isiPoster(state);

  useEffect(() => {
    let batal = false;
    let dibuat = null;
    const svg = avatar.current?.querySelector("svg");
    if (!svg) return undefined;
    buatPoster(svg, isi)
      .then((b) => {
        if (batal || !b) return;
        blob.current = b;
        dibuat = URL.createObjectURL(b);
        setUrl(dibuat);
      })
      .catch(() => !batal && setGagal(true));
    return () => {
      batal = true;
      if (dibuat) URL.revokeObjectURL(dibuat);
    };
    // Poster dibuat sekali saat lembar dibuka.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function bagikan(app) {
    const b = blob.current;
    if (!b) return;
    const berkas = new File([b], "sekolah-proteksi.png", { type: "image/png" });
    if (navigator.canShare?.({ files: [berkas] })) {
      try {
        await navigator.share({ files: [berkas], text: isi.caption });
        return;
      } catch (e) {
        if (e?.name === "AbortError") return;
      }
    }
    if (app === "whatsapp") {
      window.open(`https://wa.me/?text=${encodeURIComponent(isi.caption)}`, "_blank", "noopener");
      simpan(b);
      onToast("Poster tersimpan. Lampirkan di chat WhatsApp.");
    } else if (app === "simpan") {
      simpan(b);
      onToast("Poster tersimpan di galeri unduhan.");
    } else {
      simpan(b);
      onToast(`Poster tersimpan. Buka ${app === "instagram" ? "Instagram" : "TikTok"}, lalu unggah dari galeri.`);
    }
  }

  return (
    <div className="gp-lapis" onClick={onTutup}>
      <section className="gp-laci tengah" role="dialog" aria-modal="true" aria-label="Bagikan pencapaian" onClick={(e) => e.stopPropagation()}>
        <span className="gp-pegangan" aria-hidden="true" />
        <h2 className="gp-judulkartu">Bagikan pencapaianmu</h2>
        <div className="gp-poster">
          {url ? <img src={url} alt={`Poster Sekolah PROTEKSI: ${isi.karakter.nama} level ${isi.level}, ${isi.gelar}`} /> : <span className="gp-ket">{gagal ? "Poster gagal dibuat. Tutup lalu coba lagi." : "Menyiapkan poster..."}</span>}
        </div>
        <p className="gp-ket tengah">Tanpa nama asli dan nama sekolah. Lencana Lapor Aman tidak ikut.</p>
        <div ref={avatar} className="gp-avatarposter" aria-hidden="true">
          <Penjaga id={isi.karakter.id} tingkat={isi.wujud} ukuran={200} ekspresi="senang" />
        </div>
        <div className="gp-lacikaki">
          <div className="gp-bagikanbaris">
            {APP.map((a) => (
              <button key={a.id} type="button" className={`gp-bagikan ${a.id}`} disabled={!url} onClick={() => bagikan(a.id)}>
                <span className="gp-bagikanikon">
                  <a.Ikon />
                </span>
                {a.label}
              </button>
            ))}
            <button type="button" className="gp-bagikan simpan" disabled={!url} onClick={() => bagikan("simpan")}>
              <span className="gp-bagikanikon">
                <Ikon nama="unduh" size={24} />
              </span>
              Simpan
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}

function IkonWhatsApp() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M12 3.6a8.4 8.4 0 0 0-7.2 12.7L3.6 20.4l4.2-1.1A8.4 8.4 0 1 0 12 3.6z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
      <path
        d="M9.2 8.3c.2-.4.4-.4.6-.4h.5c.2 0 .3.1.4.3l.6 1.4c.1.2 0 .4-.1.5l-.4.5c-.1.1-.1.3 0 .4a5.3 5.3 0 0 0 2.4 2.1c.2.1.3.1.4 0l.6-.7c.1-.2.3-.2.5-.1l1.4.7c.2.1.3.2.3.4 0 .4-.2 1-.6 1.3-.5.4-1.2.5-1.9.3a8.3 8.3 0 0 1-4.5-3.9c-.4-.9-.4-1.7.2-2.2z"
        fill="currentColor"
      />
    </svg>
  );
}

function IkonInstagram() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <rect x="4" y="4" width="16" height="16" rx="5" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="3.8" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="16.6" cy="7.4" r="1.1" fill="currentColor" />
    </svg>
  );
}

function IkonTiktok() {
  return (
    <svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true">
      <path d="M14 4v10a3.6 3.6 0 1 1-3.6-3.6" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M14 4c.4 2.3 2 3.8 4.3 4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}
