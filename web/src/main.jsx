import { StrictMode, Suspense, lazy } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import CwChartsPreview from "./pages/cw/CwChartsPreview.jsx";
import CwIndividuPreview from "./pages/cw/CwIndividuPreview.jsx";
import CwAgregatPreview from "./pages/cw/CwAgregatPreview.jsx";
import CwListPreview from "./pages/cw/CwListPreview.jsx";
import CwPagePreview from "./pages/cw/CwPagePreview.jsx";
import CwKaryawanPreview from "./pages/cw/CwKaryawanPreview.jsx";
import ScChartsPreview from "./pages/sc/ScChartsPreview.jsx";
import ScIndividuPreview from "./pages/sc/ScIndividuPreview.jsx";
import ScAgregatPreview from "./pages/sc/ScAgregatPreview.jsx";
import ScListPreview from "./pages/sc/ScListPreview.jsx";
import ScPagePreview from "./pages/sc/ScPagePreview.jsx";
import ScKaryawanPreview from "./pages/sc/ScKaryawanPreview.jsx";
import PaPreview from "./pages/pa/PaPreview.jsx";
import PaAgregatPreview from "./pages/pa/PaAgregatPreview.jsx";
import LwPreview from "./pages/lw/LwPreview.jsx";
import SwPreview from "./pages/sw/SwPreview.jsx";
import WaPreview from "./pages/wa/WaPreview.jsx";
import MuridDetailPreview from "./pages/karakter/MuridDetailPreview.jsx";
import YptPreview from "./pages/ypt/YptPreview.jsx";
import YptPreviewData from "./pages/ypt/YptPreviewData.jsx";
import ProfilPage from "./pages/profil/ProfilPage.jsx";
import RuteBuku from "./pages/buku/RuteBuku.jsx";

// Preview lepas-login untuk komponen CW/SC yang belum dirakit ke halaman produk final, dibuka
// lewat ?preview=... di URL dev server. Project ini tidak pakai Storybook, jadi ini pengganti
// ringannya -- tidak pernah dipakai di alur produk normal (default tetap <App/>).
const PREVIEWS = {
  "cw-charts": CwChartsPreview,
  "cw-individu": CwIndividuPreview,
  "cw-agregat": CwAgregatPreview,
  "cw-list": CwListPreview,
  "cw-page": CwPagePreview,
  "cw-karyawan": CwKaryawanPreview,
  "sc-charts": ScChartsPreview,
  "sc-individu": ScIndividuPreview,
  "sc-agregat": ScAgregatPreview,
  "sc-list": ScListPreview,
  "sc-page": ScPagePreview,
  "sc-karyawan": ScKaryawanPreview,
  "pa": PaPreview,
  "pa-agregat": PaAgregatPreview,
  "lw": LwPreview,
  "sw": SwPreview,
  "wa": WaPreview,
  "karakter-anak": MuridDetailPreview,
  "ypt": YptPreview,
  "ypt-data": YptPreviewData,
};
// Prototipe demo Sekolah Proteksi lewat penampil demo sungguhan, HANYA di dev server. Di produksi
// cabang ini terbuang saat build, jadi prototipe tetap cuma terbuka lewat kode demo yang sah.
if (import.meta.env.DEV) {
  const ProteksiPreview = lazy(() => import("./pages/demo/proteksi/ProteksiPreview.jsx"));
  PREVIEWS["demo-proteksi"] = function PratinjauProteksi() {
    return (
      <Suspense fallback={null}>
        <ProteksiPreview />
      </Suspense>
    );
  };
  // Pratinjau yang sama melayani semua tampilan berjenis prototipe, termasuk Talent & Life Design
  // (?preview=demo-talenta&tampilan=talenta-keluarga).
  PREVIEWS["demo-talenta"] = PREVIEWS["demo-proteksi"];
  // Rapor Yayasan Islam Assa'adah langsung tanpa bingkai demo (?preview=rapor-assaadah, boleh
  // &halaman=keluarga, &data=asli untuk dataset hasil npm run assaadah:hitung). Lewat bingkai demo:
  // ?preview=demo-proteksi&tampilan=karakter-yayasan.
  const RaporAssaadahPreview = lazy(() => import("./pages/assaadah/RaporAssaadahPreview.jsx"));
  PREVIEWS["rapor-assaadah"] = function PratinjauRaporAssaadah() {
    return (
      <Suspense fallback={null}>
        <RaporAssaadahPreview />
      </Suspense>
    );
  };
  // Admin CMS > Katalog Buku dengan Supabase tiruan di memori (dimuat lazy supaya tiruannya
  // hanya terpasang saat pratinjau ini dibuka).
  const KatalogBukuPreview = lazy(() => import("./pages/admin/screens/KatalogBukuPreview.jsx"));
  PREVIEWS["katalog-buku"] = function PratinjauKatalogBuku() {
    return (
      <Suspense fallback={null}>
        <KatalogBukuPreview />
      </Suspense>
    );
  };
  // Admin CMS > Tempel TTD Rapor (?preview=ttd-rapor, &tampilan=sekolah untuk shell akun sekolah), tanpa Supabase.
  const TtdRaporPreview = lazy(() => import("./pages/admin/screens/ttdRapor/TtdRaporPreview.jsx"));
  PREVIEWS["ttd-rapor"] = function PratinjauTtdRapor() {
    return (
      <Suspense fallback={null}>
        <TtdRaporPreview />
      </Suspense>
    );
  };
  // New Intelligence Report (?preview=nir-rapor|nir-walas|nir-kepsek|nir-pdf|nir-cms). Lewat glob supaya
  // pratinjau yang berkasnya belum ada tidak memecahkan dev server.
  const PRATINJAU_NIR = {
    "nir-rapor": "./pages/nir/rapor/RaporPreview.jsx",
    "nir-walas": "./pages/nir/walas/WalasPreview.jsx",
    "nir-kepsek": "./pages/nir/kepsek/KepsekPreview.jsx",
    "nir-pdf": "./pages/nir/pdf/PdfPreview.jsx",
    "nir-cms": "./pages/admin/screens/nir/NirCmsPreview.jsx",
  };
  const berkasNir = import.meta.glob([
    "./pages/nir/rapor/RaporPreview.jsx",
    "./pages/nir/walas/WalasPreview.jsx",
    "./pages/nir/kepsek/KepsekPreview.jsx",
    "./pages/nir/pdf/PdfPreview.jsx",
    "./pages/admin/screens/nir/NirCmsPreview.jsx",
  ]);
  for (const [kunci, berkas] of Object.entries(PRATINJAU_NIR)) {
    if (!berkasNir[berkas]) continue;
    const Pratinjau = lazy(berkasNir[berkas]);
    PREVIEWS[kunci] = function PratinjauNir() {
      return (
        <Suspense fallback={null}>
          <Pratinjau />
        </Suspense>
      );
    };
  }
}
const previewParam = new URLSearchParams(window.location.search).get("preview");

// Halaman publik Profil Fammi (company profile), di luar sesi login. Dipilih lewat path
// /profil, bukan ?preview=, karena ini halaman produk yang ditautkan dari luar, bukan
// alat QA. Rewrite path ke index.html diatur di vercel.json.
const PATH_PUBLIK = { "/profil": ProfilPage };
const pathBersih = window.location.pathname.replace(/\/+$/, "") || "/";

// Katalog Fammi Penerbit (fammi.id/buku, /buku/<slug>, /buku/<slug>/baca) juga publik tanpa
// login, rewrite-nya di vercel.json.
const diBuku = pathBersih === "/buku" || pathBersih.startsWith("/buku/");

// Rapor karakter New Intelligence Report untuk orang tua (fammi.id/r/<token>): publik tanpa
// login, token di path adalah satu-satunya kunci. Dimuat lazy supaya kunjungan rapor tidak
// mengunduh shell App, dan shell App tidak mengunduh halaman rapor. Header noindex,
// no-referrer, dan larangan bingkai dipasang di vercel.json dan public/.htaccess.
const diRapor = /^\/r\/[^/]+$/.test(pathBersih);
const RuteRapor = diRapor ? lazy(() => import("./pages/nir/rapor/RuteRapor.jsx")) : null;

const RootComponent =
  PATH_PUBLIK[pathBersih] || (diBuku ? RuteBuku : null) || RuteRapor || PREVIEWS[previewParam] || App;

// Suspense untuk komponen akar yang dimuat lazy (rapor /r/); komponen lain dirender langsung.
createRoot(document.getElementById("root")).render(
  <StrictMode>
    <Suspense fallback={null}>
      <RootComponent />
    </Suspense>
  </StrictMode>
);
