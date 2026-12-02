/**
 * Latar realistis tiap tempat rawan untuk bengkel tempa (kanvas 360 x 300, lantai mulai y 210):
 * ruangan dengan dinding bercahaya, jendela yang menjatuhkan sinar, lantai berperspektif, dan
 * benda khas tempat itu (konter kantin, loker lorong, bilik toilet, papan tulis, lapangan, gerbang,
 * tangga, kamar malam untuk grup kelas). Gradien dan blur dari GimDefs (url(#gpr-...)).
 */

function Lantai({ warna }) {
  return (
    <g>
      <rect y="204" width="360" height="8" fill="#000000" opacity="0.16" />
      <rect y="210" width="360" height="90" fill={warna} />
      {[-200, -120, -40, 40, 120, 200, 280, 360, 440, 520].map((x) => (
        <line key={x} x1="180" y1="150" x2={x} y2="300" stroke="#000000" strokeOpacity="0.07" strokeWidth="1.5" clipPath="url(#gpr-potonglantai)" />
      ))}
      {[232, 258, 290].map((y) => (
        <line key={y} x1="0" y1={y} x2="360" y2={y} stroke="#000000" strokeOpacity="0.06" strokeWidth="1.5" />
      ))}
      <rect y="210" width="360" height="90" fill="url(#gpr-lantai-bayang)" />
    </g>
  );
}

function Dinding({ warna, plafon }) {
  return (
    <g>
      <rect width="360" height="210" fill={warna} />
      <rect width="360" height="22" fill={plafon} />
      <rect y="22" width="360" height="4" fill="#000000" opacity="0.12" />
      <rect width="360" height="210" fill="url(#gpr-dinding-bayang)" />
    </g>
  );
}

function Jendela({ x, y, l = 70, t = 74, malam = false }) {
  return (
    <g>
      {!malam && <polygon points={`${x},${y + t} ${x + l},${y + t} ${x + l + 60},210 ${x + 10},210`} fill="url(#gpr-sinar-jendela)" opacity="0.7" />}
      <rect x={x - 5} y={y - 5} width={l + 10} height={t + 10} rx="4" fill="#f4efe6" />
      <rect x={x} y={y} width={l} height={t} rx="2" fill={malam ? "#1f2a52" : "url(#gpr-kaca)"} />
      {malam && <circle cx={x + l * 0.7} cy={y + t * 0.3} r="8" fill="#fff4c4" filter="url(#gpr-pijar)" />}
      <rect x={x + l / 2 - 2} y={y} width="4" height={t} fill="#f4efe6" />
      <rect x={x} y={y + t / 2 - 2} width={l} height="4" fill="#f4efe6" />
      <rect x={x - 8} y={y + t + 4} width={l + 16} height="6" rx="2" fill="#e2d9cb" />
    </g>
  );
}

function Lampu({ x }) {
  return (
    <g>
      <line x1={x} y1="22" x2={x} y2="46" stroke="#3a3530" strokeWidth="1.5" />
      <ellipse cx={x} cy="58" rx="26" ry="16" fill="#ffd77a" opacity="0.35" filter="url(#gpr-blur)" />
      <path d={`M${x - 12} 56 Q${x} 40 ${x + 12} 56 Z`} fill="#2f2b28" />
      <ellipse cx={x} cy="57" rx="7" ry="3" fill="#fff2c2" />
    </g>
  );
}

function Pohon({ x, y, r }) {
  return (
    <g>
      <ellipse cx={x + 6} cy={y + r * 0.95} rx={r * 0.9} ry={r * 0.25} fill="#000000" opacity="0.15" filter="url(#gpr-blur-lembut)" />
      <rect x={x - 3} y={y + r * 0.3} width="6" height={r * 0.8} fill="#6b4a2b" />
      <circle cx={x} cy={y} r={r} fill="url(#gpr-pohon)" />
    </g>
  );
}

function Kantin() {
  return (
    <g>
      <Dinding warna="#c98a5a" plafon="#ead1ad" />
      <Jendela x={30} y={50} />
      <Lampu x={150} />
      <Lampu x={250} />
      <rect x="222" y="44" width="112" height="64" rx="4" fill="#2d2a27" />
      <rect x="226" y="48" width="104" height="56" rx="2" fill="#3a3632" />
      {[60, 72, 84, 96].map((y) => (
        <line key={y} x1="234" y1={y} x2={y % 24 ? 300 : 318} y2={y} stroke="#f6e7c8" strokeOpacity="0.7" strokeWidth="2" strokeLinecap="round" />
      ))}
      <rect x="200" y="148" width="160" height="62" fill="url(#gpr-kayu)" />
      <rect x="196" y="142" width="164" height="9" rx="2" fill="url(#gpr-baja)" />
      {[222, 262, 302].map((x) => (
        <g key={x}>
          <ellipse cx={x} cy="141" rx="13" ry="4" fill="#f4f1ea" />
          <path d={`M${x - 11} 140 Q${x} 128 ${x + 11} 140 Z`} fill="#f0a64a" />
        </g>
      ))}
      <Lantai warna="#8d7a66" />
    </g>
  );
}

function Lorong() {
  return (
    <g>
      <Dinding warna="#b9c4d6" plafon="#e6ebf2" />
      <rect x="24" y="96" width="60" height="114" rx="3" fill="#7a5a3c" />
      <rect x="30" y="102" width="48" height="50" rx="2" fill="#cfe0ef" opacity="0.6" />
      <circle cx="72" cy="160" r="3" fill="#d9c08a" />
      {[0, 1, 2, 3, 4].map((i) => (
        <g key={i}>
          <rect x={112 + i * 49} y="84" width="46" height="124" rx="2" fill="url(#gpr-loker)" />
          {[96, 102, 108].map((y) => (
            <line key={y} x1={122 + i * 49} y1={y} x2={146 + i * 49} y2={y} stroke="#2f4f80" strokeOpacity="0.55" strokeWidth="2" strokeLinecap="round" />
          ))}
          <rect x={148 + i * 49} y="140" width="3" height="16" rx="1.5" fill="#dfe6ee" />
        </g>
      ))}
      <rect x="150" y="30" width="60" height="6" rx="3" fill="#fffbe8" filter="url(#gpr-pijar)" />
      <Lantai warna="#9a948a" />
    </g>
  );
}

function Toilet() {
  return (
    <g>
      <Dinding warna="#cfe3ea" plafon="#eef5f7" />
      {Array.from({ length: 9 }, (_, i) => (
        <line key={`v${i}`} x1={i * 40 + 20} y1="26" x2={i * 40 + 20} y2="206" stroke="#9fbfcb" strokeOpacity="0.5" />
      ))}
      {Array.from({ length: 5 }, (_, i) => (
        <line key={`h${i}`} x1="0" y1={i * 40 + 46} x2="360" y2={i * 40 + 46} stroke="#9fbfcb" strokeOpacity="0.5" />
      ))}
      <rect x="40" y="70" width="80" height="56" rx="6" fill="#dfe9ee" />
      <rect x="44" y="74" width="72" height="48" rx="4" fill="#b8ccd6" opacity="0.8" />
      <line x1="56" y1="82" x2="72" y2="110" stroke="#ffffff" strokeOpacity="0.6" strokeWidth="3" />
      {[170, 262].map((x) => (
        <g key={x}>
          <rect x={x} y="70" width="84" height="138" rx="3" fill="#7f9fb4" />
          <rect x={x} y="70" width="84" height="138" rx="3" fill="url(#gpr-baja-sisi)" opacity="0.5" />
          <rect x={x + 66} y="134" width="10" height="5" rx="2" fill="#dfe6ee" />
        </g>
      ))}
      <Lantai warna="#a8b3b8" />
    </g>
  );
}

function Tangga() {
  return (
    <g>
      <Dinding warna="#d8c8b0" plafon="#efe5d4" />
      <Jendela x={250} y={36} l={60} t={60} />
      <path d="M0 210 L0 176 L60 176 L60 148 L120 148 L120 120 L180 120 L180 92 L240 92 L240 210 Z" fill="#b59f80" />
      {[176, 148, 120, 92].map((y, i) => (
        <rect key={y} x={i * 60} y={y} width="62" height="5" fill="#8e7a5d" />
      ))}
      <path d="M0 210 L0 176 L60 176 L60 148 L120 148 L120 120 L180 120 L180 92 L240 92 L240 210 Z" fill="url(#gpr-dinding-bayang)" />
      <line x1="10" y1="150" x2="236" y2="64" stroke="#5e4a33" strokeWidth="4" strokeLinecap="round" />
      {[30, 90, 150, 210].map((x, i) => (
        <line key={x} x1={x} y1={142 - i * 22} x2={x} y2={172 - i * 28} stroke="#5e4a33" strokeWidth="2" />
      ))}
      <Lantai warna="#8f8270" />
    </g>
  );
}

function Kelas() {
  return (
    <g>
      <Dinding warna="#e9dcc0" plafon="#f5eddc" />
      <Jendela x={22} y={52} l={60} t={70} />
      <rect x="106" y="44" width="180" height="96" rx="4" fill="#7a5a3c" />
      <rect x="112" y="50" width="168" height="84" rx="2" fill="url(#gpr-papan)" />
      <path d="M126 70 h60 M126 86 h90 M126 102 h44" stroke="#f2f5ef" strokeOpacity="0.75" strokeWidth="2.5" strokeLinecap="round" />
      <rect x="112" y="134" width="168" height="5" fill="#5e4430" />
      <circle cx="318" cy="64" r="16" fill="#f8f5ee" />
      <circle cx="318" cy="64" r="16" fill="url(#gpr-kilau)" />
      <path d="M318 64 v-10 M318 64 h7" stroke="#2f2b28" strokeWidth="2" strokeLinecap="round" />
      <Lantai warna="#a58a68" />
    </g>
  );
}

function Lapangan() {
  return (
    <g>
      <rect width="360" height="300" fill="url(#gpr-langit)" />
      <rect x="230" y="96" width="130" height="80" fill="#e8dccb" />
      <rect x="230" y="88" width="130" height="10" fill="url(#gpr-atap)" />
      {[246, 276, 306, 336].map((x) => (
        <rect key={x} x={x} y="112" width="14" height="14" fill="#9cc0dd" />
      ))}
      <Pohon x={40} y={132} r={30} />
      <Pohon x={96} y={146} r={22} />
      <Pohon x={200} y={150} r={18} />
      <rect y="170" width="360" height="130" fill="url(#gpr-rumput)" />
      <path d="M-20 300 L120 186 L240 186 L380 300" fill="none" stroke="#ffffff" strokeOpacity="0.75" strokeWidth="3" />
      <rect x="282" y="150" width="4" height="44" fill="#f4f4f4" />
      <rect x="338" y="150" width="4" height="44" fill="#f4f4f4" />
      <rect x="282" y="148" width="60" height="4" fill="#f4f4f4" />
      <rect y="170" width="360" height="130" fill="url(#gpr-lantai-bayang)" opacity="0.6" />
    </g>
  );
}

function Gerbang() {
  return (
    <g>
      <rect width="360" height="300" fill="url(#gpr-langit)" />
      <rect x="60" y="60" width="240" height="96" fill="#efe6d6" />
      <polygon points="50,62 180,26 310,62" fill="url(#gpr-atap)" />
      {[84, 128, 172, 216, 260].map((x) => (
        <rect key={x} x={x} y="84" width="18" height="22" fill="#9cc0dd" />
      ))}
      <rect y="136" width="360" height="74" fill="#b4523a" />
      {Array.from({ length: 6 }, (_, r) =>
        Array.from({ length: 12 }, (_, c) => <rect key={`${r}-${c}`} x={c * 32 + (r % 2) * 16 - 8} y={138 + r * 12} width="30" height="10" fill="#c46348" opacity="0.7" />),
      )}
      <rect x="120" y="120" width="26" height="92" fill="#8e8a84" />
      <rect x="214" y="120" width="26" height="92" fill="#8e8a84" />
      <rect x="146" y="136" width="68" height="74" fill="#3a3632" opacity="0.85" />
      {[156, 168, 180, 192, 204].map((x) => (
        <rect key={x} x={x} y="140" width="4" height="70" fill="#6b6660" />
      ))}
      <Lantai warna="#b7ad9c" />
    </g>
  );
}

function Grup() {
  return (
    <g>
      <Dinding warna="#34345a" plafon="#28284a" />
      <Jendela x={30} y={44} l={64} t={60} malam />
      <rect x="20" y="150" width="130" height="60" rx="6" fill="#5b4a7a" />
      <rect x="20" y="140" width="130" height="16" rx="6" fill="#e4dcf2" />
      <rect x="210" y="150" width="130" height="8" rx="2" fill="url(#gpr-kayu)" />
      <rect x="220" y="158" width="6" height="52" fill="#4a2a12" />
      <rect x="324" y="158" width="6" height="52" fill="#4a2a12" />
      <ellipse cx="270" cy="128" rx="46" ry="30" fill="#9fc6ff" opacity="0.4" filter="url(#gpr-blur)" />
      <rect x="258" y="122" width="24" height="28" rx="4" fill="#17151f" transform="rotate(-8 270 136)" />
      <rect x="261" y="125" width="18" height="21" rx="2" fill="#bcd8ff" transform="rotate(-8 270 136)" />
      <Lantai warna="#4a4038" />
    </g>
  );
}

const RUANG = { kantin: Kantin, lorong: Lorong, toilet: Toilet, tangga: Tangga, kelas: Kelas, lapangan: Lapangan, gerbang: Gerbang, grup: Grup };

/** Kabut lembut menutupi ruangan; tebal 0..1. */
export function KabutRuang({ tebal }) {
  if (!tebal) return null;
  return (
    <g className="gp-kabutreal" style={{ opacity: tebal }}>
      <rect width="360" height="300" fill="#e6e8ec" opacity="0.4" />
      <g filter="url(#gpr-blur-kabut)">
        <ellipse className="k1" cx="80" cy="90" rx="140" ry="40" fill="#f1f2f5" opacity="0.9" />
        <ellipse className="k2" cx="290" cy="150" rx="150" ry="44" fill="#eceef2" opacity="0.85" />
        <ellipse className="k3" cx="160" cy="250" rx="220" ry="46" fill="#f3f4f6" opacity="0.95" />
      </g>
    </g>
  );
}

export default function RuangTempat({ id }) {
  const Ruang = RUANG[id] || Kantin;
  return (
    <g>
      <defs>
        <clipPath id="gpr-potonglantai">
          <rect y="210" width="360" height="90" />
        </clipPath>
      </defs>
      <Ruang />
    </g>
  );
}
