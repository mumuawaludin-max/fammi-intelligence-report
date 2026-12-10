import { useState } from "react";
import Header from "../../src/components/Header";
import NavBar from "../../src/components/NavBar";
import ScPage from "../../src/pages/sc/ScPage";
import ScKaryawanPage from "../../src/pages/sc/ScKaryawanPage";
import { MOCK_LAPORAN_INDIVIDU_SC } from "../../src/pages/sc/sc.mock";
import appStyles from "../../src/App.module.css";
import Bingkai from "./Bingkai";

const SC_SUB_TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "individu", label: "Laporan Individu" },
];

/** Tampilan akun demo Culture: Kelompok (pimpinan) dan Perorangan (staf), data contoh sc.mock.ts. */
export default function TampilanTeacherGrowth({ tampilan, sistem, onKembali }) {
  return (
    <Bingkai sistem={sistem} label={tampilan.label} onKembali={onKembali}>
      {tampilan.id === "culture-perorangan" ? (
        <ScKaryawanPage
          session={{ peran: "Karyawan", nama: MOCK_LAPORAN_INDIVIDU_SC[0].meta.nama_responden, modules: ["sc"] }}
          onLogout={onKembali}
        />
      ) : (
        <Kelompok onKembali={onKembali} />
      )}
    </Bingkai>
  );
}

function Kelompok({ onKembali }) {
  const [tab, setTab] = useState("dashboard");
  const session = { peran: "KepalaSekolah", nama: "Kepala Sekolah", modules: ["sc"] };
  return (
    <div className={appStyles.app}>
      <Header
        userName={session.nama}
        role="Kepala Sekolah"
        onLogout={onKembali}
        showPeriod={false}
        inlineNav={(
          <>
            <NavBar activeTab="sc" onTabChange={() => {}} modules={["sc"]} pillNav />
            <NavBar items={SC_SUB_TABS} activeTab={tab} onTabChange={setTab} pillNav />
          </>
        )}
      />
      <main className={`${appStyles.main} ${appStyles.mainFull}`}>
        <ScPage session={session} tab={tab} />
      </main>
    </div>
  );
}
