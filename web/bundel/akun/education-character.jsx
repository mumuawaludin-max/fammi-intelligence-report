import { useEffect, useState } from "react";
import Header from "../../src/components/Header";
import NavBar from "../../src/components/NavBar";
import KarakterPage from "../../src/pages/karakter/KarakterPage";
import { useAvailablePeriods } from "../../src/hooks/useAvailablePeriods";
import appStyles from "../../src/App.module.css";
import Bingkai from "./Bingkai";
import { pasangDataContoh } from "../tanpaServer.js";
import { bangunDataKarakter, SEKOLAH_ID, KELAS_WALAS } from "./karakterContoh";

// Rapor Karakter dengan mesin tampilan yang sama seperti produk (KarakterPage), dibaca dari
// PostgREST tiruan di tanpaServer.js. Seluruh nama dan angka karangan; lihat karakterContoh.js.
pasangDataContoh(bangunDataKarakter());

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const periodeLabel = (id) => {
  const [y, m] = (id || "").split("-").map(Number);
  return id ? `${BULAN[m - 1] || ""} ${y}`.trim() : "";
};

const SESI = {
  "karakter-kepsek": {
    session: { peran: "KepalaSekolah", school_id: SEKOLAH_ID, nama: "Kepala Sekolah", modules: ["karakter"], cakupan: [] },
    role: "Kepala Sekolah",
  },
  "karakter-walas": {
    session: { peran: "WaliKelas", school_id: SEKOLAH_ID, nama: `Wali Kelas ${KELAS_WALAS}`, modules: ["karakter"], cakupan: [KELAS_WALAS] },
    role: "Wali Kelas",
  },
};

/** Tampilan akun demo Rapor Karakter (Kepala Sekolah atau Wali Kelas) dengan data contoh. */
export default function TampilanEducation({ tampilan, sistem, onKembali }) {
  const { session, role } = SESI[tampilan.id] || SESI["karakter-walas"];
  const periode = useAvailablePeriods(session);
  const [period, setPeriod] = useState({ type: "bulanan", period: "" });

  // Sama seperti App.jsx: begitu daftar periode dimuat, pilih yang terbaru.
  useEffect(() => {
    if (periode.length === 0) return;
    setPeriod((prev) => (prev.type === "bulanan" && periode.includes(prev.period) ? prev : { type: "bulanan", period: periode[0] }));
  }, [periode]);

  return (
    <Bingkai sistem={sistem} label={tampilan.label} onKembali={onKembali}>
      <div className={appStyles.app}>
        <Header
          userName={session.nama}
          role={role}
          onLogout={onKembali}
          period={period}
          onPeriodChange={setPeriod}
          showPeriod
          bulananOptions={periode.map((id) => ({ id, label: periodeLabel(id) }))}
          mingguanOptions={[]}
          inlineNav={<NavBar activeTab="karakter" onTabChange={() => {}} modules={["karakter"]} pillNav />}
        />
        <main className={`${appStyles.main} ${appStyles.mainFull}`}>
          {period.period && <KarakterPage session={session} periodeId={period.period} pekan={null} />}
        </main>
      </div>
    </Bingkai>
  );
}
