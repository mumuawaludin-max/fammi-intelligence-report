/**
 * Ilustrasi aplikasi keluarga, digambar dengan SVG sendiri memakai palet prototipe. Semuanya hiasan
 * (aria-hidden); maknanya selalu ada di teks layar.
 */

const UNGU = "#4F1DB8";
const UNGU_TUA = "#2E1A78";
const UNGU_MUDA = "#C9BCF5";
const JINGGA = "#FF8A00";
const KUNING = "#FFD66B";
const ARAH = ["#E5484D", "#2F7BE5", "#2E9E5B", "#7C4DDB", "#F2871C", "#D9A406"];

const titik = (cx, cy, r, i, n) => {
  const a = ((-90 + (360 / n) * i) * Math.PI) / 180;
  return `${cx + r * Math.cos(a)},${cy + r * Math.sin(a)}`;
};
const segi = (cx, cy, daftar) => daftar.map((r, i) => titik(cx, cy, r, i, daftar.length)).join(" ");

/** Roda enam arah minat dengan anak di tengahnya. */
export function IlusRoda({ ukuran = 220 }) {
  return (
    <svg width={ukuran} height={ukuran} viewBox="0 0 220 220" aria-hidden="true">
      <circle cx="110" cy="110" r="104" fill="#fff" opacity="0.55" />
      {ARAH.map((warna, i) => {
        const a1 = ((-120 + i * 60) * Math.PI) / 180;
        const a2 = ((-60 + i * 60) * Math.PI) / 180;
        const p = (r, a) => `${110 + r * Math.cos(a)} ${110 + r * Math.sin(a)}`;
        return (
          <path
            key={warna}
            d={`M ${p(46, a1)} L ${p(92, a1)} A 92 92 0 0 1 ${p(92, a2)} L ${p(46, a2)} A 46 46 0 0 0 ${p(46, a1)} Z`}
            fill={warna}
            stroke="#fff"
            strokeWidth="5"
            strokeLinejoin="round"
            className="ilus-kelopak"
            style={{ animationDelay: `${i * 0.07}s` }}
          />
        );
      })}
      <circle cx="110" cy="110" r="36" fill="#fff" />
      <circle cx="110" cy="101" r="11" fill={UNGU} />
      <path d="M90 128c2-12 10-17 20-17s18 5 20 17z" fill={UNGU} />
    </svg>
  );
}

/** Dua sudut pandang: dua bidang jaring yang bertumpuk. */
export function IlusDuaSisi() {
  return (
    <svg width="240" height="210" viewBox="0 0 240 210" aria-hidden="true">
      <circle cx="120" cy="105" r="98" fill="#fff" opacity="0.6" />
      {[86, 58, 30].map((r) => (
        <polygon key={r} points={segi(120, 105, [r, r, r, r, r, r])} fill="none" stroke={UNGU_MUDA} strokeWidth="1.5" />
      ))}
      <polygon className="ilus-bidang" points={segi(120, 105, [40, 66, 54, 80, 48, 42])} fill={JINGGA} fillOpacity="0.22" stroke={JINGGA} strokeWidth="3" strokeLinejoin="round" />
      <polygon className="ilus-bidang" style={{ animationDelay: "0.15s" }} points={segi(120, 105, [42, 70, 82, 52, 36, 32])} fill={UNGU} fillOpacity="0.2" stroke={UNGU} strokeWidth="3" strokeLinejoin="round" />
      <g transform="translate(26 150)">
        <circle cx="20" cy="20" r="20" fill={UNGU} />
        <circle cx="20" cy="15" r="6" fill="#fff" />
        <path d="M9 31c1-7 5-10 11-10s10 3 11 10z" fill="#fff" />
      </g>
      <g transform="translate(174 20)">
        <circle cx="20" cy="20" r="20" fill={JINGGA} />
        <circle cx="20" cy="15" r="6" fill="#fff" />
        <path d="M9 31c1-7 5-10 11-10s10 3 11 10z" fill="#fff" />
      </g>
    </svg>
  );
}

/** Misi: jalur berkelok dengan titik singgah dan bintang di ujungnya. */
export function IlusMisi() {
  return (
    <svg width="240" height="210" viewBox="0 0 240 210" aria-hidden="true">
      <circle cx="120" cy="105" r="98" fill="#fff" opacity="0.6" />
      <path className="ilus-jalur" d="M40 170c40 0 46-40 80-40s30-46 78-58" fill="none" stroke={UNGU_MUDA} strokeWidth="14" strokeLinecap="round" />
      <path className="ilus-jalur" d="M40 170c40 0 46-40 80-40s30-46 78-58" fill="none" stroke={UNGU} strokeWidth="4" strokeLinecap="round" strokeDasharray="2 12" />
      {[[40, 170, "#2F7BE5"], [120, 130, "#2E9E5B"], [166, 100, JINGGA]].map(([x, y, warna], i) => (
        <g key={warna} className="ilus-kelopak" style={{ animationDelay: `${0.2 + i * 0.12}s` }}>
          <circle cx={x} cy={y} r="15" fill={warna} stroke="#fff" strokeWidth="4" />
          <path d={`M${x - 6} ${y}l4 4 8-8`} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      ))}
      <g className="ilus-kelopak" style={{ animationDelay: "0.6s" }}>
        <circle cx="198" cy="72" r="24" fill={KUNING} stroke="#fff" strokeWidth="4" />
        <path d="M198 58l4.3 8.8 9.7 1.4-7 6.8 1.7 9.6-8.7-4.6-8.7 4.6 1.7-9.6-7-6.8 9.7-1.4z" fill={UNGU_TUA} />
      </g>
    </svg>
  );
}

/** Bertumbuh: tumpukan karya dan garis naik. */
export function IlusTumbuh() {
  return (
    <svg width="240" height="210" viewBox="0 0 240 210" aria-hidden="true">
      <circle cx="120" cy="105" r="98" fill="#fff" opacity="0.6" />
      <rect x="54" y="62" width="104" height="124" rx="14" fill={UNGU_MUDA} transform="rotate(-8 106 124)" />
      <rect x="66" y="52" width="104" height="124" rx="14" fill="#fff" stroke={UNGU} strokeWidth="3" />
      <rect x="80" y="68" width="76" height="46" rx="8" fill="#EAF3FF" />
      <path d="M88 104l16-18 12 12 10-10 22 16z" fill="#2F7BE5" opacity="0.7" />
      <circle cx="142" cy="80" r="6" fill={KUNING} />
      <rect x="80" y="124" width="56" height="7" rx="3.5" fill={UNGU_MUDA} />
      <rect x="80" y="138" width="76" height="7" rx="3.5" fill="#ECE6FD" />
      <rect x="80" y="152" width="40" height="7" rx="3.5" fill="#ECE6FD" />
      <g className="ilus-kelopak" style={{ animationDelay: "0.3s" }}>
        <circle cx="186" cy="62" r="26" fill="#2E9E5B" stroke="#fff" strokeWidth="4" />
        <path d="M174 70l8-9 6 5 9-11" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M190 54h8v8" fill="none" stroke="#fff" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
      </g>
    </svg>
  );
}

// Angka semu yang tetap, supaya pola kotak sama tiap dibuka.
function pola(n, benih) {
  let x = benih;
  return Array.from({ length: n * n }, () => {
    x = (x * 1103515245 + 12345) % 2147483648;
    return x % 100 < 48;
  });
}

/**
 * Gambar mirip kode QR untuk layar pembayaran. Polanya acak tetap dan bukan kode yang bisa dipindai:
 * pembayaran di prototipe ini hanya simulasi.
 */
export function PolaQr({ ukuran = 190 }) {
  const n = 25;
  const sel = pola(n, 2611);
  const sudut = (bx, by) => bx < 8 && by < 8 || bx > n - 9 && by < 8 || bx < 8 && by > n - 9;
  const penanda = [[0, 0], [n - 7, 0], [0, n - 7]];
  return (
    <svg width={ukuran} height={ukuran} viewBox={`-1 -1 ${n + 2} ${n + 2}`} role="img" aria-label="Kode pembayaran simulasi">
      <rect x="-1" y="-1" width={n + 2} height={n + 2} fill="#fff" />
      {sel.map((isi, i) => {
        const x = i % n;
        const y = Math.floor(i / n);
        return isi && !sudut(x, y) ? <rect key={i} x={x} y={y} width="1" height="1" fill="#17151F" /> : null;
      })}
      {penanda.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x} y={y} width="7" height="7" rx="1.4" fill="#17151F" />
          <rect x={x + 1} y={y + 1} width="5" height="5" rx="0.8" fill="#fff" />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.5" fill={UNGU} />
        </g>
      ))}
      <rect x={n / 2 - 3} y={n / 2 - 3} width="6" height="6" rx="1.4" fill="#fff" />
      <rect x={n / 2 - 2} y={n / 2 - 2} width="4" height="4" rx="1" fill={UNGU} />
    </svg>
  );
}
