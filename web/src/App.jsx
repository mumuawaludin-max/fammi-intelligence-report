import { Suspense, lazy, useEffect, useState } from "react";
import { getSession, logoutSupabase, refreshSession, saveSession, clearSession, keluarAkunDemo } from "./lib/auth";
import DemoModeBar from "./pages/demo/DemoModeBar";
import { gantiRuteDemo } from "./pages/demo/ruteDemo";
import { useOverviewBriefing } from "./hooks/useOverviewBriefing";
import { useAvailablePeriods } from "./hooks/useAvailablePeriods";
import { useAvailablePekan, pekanId, parsePekanId } from "./hooks/useAvailablePekan";
import LoginPage from "./pages/LoginPage";
import Header from "./components/Header";
import NavBar from "./components/NavBar";
import PeriodPicker from "./components/PeriodPicker";
import BriefingHero from "./components/BriefingHero";
import FollowupRibbon from "./components/FollowupRibbon";
import MIPage from "./pages/mi/MIPage";
import KarakterPage from "./pages/karakter/KarakterPage";
import CwPage from "./pages/cw/CwPage";
import CwKaryawanPage from "./pages/cw/CwKaryawanPage";
import ScPage from "./pages/sc/ScPage";
import ScKaryawanPage from "./pages/sc/ScKaryawanPage";
import PaPage from "./pages/pa/PaPage";
import LwPage from "./pages/lw/LwPage";
import SwPage from "./pages/sw/SwPage";
import WaPage from "./pages/wa/WaPage";
import WaPegawaiPage from "./pages/wa/WaPegawaiPage";
import SiswaPage from "./pages/siswa/SiswaPage";
import AdminCmsPage from "./pages/admin/AdminCmsPage";
import YptApp from "./pages/ypt/YptApp";
import { YPT_ID } from "./pages/ypt/yptMeta";
import styles from "./App.module.css";

// Shell Rapor Yayasan (Assa'adah) dimuat lazy: hanya akun yayasan bertampilan 'rapor-yayasan' memakainya.
const RaporYayasanApp = lazy(() => import("./pages/assaadah/RaporYayasanApp"));
// Dashboard wali kelas New Intelligence Report (arsitektur 8.2), dimuat hanya untuk akun yang
// terikat ke kelas nir supaya pustaka PDF/QR tidak ikut ke shell lain.
const NirWalasApp = lazy(() => import("./pages/nir/walas/NirWalasApp.jsx"));
const NirKepsekApp = lazy(() => import("./pages/nir/kepsek/NirKepsekApp.jsx"));
// Akun sekolah Tempel TTD Rapor (peran OperatorTtd, migration 20261217130000).
const TtdSekolahApp = lazy(() => import("./pages/ttd/TtdSekolahApp.jsx"));

function periodeLabel(periodeId) {
  if (!periodeId) return "";
  const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const [y, m] = periodeId.split("-").map(Number);
  return `${BULAN[m - 1] || ""} ${y}`.trim();
}

function OverviewTab({ overview, period }) {
  const { loading, error, schoolName, briefing, tindakLanjut, periode } = overview;

  if (loading) {
    return <p className={styles.placeholderNote}>Memuat ringkasan…</p>;
  }
  if (error) {
    return <p className={styles.placeholderNote}>Gagal memuat ringkasan: {error}</p>;
  }
  if (!briefing && tindakLanjut.length === 0) {
    return <p className={styles.placeholderNote}>Belum ada briefing atau tindak lanjut yang disetujui untuk {schoolName || "sekolah ini"} pada periode ini.</p>;
  }

  return (
    <>
      {briefing && (
        <BriefingHero
          teks={briefing.teks}
          periode={periodeLabel(periode) || period.period}
          tipePeriode={period.type}
          sumber={Array.isArray(briefing.sumber) ? briefing.sumber : [briefing.sumber].filter(Boolean)}
        />
      )}
      {tindakLanjut.length > 0 && (
        <FollowupRibbon
          items={tindakLanjut.map((r) => ({
            id: r.id, action: r.action, trigger: r.trigger_desc, module: r.modul, priority: r.priority,
          }))}
        />
      )}
    </>
  );
}

// Peran yang memakai shell "satu modul, periode di topbar, tanpa tab Ringkasan".
// Wali Kelas & Yayasan ikut shell ini karena modul yang dilihat cuma Rapor Karakter, sama seperti Kepsek.
// Manajemen (sisi pimpinan modul CW/SC) juga single-module, defaultnya "cw" atau "sc" tergantung
// session.modules (lihat defaultModuleForPeran).
// Karyawan SENGAJA TIDAK di sini -- dia dapat shell mandiri (CwKaryawanPage, mobile-only,
// pola sama dengan Siswa/OrangTua), bukan shell desktop generik ini. Lihat early-return di
// bawah, sebelum kode ini pernah dipakai.
/** Sub-tab pimpinan modul School Culture, dirender menyatu di baris Header saat modul SC aktif. */
const SC_SUB_TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "individu", label: "Laporan Individu" },
];

// Sengaja daftar terpisah walau isinya sama persis dengan SC_SUB_TABS: wording modul CW
// (korporat) dan SC (sekolah) diurus sendiri-sendiri, lihat catatan di CLAUDE.md.
const CW_SUB_TABS = [
  { id: "dashboard", label: "Dashboard" },
  { id: "individu", label: "Laporan Individu" },
];

function isSingleModuleShellPeran(peran) {
  return peran === "KepalaSekolah" || peran === "WakilKepalaSekolah" || peran === "WaliKelas"
    || peran === "Yayasan" || peran === "Manajemen" || isPeranKhususSw(peran);
}

// Kepala unit dan Human Capital hanya punya akses ke modul Screening Awal Wellbeing, walau sekolahnya
// punya entitlement modul lain (mis. Athirah juga memakai Perilaku Anak). Pegawai punya shell
// sendiri, lihat early-return WaPegawaiPage.
function isPeranKhususSw(peran) {
  return peran === "KepalaUnit" || peran === "HumanCapital";
}

// Modul yang boleh tampil untuk peran khusus wellbeing. Human Capital juga membaca Wellbeing
// Assessment (wa); kepala unit tidak (belum ada laporan per unit untuk mereka, rencana bagian 12).
function modulPeranKhususSw(peran) {
  return peran === "HumanCapital" ? ["sw", "wa"] : ["sw"];
}

/** Label tampilan untuk peran yang nilai mentahnya tidak enak dibaca di pil Header. */
const LABEL_PERAN_TAMPIL = { KepalaUnit: "Kepala Unit", HumanCapital: "Human Capital" };

// Urutan prioritas kalau session.modules punya lebih dari satu entitlement aktif -- dipakai
// supaya modul default begitu login stabil dan cocok dengan tab paling kiri yang terlihat di
// NavBar (lihat NAV_ITEMS di components/NavBar.jsx), bukan urutan acak dari database.
const URUTAN_MODUL_DEFAULT = ["karakter", "screening", "mi", "cw", "sc", "pa", "lw", "sw", "wa"];

/**
 * Modul default begitu login (atau kalau session.modules kosong). SEBELUMNYA hardcode
 * "karakter" untuk semua peran selain Manajemen, tidak peduli modul apa yang sungguhan aktif
 * untuk sekolah itu -- akun Yayasan yang cuma punya modul "pa" (mis. Sekolah Islam Athirah)
 * jadi mendarat di KarakterPage yang datanya memang tidak pernah ada untuk sekolah itu, muncul
 * sebagai "Gagal memuat data" yang membingungkan padahal bukan bug data, cuma salah landing.
 *
 * Sekarang: ikuti session.modules kalau ada isinya (peran mana pun, bukan cuma Manajemen),
 * lewat URUTAN_MODUL_DEFAULT supaya defaultnya stabil kalau lebih dari satu modul aktif.
 * Fallback "karakter" HANYA kalau modules benar-benar kosong (entitlement belum diatur sama
 * sekali) -- jaring pengaman lama, bukan asumsi modul yang benar.
 */
function defaultModuleForPeran(peran, modules = []) {
  if (isPeranKhususSw(peran)) {
    return modulPeranKhususSw(peran).find((m) => (modules || []).includes(m)) || "sw";
  }
  const aktif = (modules || []).filter((m) => m !== "overview");
  if (peran === "Manajemen") {
    if (aktif.includes("sc")) return "sc";
    if (aktif.includes("cw")) return "cw";
    return "cw";
  }
  const terurut = URUTAN_MODUL_DEFAULT.filter((m) => aktif.includes(m));
  return terurut[0] || "karakter";
}

export default function App() {
  const [session, setSession]     = useState(() => getSession());
  const [activeTab, setActiveTab] = useState(() => {
    const initialSession = getSession();
    const peran = initialSession?.peran;
    return isSingleModuleShellPeran(peran)
      ? defaultModuleForPeran(peran, initialSession?.modules)
      : "overview";
  });
  // Kosong, BUKAN bulan karangan. Bulan bawaan yang ditulis di kode tampil di header seolah
  // periode sungguhan, dan untuk sekolah yang daftar periodenya kebetulan kosong ia tidak pernah
  // tergantikan -- persis yang terjadi ke SD Amal Mulia (header menulis "Juni 2026" padahal
  // datanya Agustus 2026). Diisi periode terbaru yang nyata oleh effect di bawah.
  const [period, setPeriod]       = useState({ type: "bulanan", period: "" });
  const [loginNotice, setLoginNotice] = useState("");
  // Sub-tab modul budaya organisasi, School Culture maupun Corporate Culture & Wellbeing
  // (Dashboard/Laporan Individu). Diangkat ke sini (bukan state internal ScPage/CwPage) supaya
  // bisa dirender menyatu di baris Header yang sama dengan nav modul (inlineNav), instruksi
  // pemilik produk untuk SC lalu diikutkan ke CW. Satu state untuk dua modul karena id
  // sub-tabnya sama; berpindah modul tidak mereset pilihan, dan itu tidak masalah.
  const [budayaTab, setBudayaTab] = useState("dashboard");
  const overview = useOverviewBriefing(session);
  const isKepsekShell = isSingleModuleShellPeran(session?.peran);
  const availablePeriods = useAvailablePeriods(session);
  const availablePekan = useAvailablePekan(session);

  // Sesi di sessionStorage bisa sudah basi (token dicabut/kedaluwarsa di server, atau peran
  // /sekolah/cakupan user ini sudah diubah admin sejak login terakhir) tanpa browser tahu --
  // cek ke server begitu App dimuat, bukan cuma percaya isi sessionStorage begitu saja.
  useEffect(() => {
    const awal = getSession();
    if (!awal) return;
    let alive = true;
    refreshSession().then((fresh) => {
      if (!alive) return;
      if (!fresh) {
        clearSession();
        setSession(null);
        setLoginNotice("Sesi login sudah berakhir. Silakan masuk kembali.");
        return;
      }
      // Penanda demo (pengunjung demo di tampilan akun demo) tidak ada di profiles, jadi dibawa
      // dari sesi lama. Tanpanya, muat ulang halaman memakai logout global dan bilah demo hilang.
      const baru = awal.demo ? { ...fresh, demo: awal.demo } : fresh;
      saveSession(baru);
      setSession(baru);
    });
    return () => { alive = false; };
  }, []);

  // Begitu daftar periode asli sekolah ini dimuat, ganti default palsu ("Juni 2026") ke
  // periode terbaru yang benar-benar punya data. Tidak menimpa pilihan manual user berikutnya.
  useEffect(() => {
    if (!isKepsekShell || availablePeriods.length === 0) return;
    setPeriod((prev) => (
      prev.type === "bulanan" && availablePeriods.includes(prev.period)
        ? prev
        : { type: "bulanan", period: availablePeriods[0] }
    ));
  }, [isKepsekShell, availablePeriods]);

  function handleLogin(newSession) {
    setLoginNotice("");
    setDemoKeluar(null);
    setSession(newSession);
    setActiveTab(
      isSingleModuleShellPeran(newSession.peran)
        ? defaultModuleForPeran(newSession.peran, newSession.modules)
        : "overview"
    );
  }
  // Keluar dari tampilan akun demo: hanya sesi akun di browser ini. Tanpa status (tombol Kembali di
  // bilah Mode demo, atau Keluar di shell), pengunjung kembali ke layar demo dan fokus ke tombol
  // tampilan yang tadi dibuka; token sesi demo tetap tersimpan dan diperiksa ulang ke server oleh
  // halaman masuk. Dengan status (sesi demo kedaluwarsa, dicabut, diakhiri), pengunjung kembali ke
  // halaman masuk beserta alasannya.
  const [demoKeluar, setDemoKeluar] = useState(null);
  async function keluarDariDemo(status) {
    const tampilan = session?.demo?.tampilan ?? null;
    await keluarAkunDemo();
    const sesiDemoMati = typeof status === "string";
    gantiRuteDemo({ layar: sesiDemoMati ? "masuk" : "demo" });
    setDemoKeluar(sesiDemoMati ? { status, tampilan: null } : { status: null, tampilan });
    setLoginNotice("");
    setSession(null);
  }

  function handleLogout() {
    if (session?.demo) {
      keluarDariDemo();
      return;
    }
    logoutSupabase();
    setSession(null);
  }

  if (!session) return <LoginPage onLogin={handleLogin} notice={loginNotice} demoKeluar={demoKeluar} />;

  // Selama pengunjung demo berada di tampilan akun demo, bilah demo (Kembali ke Intelligence
  // Systems, modul, catatan data contoh) tampil di atas setiap shell.
  const tampil = (isi) => (session.demo ? (
    <DemoModeBar demo={session.demo} onKeluar={keluarDariDemo}>{isi}</DemoModeBar>
  ) : isi);

  // Siswa dan OrangTua sama-sama peran yang di-scope ke satu murid_id (lihat CLAUDE.md:
  // mobile-first untuk keduanya) -- SiswaPage/BakatView cuma bergantung pada session.murid_id,
  // tidak pernah mengecek peran (lihat SiswaPage.jsx), jadi aman dipakai untuk keduanya. Akun
  // OrangTua yang dibuat otomatis saat approve MI (admin-actions ensureOrangTuaAccount) sempat
  // salah jatuh ke shell desktop generik (tab "mi" -> MIPage agregat sekolah, bukan laporan
  // individu anaknya) karena kondisi ini dulu cuma mengecek "Siswa".
  if (session.peran === "Siswa" || session.peran === "OrangTua") {
    return tampil(<SiswaPage session={session} onLogout={handleLogout} />);
  }

  // Karyawan: padanan dari Siswa/OrangTua -- laporan pribadi, mobile-only, shell sendiri
  // sepenuhnya di luar Header/NavBar/main desktop di bawah. Lihat CwKaryawanPage.jsx untuk
  // kenapa ini WAJIB early-return, bukan cuma dikecilkan pakai CSS responsive.
  // Dua modul "budaya organisasi" berbagi peran Karyawan yang sama (CW korporat, SC sekolah) --
  // session.modules (entitlement school_modules) yang membedakan mana yang dirender untuk
  // sekolah/organisasi ini, fallback ke CW kalau tidak ada penanda "sc" (jaring pengaman lama).
  if (session.peran === "Karyawan") {
    return tampil((session.modules || []).includes("sc")
      ? <ScKaryawanPage session={session} onLogout={handleLogout} />
      : <CwKaryawanPage session={session} onLogout={handleLogout} />);
  }

  // Pegawai hanya melihat laporan Wellbeing Assessment miliknya, mobile-first. Laporan Screening
  // Awal untuk pegawai SENGAJA disembunyikan (keputusan pemilik produk 2026-10-20): hasil screening
  // hanya dibaca Human Capital, Kepala Unit, dan Yayasan. Pegawai tanpa isian wa mendapat keadaan
  // kosong dengan tombol Keluar. SwPegawaiPage tetap ada untuk pratinjau dan jika keputusan ini
  // dibalik.
  if (session.peran === "Pegawai") {
    return tampil(<WaPegawaiPage session={session} onLogout={handleLogout} />);
  }

  // Akun sekolah Tempel TTD Rapor: hanya alat tempel tanda tangan di browser. Akun ini tanpa
  // school_id dan cakupan, jadi tidak membaca data sekolah apa pun.
  if (session.peran === "OperatorTtd") {
    return tampil(
      <Suspense fallback={null}>
        <TtdSekolahApp session={session} onLogout={handleLogout} />
      </Suspense>,
    );
  }

  // Wali kelas yang diikat ke kelas New Intelligence Report masuk shell dashboard nir secara
  // eksklusif (session.nir dari nir_saya(), lib/auth.js). Wali kelas modul lain di sekolah yang
  // sama tidak terikat, jadi tetap di shell lamanya.
  // Akun kepala sekolah rapor (nir_ikat_kepsek): perannya WaliKelas supaya tidak mewarisi akses
  // seluruh sekolah peran KepalaSekolah di modul lain; dashboard-nya hanya nama dan tanda tangan.
  if (session.peran === "WaliKelas" && session.nir?.kepsek) {
    return tampil(
      <Suspense fallback={null}>
        <NirKepsekApp session={session} onLogout={handleLogout} />
      </Suspense>,
    );
  }

  if (session.peran === "WaliKelas" && session.nir?.walas) {
    return tampil(
      <Suspense fallback={null}>
        <NirWalasApp session={session} onLogout={handleLogout} />
      </Suspense>,
    );
  }

  if (session.peran === "AdminFammi") {
    return tampil(<AdminCmsPage session={session} onLogout={handleLogout} />);
  }

  // Yayasan Pendidikan Telkom: shell dan tampilan sendiri sepenuhnya (empat menu, palet Telkom,
  // lintas puluhan sekolah), instruksi eksplisit pemilik produk 2026-08-25.
  //
  // Gerbangnya sengaja per-YAYASAN, bukan per-peran: akun Yayasan lain (mis. yayasantkfammi yang
  // cakupannya satu sekolah) HARUS tetap jatuh ke shell FIR biasa di bawah, tidak ikut terseret
  // ke tampilan ini. Sejak 2026-12-10 penandanya kolom yayasan.tampilan (migration 20261210120000);
  // pembandingan id YPT dipertahankan supaya YPT tetap jalan bila migration itu belum dijalankan.
  // Yayasan berikutnya cukup mengisi kolom itu, jangan tambah cabang hardcode di sini.
  if (session.peran === "Yayasan" && (session.yayasan_tampilan === "ypt" || session.yayasan_id === YPT_ID)) {
    return tampil(<YptApp session={session} onLogout={handleLogout} />);
  }

  // Rapor Yayasan Islam Assa'adah (pengecualian 10 di CLAUDE.md): data dari tabel rapor_yayasan.
  if (session.peran === "Yayasan" && session.yayasan_tampilan === "rapor-yayasan") {
    return tampil(
      <Suspense fallback={null}>
        <RaporYayasanApp session={session} onLogout={handleLogout} />
      </Suspense>,
    );
  }

  const bulananOptions = availablePeriods.map((id) => ({ id, label: periodeLabel(id) }));
  // Pilihan mingguan berasal dari pekan yang benar-benar diinput sekolah ini: baru ada P3 berarti
  // yang muncul cuma P3; begitu P4 masuk, P4 ikut sendiri tanpa perlu diatur.
  const mingguanOptions = availablePekan.map((p) => ({
    id: pekanId(p.periode, p.pekan),
    label: `Pekan ${p.pekan} · ${periodeLabel(p.periode)}`,
  }));
  const shellModules = (session.modules || [])
    .filter((m) => m !== "overview")
    .filter((m) => !isPeranKhususSw(session.peran) || modulPeranKhususSw(session.peran).includes(m));
  const modules = isKepsekShell
    ? (shellModules.length ? shellModules : [defaultModuleForPeran(session.peran, session.modules)])
    : ["overview", ...(session.modules || [])];

  // PeriodPicker disembunyikan untuk Manajemen: daftar periode datang dari useAvailablePeriods
  // yang sumbernya masih tabel modul Karakter (karakter_summary/briefing/tindak_lanjut), belum
  // ada padanan tabel CW. Menampilkan picker kosong cuma bikin bingung -- tampilkan lagi begitu
  // tabel CW dan hook periodenya ada. (Karyawan tidak pernah sampai sini, lihat early-return.)
  // Screening Awal Wellbeing belum memakai daftar periode Karakter, jadi picker juga disembunyikan
  // saat modul itu aktif dan untuk peran yang hanya melihat modul itu.
  const showPeriodPicker = isKepsekShell && session.peran !== "Manajemen"
    && !isPeranKhususSw(session.peran) && activeTab !== "sw" && activeTab !== "wa";

  const navBar = (
    <NavBar
      activeTab={activeTab}
      onTabChange={setActiveTab}
      modules={modules}
      pillNav={isKepsekShell}
    />
  );

  // Sub-tab modul budaya organisasi, cuma tampil saat modul SC atau CW yang aktif -- lihat
  // catatan lengkap di deklarasi state budayaTab.
  const budayaSubNav = activeTab === "sc" || activeTab === "cw" ? (
    <NavBar
      items={activeTab === "sc" ? SC_SUB_TABS : CW_SUB_TABS}
      activeTab={budayaTab}
      onTabChange={setBudayaTab}
      pillNav
    />
  ) : null;

  return tampil(
    <div className={styles.app}>
      <Header
        userName={session.nama}
        role={LABEL_PERAN_TAMPIL[session.peran] || session.peran}
        schoolLogoUrl={overview.schoolLogoUrl || null}
        onLogout={handleLogout}
        period={period}
        onPeriodChange={setPeriod}
        showPeriod={showPeriodPicker}
        bulananOptions={bulananOptions}
        mingguanOptions={mingguanOptions}
        inlineNav={isKepsekShell ? (<>{navBar}{budayaSubNav}</>) : null}
      />
      {!isKepsekShell && navBar}

      {!isKepsekShell && (
        <div className={styles.toolbar}>
          <div className={styles.toolbarInner}>
            <span className={styles.toolbarLabel}>Periode</span>
            <PeriodPicker
              selectedType={period.type}
              selectedPeriod={period.period}
              onSelect={setPeriod}
            />
            {budayaSubNav}
          </div>
        </div>
      )}

      <main className={`${styles.main} ${isKepsekShell ? styles.mainFull : ""}`}>
        {activeTab === "overview" && (
          <OverviewTab overview={overview} period={period} />
        )}

        {activeTab === "mi" && (
          <MIPage session={session} periodeId={null} />
        )}

        {activeTab === "karakter" && (
          <KarakterPage
            session={session}
            {...(() => {
              // Periode mingguan disimpan sebagai satu string ("2026-08|P3") supaya bentuk state
              // tidak berubah, tapi hook Karakter tetap menerima bulan dan pekan terpisah.
              const raw = isKepsekShell ? period.period : null;
              const w = parsePekanId(raw);
              return w ? { periodeId: w.periode, pekan: w.pekan } : { periodeId: raw, pekan: null };
            })()}
          />
        )}

        {activeTab === "cw" && <CwPage session={session} tab={budayaTab} />}

        {activeTab === "sc" && <ScPage session={session} tab={budayaTab} />}

        {/* Perilaku Anak: modul tampilan-dulu, data masih contoh (lihat pa/pa.mock.js).
            Aktif untuk sekolah yang punya penanda "pa" di school_modules. */}
        {activeTab === "pa" && <PaPage session={{ ...session, school_name: overview.schoolName }} />}

        {/* Wellbeing Guru (kerangka PROTEK): laporan pimpinan, desktop-first, empat layar
            dengan drill-down per guru -- lihat catatan LwLaporanPage.jsx. */}
        {activeTab === "lw" && <LwPage session={session} />}

        {/* Screening Awal Wellbeing: yayasan, kepala unit, dan Human Capital. Tampilan dan data
            disaring per peran di dalam modul dan oleh RLS tabel sw_*. */}
        {activeTab === "sw" && <SwPage session={session} />}

        {/* Wellbeing Assessment: laporan kelompok untuk Human Capital. Pegawai memakai shell
            ponselnya sendiri (early-return di atas). Data disaring RLS tabel wa_*. */}
        {activeTab === "wa" && <WaPage session={session} />}

        {activeTab === "screening" && (
          <div className={styles.placeholder}>
            <p className={styles.placeholderTab}>{activeTab}</p>
            <p className={styles.placeholderPeriod}>
              {period.type} · {period.period}
            </p>
            <p className={styles.placeholderNote}>Modul ini belum dibangun.</p>
          </div>
        )}
      </main>
    </div>
  );
}
