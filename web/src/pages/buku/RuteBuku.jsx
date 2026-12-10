import { Suspense, lazy } from "react";

// Pintu masuk rute publik /buku dari main.jsx. BukuPage dimuat lazy supaya kode katalog dan
// pdf.js tidak ikut membebani halaman masuk.
const BukuPage = lazy(() => import("./BukuPage.jsx"));

export default function RuteBuku() {
  return (
    <Suspense fallback={null}>
      <BukuPage />
    </Suspense>
  );
}
