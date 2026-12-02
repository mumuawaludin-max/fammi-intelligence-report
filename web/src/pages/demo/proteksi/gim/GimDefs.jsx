/**
 * Kit cahaya bersama gim Sekolah Proteksi: gradien dan filter SVG yang dirujuk semua adegan, peta,
 * dan bengkel tempa lewat url(#gpr-...). Dipasang sekali di akar GimSekolah (svg tersembunyi), jadi
 * semua svg di dalam gim bisa memakainya. Revisi pemilik produk 2026-12-02: visual gim dibuat lebih
 * realistis (contoh acuan: bengkel tempa dengan logam mengilap, bara menyala, dan kabut lembut),
 * sehingga di dalam gim gradien dan blur SENGAJA dipakai; aturan tanpa gradien tetap berlaku di luar gim.
 */
export default function GimDefs() {
  return (
    <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true" focusable="false">
      <defs>
        {/* blur */}
        <filter id="gpr-blur-lembut" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="2.5" />
        </filter>
        <filter id="gpr-blur" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="7" />
        </filter>
        <filter id="gpr-blur-kabut" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="16" />
        </filter>
        <filter id="gpr-pijar" x="-100%" y="-100%" width="300%" height="300%">
          <feGaussianBlur stdDeviation="2.4" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>

        {/* logam: landasan, kepala palu, perisai yang belum dipanaskan */}
        <linearGradient id="gpr-baja" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f7f9fb" />
          <stop offset="0.28" stopColor="#c9d0d7" />
          <stop offset="0.55" stopColor="#7d858f" />
          <stop offset="0.8" stopColor="#a9b1ba" />
          <stop offset="1" stopColor="#5d646d" />
        </linearGradient>
        <linearGradient id="gpr-baja-sisi" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.55" />
          <stop offset="0.45" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#1c1f24" stopOpacity="0.35" />
        </linearGradient>
        <linearGradient id="gpr-kayu" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5a3519" />
          <stop offset="0.35" stopColor="#8b5a33" />
          <stop offset="0.7" stopColor="#7a4b28" />
          <stop offset="1" stopColor="#4a2a12" />
        </linearGradient>
        <radialGradient id="gpr-kayu-atas" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#c99a68" />
          <stop offset="0.55" stopColor="#a8774a" />
          <stop offset="1" stopColor="#7a4f2a" />
        </radialGradient>
        <linearGradient id="gpr-tungku" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#2b2930" />
          <stop offset="0.4" stopColor="#4a4650" />
          <stop offset="1" stopColor="#1f1d23" />
        </linearGradient>
        <radialGradient id="gpr-bara" cx="0.5" cy="0.6" r="0.55">
          <stop offset="0" stopColor="#fff6c2" />
          <stop offset="0.3" stopColor="#ffc548" />
          <stop offset="0.65" stopColor="#ff7a1a" />
          <stop offset="1" stopColor="#8a2a06" />
        </radialGradient>
        <radialGradient id="gpr-cahaya-bara" cx="0.5" cy="0.5" r="0.5">
          <stop offset="0" stopColor="#ff9b2f" stopOpacity="0.55" />
          <stop offset="1" stopColor="#ff9b2f" stopOpacity="0" />
        </radialGradient>
        <linearGradient id="gpr-panas" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffe08a" />
          <stop offset="0.5" stopColor="#ff8a1f" />
          <stop offset="1" stopColor="#c2410c" />
        </linearGradient>
        <linearGradient id="gpr-emas" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fff4bf" />
          <stop offset="0.35" stopColor="#ffd24d" />
          <stop offset="0.7" stopColor="#f0a419" />
          <stop offset="1" stopColor="#a8630a" />
        </linearGradient>

        {/* ruangan */}
        <linearGradient id="gpr-dinding-bayang" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0.22" />
          <stop offset="0.35" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.12" />
        </linearGradient>
        <linearGradient id="gpr-lantai-bayang" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#000000" stopOpacity="0.25" />
          <stop offset="0.25" stopColor="#000000" stopOpacity="0.05" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.2" />
        </linearGradient>
        <radialGradient id="gpr-vinyet" cx="0.5" cy="0.45" r="0.75">
          <stop offset="0.6" stopColor="#000000" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.28" />
        </radialGradient>
        <linearGradient id="gpr-sinar-jendela" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff7dc" stopOpacity="0.55" />
          <stop offset="1" stopColor="#fff7dc" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="gpr-kaca" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#fffbe8" />
          <stop offset="0.6" stopColor="#f5e6b8" />
          <stop offset="1" stopColor="#e8d39a" />
        </linearGradient>
        <linearGradient id="gpr-langit" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#9cc8f0" />
          <stop offset="1" stopColor="#e6f2fb" />
        </linearGradient>
        <linearGradient id="gpr-rumput" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8fc46a" />
          <stop offset="1" stopColor="#5e9a43" />
        </linearGradient>
        <linearGradient id="gpr-papan" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#3f6b4f" />
          <stop offset="1" stopColor="#213f2e" />
        </linearGradient>
        <linearGradient id="gpr-loker" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#5c86c4" />
          <stop offset="0.5" stopColor="#7aa2db" />
          <stop offset="1" stopColor="#4a70a8" />
        </linearGradient>

        {/* tokoh dan benda bulat */}
        <linearGradient id="gpr-bayang-baju" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.22" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.22" />
        </linearGradient>
        <radialGradient id="gpr-kilau" cx="0.35" cy="0.3" r="0.7">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.45" />
          <stop offset="0.5" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="1" stopColor="#000000" stopOpacity="0.18" />
        </radialGradient>
        <radialGradient id="gpr-pohon" cx="0.4" cy="0.35" r="0.65">
          <stop offset="0" stopColor="#a8d88a" />
          <stop offset="0.6" stopColor="#6aa84f" />
          <stop offset="1" stopColor="#3f7a32" />
        </radialGradient>
        <linearGradient id="gpr-atap" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#d96f4a" />
          <stop offset="1" stopColor="#a84a2c" />
        </linearGradient>
        <linearGradient id="gpr-jalan" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#efe7d6" />
          <stop offset="1" stopColor="#d9cdb5" />
        </linearGradient>
        <radialGradient id="gpr-tanah" cx="0.5" cy="0.4" r="0.8">
          <stop offset="0" stopColor="#eaf2dc" />
          <stop offset="0.7" stopColor="#d4e4bf" />
          <stop offset="1" stopColor="#b9d09d" />
        </radialGradient>
      </defs>
    </svg>
  );
}
