import { Suspense, lazy } from "react";

// Pintu masuk fammi.id/pranikah dari main.jsx. Halamannya dimuat lazy supaya tidak menambah berkas
// utama FIR. Sub-path (/pranikah/...) disiapkan untuk halaman masuk dan laporan peserta yang
// menyusul; selama belum ada, semuanya menampilkan landing page.
const PranikahPage = lazy(() => import("./PranikahPage.jsx"));

export default function RutePranikah() {
  return (
    <Suspense fallback={null}>
      <PranikahPage />
    </Suspense>
  );
}
