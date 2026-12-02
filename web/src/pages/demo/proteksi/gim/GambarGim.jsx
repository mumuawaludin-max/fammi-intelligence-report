import { useId } from "react";

/**
 * Gambar datar gim Sekolah Proteksi: perisai empat tingkat (bentuk logo Sekolah Proteksi), enam
 * penjaga, bayangan rasa takut, dan petak bangunan di denah. SVG sendiri, warna dari token --gp-*
 * dan --sp-* di gim.module.css, tanpa gradien. Cahaya dibuat dari lingkaran dan sinar polos.
 */

const LUAR = "M0,-40 L34,-27 L31,14 Q24,36 0,46 Q-24,36 -31,14 L-34,-27 Z";
const KANAN = "M0,-40 L34,-27 L31,14 Q24,36 0,46 Z";
const DALAM = "M0,-30 L24,-21 L22,10 Q17,27 0,34 Q-17,27 -22,10 L-24,-21 Z";

/** Warna utama tiap penjaga (juga warna lambang di Perisai Berlambang). */
const WARNA_PENJAGA = {
  rangkul: "var(--gp-jingga)",
  teduh: "var(--gp-biru)",
  lincah: "var(--gp-hijau)",
  siaga: "var(--gp-coklat)",
  sigap: "var(--gp-abu)",
  gema: "var(--gp-ungu)",
};

/**
 * Perisai. `tingkat` 0 = belum ada (bentuk pucat), 1 Standar, 2 Berbingkai, 3 Berlambang, 4 Bercahaya.
 * `penjaga` menentukan warna lambang. `bintang` hanya untuk perisai besar Sekolah Proteksi.
 */
export function Perisai({ tingkat = 1, penjaga, ukuran = 48, bintang = 0, label, className }) {
  const lambang = WARNA_PENJAGA[penjaga] || "var(--gp-jingga, #f08a3c)";
  return (
    <svg
      viewBox="-56 -56 112 112"
      width={ukuran}
      height={ukuran}
      className={className}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
    >
      {tingkat >= 4 && (
        <g className="gp-sinar">
          <circle r="54" fill="var(--gp-emas-tipis, #fff4d6)" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((sudut) => (
            <rect key={sudut} x="-2.5" y="-55" width="5" height="11" rx="2.5" fill="var(--gp-emas, #ffc83d)" transform={`rotate(${sudut})`} />
          ))}
        </g>
      )}
      {tingkat === 0 ? (
        <path d={LUAR} fill="var(--gp-kabut-tua, #b8b4c1)" opacity="0.55" />
      ) : (
        <>
          <path d={LUAR} fill="var(--gp-emas, #ffc83d)" />
          <path d={KANAN} fill="var(--gp-emas-tua, #f5a30f)" />
        </>
      )}
      {tingkat >= 2 && <path d={DALAM} fill="none" stroke="var(--sp-putih, #ffffff)" strokeWidth="5" strokeLinejoin="round" />}
      {tingkat >= 3 && (
        <g>
          <circle r="11" cy="2" fill={lambang} />
          <path d="M-5 3 Q0 8 5 3" stroke="var(--sp-putih, #ffffff)" strokeWidth="2.4" fill="none" strokeLinecap="round" />
        </g>
      )}
      {bintang > 0 &&
        Array.from({ length: bintang }, (_, i) => (
          <path
            key={i}
            transform={`translate(${(i - (bintang - 1) / 2) * 16}, -12) scale(0.55)`}
            d="M0,-11 L3.2,-3.4 L11,-3.4 L4.8,1.6 L7,9.4 L0,4.8 L-7,9.4 L-4.8,1.6 L-11,-3.4 L-3.2,-3.4 Z"
            fill="var(--sp-putih, #ffffff)"
          />
        ))}
    </svg>
  );
}

/** Id unik untuk gradien di dalam satu svg (tanpa titik dua dari useId supaya aman di url()). */
function useUid() {
  return useId().replace(/[^a-zA-Z0-9]/g, "");
}

/**
 * Perisai Sekolah PROTEKSI di ujung peta, banner, dan perayaan. Tiga skin, digambar realistis dengan
 * gradien logam dan cahaya (sengaja, revisi pemilik produk 2026-12-02):
 * - "redup": baja kusam, sekolah belum menyala;
 * - "nyala": emas berkilau dan berpendar, semua tempat terang dan 80% siswa menjalankan misi;
 * - "keluarga": ditambah sayap, mahkota, permata, dan sinar berputar, saat 80% orang tua juga ikut.
 */
export function PerisaiSekolah({ skin = "nyala", ukuran = 64, bintang = 0, label }) {
  const u = useUid();
  const redup = skin === "redup";
  const keluarga = skin === "keluarga";
  const isi = redup ? `url(#${u}b)` : `url(#${u}e)`;
  return (
    <svg viewBox="-80 -80 160 160" width={ukuran} height={ukuran} className={`gp-perisaisekolah s-${skin}`} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : "true"} overflow="visible">
      <defs>
        <linearGradient id={`${u}e`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff6c8" />
          <stop offset="0.3" stopColor="#ffd54f" />
          <stop offset="0.65" stopColor="#f2a516" />
          <stop offset="1" stopColor="#9c5a07" />
        </linearGradient>
        <linearGradient id={`${u}b`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#e9ecf0" />
          <stop offset="0.5" stopColor="#a7aeb7" />
          <stop offset="1" stopColor="#5f666f" />
        </linearGradient>
        <radialGradient id={`${u}c`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ffd75e" stopOpacity="0.7" />
          <stop offset="1" stopColor="#ffd75e" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={`${u}p`} cx="0.35" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#ffb3be" />
          <stop offset="0.45" stopColor="#e0284a" />
          <stop offset="1" stopColor="#7a0a1f" />
        </radialGradient>
        <linearGradient id={`${u}s`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fffbe6" />
          <stop offset="1" stopColor="#f0c24a" />
        </linearGradient>
        <filter id={`${u}f`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="4" />
        </filter>
      </defs>
      <ellipse cx="0" cy="66" rx="40" ry="7" fill="#000000" opacity="0.25" filter={`url(#${u}f)`} />
      {!redup && <circle r="76" fill={`url(#${u}c)`} className="ps-cahaya" />}
      {keluarga && (
        <g className="gp-sinar">
          {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((s) => (
            <rect key={s} x="-3" y="-80" width="6" height="16" rx="3" fill="#ffd54f" opacity="0.85" transform={`rotate(${s})`} />
          ))}
        </g>
      )}
      {keluarga &&
        [-1, 1].map((arah) => (
          <g key={arah} transform={`scale(${arah} 1)`}>
            <g className="ps-sayap">
            {[0, 1, 2, 3].map((i) => (
              <path key={i} d={`M30 ${-24 + i * 14} Q${62 - i * 4} ${-34 + i * 14} ${70 - i * 6} ${-12 + i * 14} Q${52 - i * 3} ${-6 + i * 14} 30 ${-4 + i * 14} Z`} fill={`url(#${u}s)`} stroke="#d9a21f" strokeWidth="1" />
            ))}
            </g>
          </g>
        ))}
      <g transform="scale(1.3)">
        <path d="M0,-40 L34,-27 L31,14 Q24,36 0,46 Q-24,36 -31,14 L-34,-27 Z" fill={isi} />
        <path d="M0,-40 L34,-27 L31,14 Q24,36 0,46 Z" fill="#000000" opacity="0.14" />
        <path d="M0,-31 L25,-21 L23,10 Q17,27 0,35 Q-17,27 -23,10 L-25,-21 Z" fill="none" stroke="#ffffff" strokeOpacity={redup ? 0.35 : 0.6} strokeWidth="2.6" />
        <path d="M-24,-23 L-6,-31" stroke="#ffffff" strokeOpacity="0.85" strokeWidth="3" strokeLinecap="round" />
        <circle r="11" cy="2" fill={keluarga ? `url(#${u}p)` : redup ? "#8b929b" : "#c2410c"} />
        <circle r="3.4" cx="-3.6" cy="-1.6" fill="#ffffff" opacity="0.7" />
        {bintang > 0 &&
          Array.from({ length: bintang }, (_, i) => (
            <path key={i} transform={`translate(${(i - (bintang - 1) / 2) * 14}, -18) scale(0.5)`} d="M0,-11 L3.2,-3.4 L11,-3.4 L4.8,1.6 L7,9.4 L0,4.8 L-7,9.4 L-4.8,1.6 L-11,-3.4 L-3.2,-3.4 Z" fill="#ffffff" />
          ))}
      </g>
      {keluarga && (
        <g transform="translate(0 -60)">
          <path d="M-18 8 L-18 -6 L-9 1 L0 -12 L9 1 L18 -6 L18 8 Z" fill={`url(#${u}e)`} />
          <rect x="-18" y="5" width="36" height="6" rx="3" fill="#b8740b" />
          <circle cx="0" cy="-12" r="3" fill={`url(#${u}p)`} />
        </g>
      )}
    </svg>
  );
}

/** Jeda acak tetap per penjaga supaya mereka tidak bernapas dan berkedip serempak. */
const TUNDA = { rangkul: -0.4, teduh: -1.7, lincah: -0.9, siaga: -2.6, sigap: -1.2, gema: -3.1 };
/** Tiga warna badan tiap penjaga (terang, dasar, bayangan) untuk gradien yang memberi kesan bervolume. */
const WARNA_BADAN = {
  rangkul: ["#ffc996", "#f28b3a", "#c25a14"],
  teduh: ["#c4e0ff", "#6fa8e8", "#3c72b8"],
  lincah: ["#a6e3a0", "#4fae5f", "#277a3a"],
  siaga: ["#f2c87a", "#c98a2e", "#8a5a14"],
  sigap: ["#d4d2da", "#8a8794", "#55525e"],
  gema: ["#d2c2f7", "#9b7ce8", "#6342c2"],
};
/** Puncak kepala tiap penjaga, tempat mahkota wujud bercahaya. */
const PUNCAK = { rangkul: -14, teduh: -17, lincah: -17, siaga: -19, sigap: -24, gema: -16 };

/**
 * Enam penjaga dengan rig sederhana: akar (reaksi lompat), badan (napas), mata (kedip), dan satu
 * bagian khas yang bergerak sendiri (lengan, daun, ekor, lentera, antena, pemukul lonceng).
 * Tingkat 1 = percikan cahaya. Tingkat 2-4 = tiga tahap tumbuh yang terlihat jelas bedanya:
 * 2 wujud kecil (masih bercangkang telur), 3 wujud penuh (syal emas dan lencana perisai),
 * 4 wujud bercahaya (mahkota, aura berputar, dan kilau). `ekspresi` "senang" membuat mata melengkung.
 * `siluet` menggambar tahap yang belum terbuka sebagai bayangan gelap.
 */
export function Penjaga({ id, tingkat = 3, ukuran = 56, label, ekspresi = "biasa", siluet = false }) {
  const u = useUid();
  if (!tingkat) return null;
  const kecil = tingkat === 2;
  const warna = WARNA_BADAN[id] || WARNA_BADAN.rangkul;
  return (
    <svg
      viewBox="-30 -30 60 60"
      width={ukuran}
      height={ukuran}
      className={`gp-penjaga t${tingkat} pj-${id}${siluet ? " pj-siluet" : ""}`}
      style={{ "--tunda": `${TUNDA[id] || 0}s` }}
      role={label ? "img" : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : "true"}
      overflow="visible"
    >
      {tingkat === 1 ? (
        <g className="gp-percik">
          <circle r="7" fill="var(--gp-emas)" />
          {[0, 60, 120, 180, 240, 300].map((s) => (
            <rect key={s} x="-1.5" y="-17" width="3" height="6" rx="1.5" fill="var(--gp-emas)" transform={`rotate(${s})`} />
          ))}
        </g>
      ) : (
        <>
          <defs>
            <radialGradient id={`${u}badan`} cx="0.36" cy="0.3" r="0.75">
              <stop offset="0" stopColor={warna[0]} />
              <stop offset="0.55" stopColor={warna[1]} />
              <stop offset="1" stopColor={warna[2]} />
            </radialGradient>
          </defs>
          {tingkat >= 4 && !siluet && (
            <g className="pj-aura">
              <circle r="29" fill="var(--gp-emas-tipis)" />
              <g className="gp-sinar">
                {[0, 45, 90, 135, 180, 225, 270, 315].map((s) => (
                  <rect key={s} x="-2" y="-30" width="4" height="7" rx="2" fill="var(--gp-emas)" transform={`rotate(${s})`} />
                ))}
              </g>
            </g>
          )}
          <ellipse cx="0" cy="25" rx={kecil ? 10 : 14} ry="2.6" fill="rgba(23, 21, 31, 0.12)" />
          <g transform={kecil ? "translate(0 5) scale(0.8)" : undefined}>
            <g className="pj-akar">
              <g className="pj-badan">
                <WujudPenjaga id={id} senang={ekspresi === "senang"} badan={`url(#${u}badan)`} />
              </g>
              {tingkat >= 3 && <Syal id={id} />}
              {kecil && <Cangkang />}
              {tingkat >= 4 && <Mahkota y={PUNCAK[id] - 5} />}
            </g>
          </g>
          {tingkat >= 4 && !siluet && (
            <g className="pj-kilau">
              {[
                [-22, -14],
                [21, -18],
                [24, 8],
              ].map(([x, y], i) => (
                <path key={i} d="M0 -3.5 L1 -1 L3.5 0 L1 1 L0 3.5 L-1 1 L-3.5 0 L-1 -1 Z" fill="var(--gp-emas-tua)" transform={`translate(${x} ${y})`} style={{ "--i": i }} />
              ))}
            </g>
          )}
        </>
      )}
    </svg>
  );
}

/** Mata bulat dengan titik kilau; saat senang jadi lengkung ke atas. */
function Mata({ x = 5, y = -3, r = 3, warna = "var(--gp-tinta-gelap)", senang = false, latar }) {
  if (senang) {
    return (
      <g>
        {[-x, x].map((cx) => (
          <path key={cx} d={`M${cx - r} ${y + 1} q${r} ${-r * 1.6} ${r * 2} 0`} stroke={warna} strokeWidth="1.8" fill="none" strokeLinecap="round" />
        ))}
      </g>
    );
  }
  return (
    <g className="pj-mata">
      {[-x, x].map((cx) => (
        <g key={cx}>
          {latar && <circle cx={cx} cy={y} r={r + 2.4} fill={latar} />}
          <ellipse cx={cx} cy={y} rx={r * 0.85} ry={r} fill={warna} />
          <circle cx={cx + r * 0.35} cy={y - r * 0.4} r={r * 0.32} fill="#ffffff" />
        </g>
      ))}
    </g>
  );
}

/** Pipi merona dan mulut kecil. */
function Wajah({ y = 4, lebar = 9, senang }) {
  return (
    <>
      <ellipse cx={-lebar} cy={y - 1} rx="2.6" ry="1.6" fill="var(--gp-jingga)" opacity="0.35" />
      <ellipse cx={lebar} cy={y - 1} rx="2.6" ry="1.6" fill="var(--gp-jingga)" opacity="0.35" />
      <path d={senang ? `M-3.5 ${y - 0.5} q3.5 4.5 7 0 Z` : `M-3 ${y} q3 2.6 6 0`} stroke="var(--gp-tinta-gelap)" strokeWidth="1.6" fill={senang ? "var(--gp-tinta-gelap)" : "none"} strokeLinecap="round" strokeLinejoin="round" />
    </>
  );
}

function WujudPenjaga({ id, senang, badan }) {
  switch (id) {
    case "rangkul":
      return (
        <g>
          <path className="pj-lengan kiri" d="M-12 4 q-13 4 -10 16" stroke="var(--gp-jingga)" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path className="pj-lengan kanan" d="M12 4 q13 4 10 16" stroke="var(--gp-jingga)" strokeWidth="5" fill="none" strokeLinecap="round" />
          <circle cy="4" r="16" fill={badan} />
          <ellipse cy="12" rx="9" ry="6" fill="#ffd2a8" />
          <circle cx="-6" cy="-9" r="3" fill="#ffffff" opacity="0.35" />
          <Mata y={0} senang={senang} />
          <Wajah y={6} senang={senang} />
        </g>
      );
    case "teduh":
      return (
        <g>
          <g className="pj-daun">
            <path d="M2 -14 q8 -10 15 -7 q-6 8 -15 7z" fill="var(--gp-hijau)" />
            <path d="M2 -14 q-7 -7 -12 -4 q5 6 12 4z" fill="var(--gp-hijau-tua)" />
          </g>
          <circle cx="-10" cy="6" r="11" fill="var(--gp-biru)" />
          <circle cx="11" cy="7" r="10" fill="var(--gp-biru)" />
          <circle cx="0" cy="0" r="14" fill={badan} />
          <rect x="-20" y="8" width="40" height="11" rx="5.5" fill="var(--gp-biru)" />
          <circle cx="-5" cy="-7" r="3.5" fill="#ffffff" opacity="0.35" />
          <Mata y={2} senang={senang} />
          <Wajah y={8} senang={senang} />
        </g>
      );
    case "lincah":
      return (
        <g>
          <path className="pj-ekor" d="M10 14 q24 -2 13 -30 q-2 16 -15 22z" fill="var(--gp-hijau-tua)" />
          <circle cx="-9" cy="-12" r="4.5" fill="var(--gp-hijau)" />
          <circle cx="9" cy="-12" r="4.5" fill="var(--gp-hijau)" />
          <circle cx="-9" cy="-12" r="2" fill="#bfe0a8" />
          <circle cx="9" cy="-12" r="2" fill="#bfe0a8" />
          <ellipse cy="3" rx="14" ry="15" fill={badan} />
          <ellipse cy="10" rx="8" ry="7" fill="#d8ecc9" />
          <Mata y={-1} senang={senang} />
          <Wajah y={5} senang={senang} />
        </g>
      );
    case "siaga":
      return (
        <g>
          <path d="M-12 -12 l3 -7 l4 6z M12 -12 l-3 -7 l-4 6z" fill="var(--gp-coklat)" />
          <ellipse cy="2" rx="14" ry="17" fill={badan} />
          <ellipse cy="10" rx="8" ry="8" fill="var(--gp-emas-tipis)" />
          <path d="M-14 0 q-6 8 0 14 z M14 0 q6 8 0 14 z" fill="var(--gp-emas-tua)" />
          <Mata x={5.5} y={-3} r={3} senang={senang} latar="var(--gp-emas-tipis)" />
          <path d="M-2 3 L2 3 L0 6.5Z" fill="var(--gp-emas-tua)" />
          <g className="pj-lentera">
            <line x1="17" y1="0" x2="17" y2="5" stroke="var(--gp-abu-tua)" strokeWidth="1.4" />
            <rect x="12.5" y="5" width="9" height="11" rx="2.5" fill="var(--gp-emas)" />
            <circle cx="17" cy="10.5" r="2.6" fill="var(--gp-jingga)" />
          </g>
        </g>
      );
    case "sigap":
      return (
        <g>
          <g className="pj-antena">
            <line x1="0" y1="-15" x2="0" y2="-22" stroke="var(--gp-abu-tua)" strokeWidth="2" />
            <circle cx="0" cy="-23" r="3" fill="var(--gp-jingga)" />
          </g>
          <rect x="-17" y="-2" width="7" height="16" rx="3" fill="var(--gp-abu-tua)" />
          <rect x="-14" y="-15" width="28" height="22" rx="7" fill={badan} />
          <rect x="-10" y="-11" width="20" height="12" rx="5" fill="var(--sp-putih)" />
          <Mata x={4.5} y={-5} r={2.6} senang={senang} />
          <rect x="-11" y="8" width="22" height="13" rx="5" fill="var(--gp-abu-tua)" />
          <circle cx="0" cy="14" r="2.4" fill="var(--gp-emas)" />
          <path d={senang ? "M-3 -1 q3 3 6 0" : "M-2.5 -1 h5"} stroke="var(--gp-tinta-gelap)" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        </g>
      );
    case "gema":
      return (
        <g>
          <circle cx="0" cy="-15" r="3" fill="var(--sp-ungu)" />
          <path d="M-14 11 q0 -26 14 -26 q14 0 14 26 z" fill={badan} />
          <path d="M-8 -6 q2 -6 7 -7" stroke="#ffffff" strokeWidth="2" opacity="0.4" fill="none" strokeLinecap="round" />
          <rect x="-17" y="10" width="34" height="5.5" rx="2.75" fill="var(--sp-ungu)" />
          <g className="pj-pemukul">
            <circle cx="0" cy="19" r="3.6" fill="var(--sp-ungu)" />
          </g>
          <Mata x={4.5} y={-1} r={2.8} warna="var(--sp-putih)" senang={senang} />
        </g>
      );
    default:
      return null;
  }
}

/** Cangkang telur di kaki wujud kecil: tanda masih baru menetas. */
function Cangkang() {
  return (
    <g>
      <path d="M-15 24 L-15 15 L-10 19 L-5 13 L0 19 L5 13 L10 19 L15 15 L15 24 Q0 31 -15 24Z" fill="#fbf5e6" />
      <path d="M15 15 L15 24 Q8 28 2 28 L10 19 Z" fill="#efe4cc" />
    </g>
  );
}

/** Syal emas dan lencana perisai kecil di dada: wujud penuh. */
function Syal({ id }) {
  const y = id === "sigap" ? 7 : id === "gema" ? 8 : 9;
  return (
    <g>
      <path d={`M-11 ${y} q11 5 22 0 l-1 4 q-10 5 -20 0 z`} fill="var(--gp-emas-tua)" />
      <path d={`M6 ${y + 3} l3 8 l-5 -1 z`} fill="var(--gp-emas-tua)" />
      <path d={`M0 ${y + 4} l4 1.6 l-0.4 4 q-1.2 3 -3.6 4 q-2.4 -1 -3.6 -4 l-0.4 -4 z`} fill="var(--gp-emas)" />
    </g>
  );
}

/** Mahkota kecil: wujud bercahaya. */
function Mahkota({ y }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M-8 3 L-8 -4 L-4 -1 L0 -6 L4 -1 L8 -4 L8 3 Z" fill="var(--gp-emas)" />
      <rect x="-8" y="1" width="16" height="3" rx="1.5" fill="var(--gp-emas-tua)" />
      <circle cx="0" cy="-6" r="1.4" fill="var(--gp-jingga)" />
    </g>
  );
}

/** Bayangan rasa takut: bentuk gelap sederhana dengan mata kecil, lebih kesepian daripada seram. */
export function Bayangan({ id, ukuran = 40, kecil = false }) {
  return (
    <svg viewBox="-24 -30 48 54" width={ukuran} height={ukuran} className={`gp-bayangan${kecil ? " kecil" : ""}`} aria-hidden="true">
      <path d="M-15 22 Q-17 -24 0 -24 Q17 -24 15 22 Q8 16 0 22 Q-8 16 -15 22 Z" fill="var(--gp-bayangan)" />
      <circle cx="-5" cy="-8" r="2.4" fill="var(--sp-putih)" />
      <circle cx="5" cy="-8" r="2.4" fill="var(--sp-putih)" />
      {id === "bungkam" && <rect x="-1.5" y="-4" width="3" height="11" rx="1.5" fill="var(--gp-kabut)" />}
      {id === "sepi" && <path d="M-4 2 q4 -3 8 0" stroke="var(--gp-kabut)" strokeWidth="1.6" fill="none" strokeLinecap="round" />}
    </svg>
  );
}

/** Warna atap gedung sekolah di daftar sekolah sekitar. */
const ATAP = {
  kita: "var(--sp-ungu)",
  cendekia: "var(--gp-biru)",
  bina: "var(--gp-hijau)",
  mutiara: "var(--gp-jingga)",
};

/**
 * Gambar satu tempat rawan di peta sekolah (64 x 48): gerbang, lapangan, kantin, lorong, toilet,
 * tangga, ruang kelas, grup kelas, dan area jemputan. Abu-abu pucat selama masih berkabut.
 */
export function GambarTempat({ id, terang, lebar = 56 }) {
  return (
    <svg viewBox="0 0 64 48" width={lebar} height={(lebar * 48) / 64} aria-hidden="true" className="gp-tempatgambar">
      <IsiTempat id={id} terang={terang} />
    </svg>
  );
}

/** Isi gambar tempat (kanvas 64 x 48) tanpa pembungkus svg, supaya bisa dipakai sebagai latar adegan. */
export function IsiTempat({ id, terang }) {
  const w = (warna) => (terang ? warna : "var(--gp-kabut-tua)");
  const muda = terang ? "var(--sp-putih)" : "var(--gp-kabut)";
  const emas = w("var(--gp-emas)");
  let isi;
  switch (id) {
    case "gerbang":
      isi = (
        <>
          <rect x="10" y="12" width="9" height="32" rx="2" fill={w("var(--gp-coklat)")} />
          <rect x="45" y="12" width="9" height="32" rx="2" fill={w("var(--gp-coklat)")} />
          <path d="M14 14 Q32 2 50 14" fill="none" stroke={w("var(--gp-coklat)")} strokeWidth="4" strokeLinecap="round" />
          {[24, 30, 36, 42].map((x) => (
            <rect key={x} x={x - 1.5} y="20" width="3" height="24" rx="1.5" fill={w("var(--gp-abu)")} />
          ))}
          <circle cx="32" cy="10" r="3" fill={emas} />
        </>
      );
      break;
    case "jemputan":
      isi = (
        <>
          <rect x="8" y="14" width="34" height="5" rx="2.5" fill={w("var(--gp-biru)")} />
          <rect x="10" y="19" width="3" height="25" fill={w("var(--gp-abu)")} />
          <rect x="37" y="19" width="3" height="25" fill={w("var(--gp-abu)")} />
          <rect x="14" y="32" width="22" height="4" rx="2" fill={w("var(--gp-coklat)")} />
          <rect x="48" y="8" width="3" height="36" fill={w("var(--gp-abu)")} />
          <circle cx="49.5" cy="10" r="7" fill={w("var(--gp-jingga)")} />
          <rect x="46" y="9" width="7" height="2" rx="1" fill={muda} />
        </>
      );
      break;
    case "lapangan":
      isi = (
        <>
          <rect x="4" y="10" width="56" height="34" rx="6" fill={w("var(--gp-hijau)")} />
          <rect x="31" y="10" width="2" height="34" fill={muda} />
          <circle cx="32" cy="27" r="7" fill="none" stroke={muda} strokeWidth="2" />
          <rect x="4" y="21" width="6" height="12" fill="none" stroke={muda} strokeWidth="2" />
          <rect x="54" y="21" width="6" height="12" fill="none" stroke={muda} strokeWidth="2" />
        </>
      );
      break;
    case "kantin":
      isi = (
        <>
          <rect x="8" y="22" width="48" height="6" rx="3" fill={w("var(--gp-meja)")} />
          <rect x="14" y="28" width="3" height="16" fill={w("var(--gp-meja)")} />
          <rect x="47" y="28" width="3" height="16" fill={w("var(--gp-meja)")} />
          <path d="M22 22 Q27 12 32 22 Z" fill={w("var(--gp-jingga)")} />
          <rect x="38" y="14" width="7" height="8" rx="2" fill={w("var(--gp-biru)")} />
          <rect x="4" y="36" width="10" height="4" rx="2" fill={w("var(--gp-abu)")} />
          <rect x="50" y="36" width="10" height="4" rx="2" fill={w("var(--gp-abu)")} />
        </>
      );
      break;
    case "lorong":
      isi = (
        <>
          <path d="M4 4 L60 4 L44 20 L20 20 Z" fill={w("var(--gp-abu-lembut)")} />
          <path d="M4 44 L60 44 L44 28 L20 28 Z" fill={w("var(--gp-lantai)")} />
          <path d="M4 4 L20 20 L20 28 L4 44 Z" fill={w("var(--sp-ungu-bar)")} />
          <path d="M60 4 L44 20 L44 28 L60 44 Z" fill={w("var(--sp-ungu-batang)")} />
          <rect x="20" y="20" width="24" height="8" fill={muda} />
          <rect x="8" y="18" width="6" height="14" rx="1" fill={muda} />
          <rect x="50" y="18" width="6" height="14" rx="1" fill={muda} />
        </>
      );
      break;
    case "toilet":
      isi = (
        <>
          <rect x="18" y="6" width="28" height="38" rx="3" fill={w("var(--gp-biru)")} />
          <rect x="22" y="10" width="20" height="30" rx="2" fill={muda} />
          <circle cx="38" cy="26" r="2" fill={w("var(--gp-abu-tua)")} />
          <circle cx="32" cy="17" r="5" fill={w("var(--gp-biru)")} />
          <rect x="29.5" y="15.5" width="5" height="3" rx="1.5" fill={muda} />
        </>
      );
      break;
    case "tangga":
      isi = (
        <>
          <path d="M6 44 L6 36 L18 36 L18 28 L30 28 L30 20 L42 20 L42 12 L58 12 L58 44 Z" fill={w("var(--gp-coklat)")} />
          <path d="M6 36 L18 36 M18 28 L30 28 M30 20 L42 20 M42 12 L58 12" stroke={muda} strokeWidth="2" />
          <rect x="52" y="4" width="3" height="10" fill={w("var(--gp-abu)")} />
          <circle cx="53.5" cy="4" r="3" fill={emas} />
        </>
      );
      break;
    case "kelas":
      isi = (
        <>
          <rect x="10" y="4" width="44" height="22" rx="3" fill={w("var(--gp-hijau-tua)")} />
          <path d="M16 12 L28 12 M16 18 L36 18" stroke={muda} strokeWidth="2" strokeLinecap="round" />
          <rect x="6" y="32" width="22" height="5" rx="2.5" fill={w("var(--gp-meja)")} />
          <rect x="36" y="32" width="22" height="5" rx="2.5" fill={w("var(--gp-meja)")} />
          <rect x="10" y="37" width="3" height="8" fill={w("var(--gp-meja)")} />
          <rect x="21" y="37" width="3" height="8" fill={w("var(--gp-meja)")} />
          <rect x="40" y="37" width="3" height="8" fill={w("var(--gp-meja)")} />
          <rect x="51" y="37" width="3" height="8" fill={w("var(--gp-meja)")} />
        </>
      );
      break;
    case "grup":
      isi = (
        <>
          <rect x="20" y="2" width="24" height="44" rx="5" fill={w("var(--gp-abu-tua)")} />
          <rect x="23" y="7" width="18" height="33" rx="2" fill={muda} />
          <rect x="25" y="11" width="11" height="6" rx="3" fill={w("var(--gp-abu-lembut)")} />
          <rect x="28" y="20" width="11" height="6" rx="3" fill={w("var(--sp-ungu-bar)")} />
          <rect x="25" y="29" width="9" height="6" rx="3" fill={w("var(--gp-abu-lembut)")} />
          <circle cx="50" cy="10" r="5" fill={w("var(--sp-merah)")} />
        </>
      );
      break;
    default:
      isi = null;
  }
  return <g>{isi}</g>;
}

/**
 * Placeholder gambar netral (abu-abu dengan ikon gambar) untuk foto tokoh, sampul misi, dan video,
 * sampai aset ilustrasi sungguhan siap. `putar` menambahkan tombol putar dan `durasi` untuk video.
 */
export function GambarNetral({ label, putar = false, durasi, className = "" }) {
  return (
    <span className={`gp-gambar ${className}`} role="img" aria-label={label}>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="9" cy="10" r="1.8" fill="currentColor" />
        <path d="M4 17 L10 12 L14 15 L17 13 L20 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" />
      </svg>
      {putar && (
        <span className="gp-putar" aria-hidden="true">
          <svg viewBox="0 0 24 24" width="20" height="20">
            <path d="M8 5 L19 12 L8 19 Z" fill="currentColor" />
          </svg>
        </span>
      )}
      {durasi && <span className="gp-durasi">{durasi}</span>}
    </span>
  );
}

/** Gambar satu bangunan: atap, badan, jendela. Berkabut (pucat) bila belum berperisai. */
export function GedungKecil({ id, tingkat, lebar = 84 }) {
  const terang = tingkat >= 1;
  const atap = terang ? ATAP[id] || "var(--sp-ungu)" : "var(--gp-kabut-tua)";
  const jendela = terang ? "var(--gp-emas)" : "var(--gp-kabut-tua)";
  return (
    <svg viewBox="0 0 84 54" width={lebar} height={(lebar * 54) / 84} aria-hidden="true" className="gp-gedung">
      <rect x="10" y="20" width="64" height="32" rx="3" fill={terang ? "var(--sp-putih)" : "var(--gp-kabut)"} />
      <polygon points="4,22 42,4 80,22" fill={atap} />
      {[20, 38, 56].map((x) => (
        <rect key={x} x={x} y="28" width="9" height="9" rx="1.5" fill={jendela} />
      ))}
      <rect x="37" y="40" width="10" height="12" rx="1.5" fill={atap} />
    </svg>
  );
}

/** Lapisan kabut bergerak pelan di atas bangunan yang belum berperisai. */
export function Kabut({ tebal = 1 }) {
  return (
    <span className="gp-kabut" style={{ opacity: tebal }} aria-hidden="true">
      <i />
      <i />
      <i />
    </span>
  );
}
