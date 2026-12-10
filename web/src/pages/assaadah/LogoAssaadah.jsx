/**
 * Logo Yayasan Islam Assa'adah, digambar ulang sebagai SVG dari berkas logo yang dikirim pemilik
 * produk (2026-12-10): kubah dengan menara, tulisan السعادة hijau, dua garis, dan nama yayasan.
 * Warna navy dan hijau di sini warna logo, hanya dipakai di logo.
 *
 *   varian "tanda" -> kubah dan tulisan Arab saja, untuk ukuran kecil (pil kepala, laci menu)
 *   varian "lengkap" -> ditambah dua garis dan nama yayasan, untuk sampul cetak
 */
const NAVY = "#0F1C6E";
const HIJAU = "#2A7A3B";

export default function LogoAssaadah({ varian = "tanda", className, judul = "Logo Yayasan Islam Assa'adah" }) {
  const lengkap = varian === "lengkap";
  return (
    <svg
      className={className}
      viewBox={lengkap ? "180 60 1176 860" : "200 60 1136 650"}
      role="img"
      aria-label={judul}
      xmlns="http://www.w3.org/2000/svg"
    >
      {/* Menara di puncak kubah */}
      <path d="M768 78 L796 279 L740 279 Z" fill={NAVY} />
      {/* Kubah: pita melengkung yang tebal di puncak dan menipis ke kedua ujung */}
      <path
        d="M226 684 C236 446 486 276 768 276 C1050 276 1296 446 1304 684 C1268 476 1040 320 768 320 C496 320 268 476 226 684 Z"
        fill={NAVY}
      />
      <text
        x="768"
        y="628"
        textAnchor="middle"
        direction="rtl"
        fontSize="200"
        fontWeight="700"
        fill={HIJAU}
        fontFamily="'Noto Naskh Arabic','Amiri','Traditional Arabic','Arabic Typesetting','Segoe UI','Arial',sans-serif"
      >
        السعادة
      </text>
      {lengkap && (
        <>
          <rect x="226" y="736" width="1084" height="12" fill={NAVY} />
          <rect x="226" y="764" width="1084" height="12" fill={NAVY} />
          <text
            x="768"
            y="890"
            textAnchor="middle"
            fontSize="96"
            fontWeight="700"
            fill={NAVY}
            fontFamily="'Times New Roman','Georgia',serif"
            letterSpacing="2"
          >
            YAYASAN ISLAM ASSA&apos;ADAH
          </text>
        </>
      )}
    </svg>
  );
}
