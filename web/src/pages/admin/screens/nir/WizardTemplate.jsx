// Wizard template laporan (arsitektur 8.3): dokumen contoh, karakter dan rubrik dari tabel Setup,
// pemetaan kolom, skala, aturan, sumber pendukung, tampilan, sidik formula, uji teks terpanjang,
// pratinjau, lalu simpan sebagai versi baru berstatus draf. Versi lama tidak pernah diubah.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowLeft, ArrowRight, Fingerprint, FloppyDisk, MagicWand, X } from "@phosphor-icons/react";
import { bacaCsv, sumberDokumenCsv } from "../../../nir/lib/csv.js";
import { instrumenDariSetup, usulkanPemetaan } from "../../../nir/lib/wizard.js";
import { validasiTemplate } from "../../../nir/lib/template.js";
import { bentukRaporPublik } from "../../../nir/lib/pratinjau.js";
import {
  daftarDokumen, daftarFolder, pesanGalat, sidikFormulaDokumen, strukturDokumen, tarikSemuaBaris,
} from "../../../nir/lib/superhuman/klien.js";
import {
  keMasukanSetup, keSumberDokumen, kolomUntukTarik, kolomUntukTarikSetup, permintaanSidik, pilihTabelSiswa, semuaPeranKolom,
} from "../../../nir/lib/superhuman/bentukSumber.js";
import { useNir } from "./konteks.js";
import { pastikan } from "./data.js";
import { kolomSetupKosong, penghalangSidikAcuan, pesanGalatNir, setel, SHA256_LARIK_KOSONG, terapkanSidik } from "./alat.js";
import { peranBelumDipetakan, terapkanUsulan } from "./pemetaan.js";
import { datasetContoh } from "./contoh.js";
import { TOKEN_PRATINJAU, ujiEkstrem } from "./pdfAlat.js";
import { EditorAturan, EditorInstrumen, EditorPemetaan, EditorSkala, EditorSumberLain, EditorTampilan } from "./EditorTemplate.jsx";
import { HasilUjiEkstrem } from "./HasilUjiEkstrem.jsx";
import { PratinjauRapor } from "./PratinjauRapor.jsx";
import { Centang, Chip, DaftarIsu, Isian, Kartu, Pesan, PilihBidang, Unggah } from "./ui.jsx";
import c from "./nirCms.module.css";

const LANGKAH = ["Dasar", "Dokumen contoh", "Karakter dan rubrik", "Pemetaan kolom", "Skala dan aturan", "Sumber pendukung", "Tampilan", "Sidik formula", "Uji dan simpan"];

/**
 * @param {{ awal: object, mode: 'baru'|'versi'|'sunting', baris: object|null, semua: object[],
 *   onSelesai: () => void, onBatal: () => void }} props
 */
export default function WizardTemplate({ awal, mode, baris, semua, onSelesai, onBatal }) {
  const { klien, beriTahu, izinkanTanpaPdf } = useNir();
  const [t, setT] = useState(() => structuredClone(awal));
  const [langkah, setLangkah] = useState(0);
  const [sekolahPemakai, setSekolahPemakai] = useState("");
  const [contoh, setContoh] = useState({ jenis: (awal.sumber?.jalur ?? []).includes("superhuman") ? "superhuman" : "csv" });
  const [folder, setFolder] = useState(null);
  const [usulan, setUsulan] = useState(null);
  const [setupHasil, setSetupHasil] = useState(null);
  const [sidik, setSidik] = useState(null);
  const [uji, setUji] = useState(null);
  const [rapor, setRapor] = useState(null);
  const [sibuk, setSibuk] = useState("");

  const ubah = useCallback((jalur, nilai) => setT((x) => setel(x, jalur, nilai)), []);
  const validasi = useMemo(() => validasiTemplate(t), [t]);
  const belum = useMemo(() => peranBelumDipetakan(t), [t]);
  const sidikTemplate = useMemo(() => JSON.stringify(t), [t]);
  const ujiSegar = uji && uji.untuk === sidikTemplate;
  const penghalangSidik = useMemo(() => penghalangSidikAcuan(t), [t]);
  const versiTerakhir = useMemo(() => Math.max(0, ...semua.filter((x) => x.kode === t.kode).map((x) => Number(x.versi))), [semua, t.kode]);
  const versiSimpan = mode === "sunting" ? Number(baris.versi) : mode === "versi" ? versiTerakhir + 1 : 1;

  const kolomContoh = useMemo(() => {
    if (contoh.jenis === "csv") return contoh.csvKolom ?? [];
    const tb = contoh.struktur?.tabel?.find((x) => x.id === contoh.tabelId);
    return (tb?.kolom ?? []).map((k) => ({ id: k.id, nama: k.nama }));
  }, [contoh]);

  const petunjukContoh = useMemo(() => {
    if (contoh.jenis === "csv") return contoh.csvNama ? [contoh.csvNama] : [];
    return (contoh.dokumen ?? []).map((d) => d.judul);
  }, [contoh]);

  // ── Superhuman ──
  const muatFolder = useCallback(async () => {
    const r = await daftarFolder(klien);
    if (!r.ok) { beriTahu(r.pesan ?? pesanGalat(r.kode), "bahaya"); return []; }
    return r.folder;
  }, [klien, beriTahu]);

  useEffect(() => {
    if (langkah !== 1 || contoh.jenis !== "superhuman" || folder != null) return undefined;
    let batal = false;
    muatFolder().then((f) => { if (!batal) setFolder(f); });
    return () => { batal = true; };
  }, [langkah, contoh.jenis, folder, muatFolder]);

  async function pilihFolder(id) {
    setContoh((x) => ({ ...x, folderId: id, dokumen: null, dokumenId: null, struktur: null, tabelId: null }));
    const r = await daftarDokumen(klien, id);
    if (!r.ok) return beriTahu(r.pesan, "bahaya");
    setContoh((x) => ({ ...x, dokumen: r.dokumen }));
  }

  async function bacaStruktur(dokumenId) {
    setSibuk("struktur");
    const r = await strukturDokumen(klien, dokumenId);
    setSibuk("");
    if (!r.ok) return beriTahu(r.pesan, "bahaya");
    const struktur = { dokumen: r.dokumen, tabel: r.tabel };
    const terpilih = pilihTabelSiswa(struktur, t)?.tabel ?? usulkanPemetaan(struktur, t, { template_lama: awal }).tabel_siswa;
    setContoh((x) => ({ ...x, dokumenId, struktur, tabelId: terpilih?.id ?? null }));
    if (terpilih) setT((x) => setel(x, "sumber.tabel_siswa", { ...(x.sumber?.tabel_siswa ?? {}), id: terpilih.id, nama: terpilih.nama }));
  }

  async function bacaSetup() {
    const ts = t.sumber?.tabel_setup;
    if (!ts?.karakter?.id || !ts?.rubrik?.id) return beriTahu("Pilih tabel Karakter dan tabel Rubrik dulu.", "bahaya");
    // Validasi di klien: kolom kosong membuat permintaan ditolak Superhuman dengan pesan yang menyesatkan.
    const kosong = kolomSetupKosong(ts);
    if (kosong.length) return beriTahu(`Pilih kelima kolom tabel Setup dulu. Belum dipilih: ${kosong.join(", ")}.`, "bahaya");
    setSibuk("setup");
    const [rk, rr] = await Promise.all([
      tarikSemuaBaris(klien, { dokumen_id: contoh.dokumenId, tabel_id: ts.karakter.id, kolom_ids: kolomUntukTarikSetup(t, "karakter") }),
      tarikSemuaBaris(klien, { dokumen_id: contoh.dokumenId, tabel_id: ts.rubrik.id, kolom_ids: kolomUntukTarikSetup(t, "rubrik") }),
    ]);
    setSibuk("");
    if (!rk.ok || !rr.ok) return beriTahu((rk.ok ? rr : rk).pesan, "bahaya");
    const h = instrumenDariSetup(keMasukanSetup({ karakter: rk.baris, rubrik: rr.baris }), ts);
    setSetupHasil(h);
    if (!h.galat.length) {
      setT((x) => setel(x, "instrumen", h.instrumen));
      beriTahu(`Terbaca ${h.instrumen.karakter.length} karakter dan ${h.instrumen.karakter.reduce((n, k) => n + k.indikator.length, 0)} indikator.`, "aman");
    }
  }

  // ── CSV ──
  async function unggahCsv(berkas) {
    const teks = await berkas.text();
    const { judul } = bacaCsv(teks);
    setContoh((x) => ({ ...x, csvNama: berkas.name, csvTeks: teks, csvKolom: judul.filter(Boolean).map((j) => ({ id: null, nama: j })) }));
  }

  function usulkan() {
    let struktur;
    if (contoh.jenis === "csv") {
      struktur = { tabel: [{ id: "grid-csvcontoh", nama: contoh.csvNama ?? "CSV", jenis: "tabel", kolom: kolomContoh.map((k, i) => ({ id: `c-csv${String(i).padStart(4, "0")}`, nama: k.nama })) }] };
    } else {
      const tb = contoh.struktur?.tabel?.find((x) => x.id === contoh.tabelId);
      struktur = { tabel: tb ? [tb] : [] };
    }
    const u = usulkanPemetaan(struktur, t, { template_lama: awal });
    setUsulan(u);
    setT((x) => terapkanUsulan(x, u, { pakaiId: contoh.jenis !== "csv" }));
    beriTahu(u.belum.length ? `${u.belum.length} peran belum ketemu kolomnya.` : "Semua peran terpetakan.", u.belum.length ? "info" : "aman");
  }

  // Tabel acuan (mis. tabel bobot kategori) ikut diawasi sidik: bila isinya berubah, terbit diblokir.
  function aturAcuan(tb, pilih) {
    setT((x) => {
      const lain = (x.sidik_formula?.tabel_acuan ?? []).filter((a) => a.tabel_id !== tb.id);
      const baru = pilih ? [...lain, { tabel_id: tb.id, nama: tb.nama, sha256: null, jumlah_baris: null, kolom_ids: (tb.kolom ?? []).map((k) => k.id) }] : lain;
      return setel(x, "sidik_formula.tabel_acuan", baru);
    });
  }

  async function rekamSidik() {
    const req = permintaanSidik(t, contoh.tabelId);
    if (!req.kolom_ids.length) return beriTahu("Belum ada kolom nilai yang punya id Superhuman.", "bahaya");
    setSibuk("sidik");
    const r = await sidikFormulaDokumen(klien, { dokumen_id: contoh.dokumenId, ...req });
    setSibuk("");
    if (!r.ok) return beriTahu(r.pesan, "bahaya");
    const tanggal = new Date().toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" });
    setT((x) => terapkanSidik(x, r, semuaPeranKolom(x), `api ${tanggal}, dokumen ${contoh.struktur?.dokumen?.judul ?? contoh.dokumenId}`));
    setSidik(r);
    beriTahu("Sidik formula terekam di template ini.", "aman");
  }

  async function jalankanUji() {
    setSibuk("uji");
    const r = await ujiEkstrem(t);
    setSibuk("");
    setUji({ ...r, untuk: sidikTemplate });
  }

  async function pratinjauContoh() {
    setSibuk("contoh");
    try {
      let dok;
      if (contoh.jenis === "csv") {
        if (!contoh.csvTeks) throw new Error("Unggah CSV contoh dulu.");
        dok = [sumberDokumenCsv(contoh.csvTeks, contoh.csvNama)];
      } else {
        const r = await tarikSemuaBaris(klien, { dokumen_id: contoh.dokumenId, tabel_id: contoh.tabelId, kolom_ids: kolomUntukTarik(t) });
        if (!r.ok) throw new Error(r.pesan);
        const judul = contoh.struktur?.dokumen?.judul ?? "";
        dok = [keSumberDokumen({ dokumen: { id: contoh.dokumenId, judul }, struktur: contoh.struktur, baris: r.baris, template: t, tabel_id: contoh.tabelId })];
      }
      const ds = datasetContoh(dok, t, contoh.jenis === "csv" ? "csv" : "superhuman");
      if (!ds.siswa.length) throw new Error(ds.validasi.galat[0]?.pesan ?? "Tidak ada siswa terbaca.");
      const s = ds.siswa.find((x) => x.perlu_perhatian?.length) ?? ds.siswa[0];
      setRapor({ rapor: bentukRaporPublik(ds, s.kunci_sumber, {}, { token: TOKEN_PRATINJAU }), galat: ds.validasi.galat, jumlah: ds.siswa.length });
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function simpan() {
    if (validasi.galat.length) return beriTahu("Template masih punya galat validasi.", "bahaya");
    const lewatPdf = izinkanTanpaPdf && uji?.pdfTersedia === false && !uji.galat.length;
    if (!ujiSegar || (!uji.lolos && !lewatPdf)) return beriTahu("Jalankan Uji teks terpanjang sampai lolos sebelum menyimpan.", "bahaya");
    if (mode === "baru" && semua.some((x) => x.kode === t.kode)) return beriTahu("Kode template sudah dipakai. Pilih kode lain.", "bahaya");
    const isi = { ...t, versi: versiSimpan };
    setSibuk("simpan");
    try {
      if (mode === "sunting") {
        await pastikan(klien.from("nir_template").update({ nama: isi.nama, isi, catatan: isi.catatan || null }).eq("id", baris.id));
      } else {
        await pastikan(klien.from("nir_template").insert({ kode: isi.kode, versi: isi.versi, nama: isi.nama, status: "draf", isi, catatan: isi.catatan || null }));
      }
      beriTahu(`Template ${isi.kode} versi ${isi.versi} tersimpan sebagai draf.`, "aman");
      onSelesai();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  const jalur = t.sumber?.jalur ?? [];
  const pilihanTabel = (contoh.struktur?.tabel ?? []).map((x) => ({ nilai: x.id, label: x.nama, keterangan: `${x.jenis} · ${x.kolom?.length ?? 0} kolom · ${x.id}` }));
  const kolomTabel = (id) => [{ nilai: "", label: "(pilih kolom)" }, ...((contoh.struktur?.tabel ?? []).find((x) => x.id === id)?.kolom ?? []).map((k) => ({ nilai: k.id, label: k.nama, keterangan: k.id }))];

  const pesanBelumAdaKolom = contoh.jenis !== "superhuman" || !contoh.struktur
    ? "Pilih dokumen contoh dulu di langkah 2."
    : !contoh.tabelId
      ? "Pilih tabel siswa di langkah 2."
      : "Tabel siswa yang dipilih tidak punya kolom. Pilih tabel lain di langkah 2.";

  const isiLangkah = [
    // 0 Dasar
    <div key="0" className={c.tumpuk}>
      <div className={c.grid2}>
        <Isian label="Nama template" nilai={t.nama} onUbah={(v) => ubah("nama", v)} />
        <Isian label="Kode template" bantu={mode === "baru" ? "Huruf kecil, angka, dan tanda hubung. Tidak bisa diganti setelah disimpan." : "Kode tetap; versi baru memakai kode yang sama."} nilai={t.kode} onUbah={(v) => ubah("kode", v.toLowerCase().replace(/[^a-z0-9-]/g, ""))} disabled={mode !== "baru"} />
        <Isian label="Sekolah pemakai (untuk memeriksa judul kolom)" nilai={sekolahPemakai} onUbah={setSekolahPemakai} placeholder="mis. SMA Contoh" />
        <Isian label="Catatan" nilai={t.catatan ?? ""} onUbah={(v) => ubah("catatan", v)} />
      </div>
      <div className={c.baris}>
        <span className={c.label}>Jalur sumber:</span>
        <Centang label="Superhuman" nilai={jalur.includes("superhuman")} onUbah={(v) => ubah("sumber.jalur", v ? [...new Set([...jalur, "superhuman"])] : jalur.filter((x) => x !== "superhuman"))} />
        <Centang label="CSV (cadangan)" nilai={jalur.includes("csv")} onUbah={(v) => ubah("sumber.jalur", v ? [...new Set([...jalur, "csv"])] : jalur.filter((x) => x !== "csv"))} />
      </div>
      <p className={c.redup}>Disimpan sebagai versi {versiSimpan}{mode === "sunting" ? " (draf yang sama)" : ""}.</p>
    </div>,

    // 1 Dokumen contoh
    <div key="1" className={c.tumpuk}>
      <PilihBidang label="Ambil contoh dari" nilai={contoh.jenis} pilihan={[{ nilai: "superhuman", label: "Folder Superhuman" }, { nilai: "csv", label: "Unggah CSV (jalur cadangan)" }]} onUbah={(v) => setContoh({ jenis: v })} />
      {contoh.jenis === "superhuman" && (
        <>
          {folder == null && <p className={c.redup}>Memuat folder...</p>}
          {folder?.length === 0 && <Pesan nada="peringatan">Folder tidak terbaca. Periksa layar Integrasi Superhuman.</Pesan>}
          {folder?.length > 0 && (
            <div className={c.grid2}>
              <PilihBidang label="Folder" nilai={contoh.folderId ?? ""} pilihan={[{ nilai: "", label: "(pilih folder)" }, ...folder.map((f) => ({ nilai: f.id, label: f.nama }))]} onUbah={(v) => v && pilihFolder(v)} />
              {contoh.dokumen && (
                <PilihBidang label="Dokumen contoh" nilai={contoh.dokumenId ?? ""} pilihan={[{ nilai: "", label: "(pilih dokumen)" }, ...contoh.dokumen.map((d) => ({ nilai: d.id, label: d.judul }))]} onUbah={(v) => v && bacaStruktur(v)} />
              )}
            </div>
          )}
          {sibuk === "struktur" && <p className={c.redup}>Membaca struktur dokumen...</p>}
          {contoh.struktur && (
            <>
              <PilihBidang label="Tabel siswa" bantu="Tabel atau view yang memuat satu baris per siswa." nilai={contoh.tabelId ?? ""} pilihan={[{ nilai: "", label: "(pilih tabel)" }, ...pilihanTabel]} onUbah={(v) => { if (!v) return; const tb = contoh.struktur.tabel.find((x) => x.id === v); setContoh((x) => ({ ...x, tabelId: v })); ubah("sumber.tabel_siswa", { ...(t.sumber?.tabel_siswa ?? {}), id: v, nama: tb?.nama }); }} />
              <p className={c.redup}>{contoh.struktur.tabel.length} tabel terbaca. {contoh.tabelId ? `Tabel siswa: ${kolomContoh.length} kolom.` : "Tabel siswa belum dipilih."}</p>
            </>
          )}
        </>
      )}
      {contoh.jenis === "csv" && (
        <>
          <Unggah judul={contoh.csvNama ?? "Pilih berkas CSV ekspor Superhuman"} keterangan="Satu berkas cukup untuk membaca judul kolom." terima=".csv,text/csv" onBerkas={unggahCsv} />
          {contoh.csvKolom && <p className={c.redup}>{contoh.csvKolom.length} kolom terbaca dari {contoh.csvNama}.</p>}
        </>
      )}
    </div>,

    // 2 Karakter dan rubrik
    <div key="2" className={c.tumpuk}>
      {contoh.jenis === "superhuman" && contoh.struktur ? (
        <Kartu judul="Tabel Setup" sub="Karakter dan rubrik dibaca dari dua tabel Setup di dokumen contoh, lalu bisa disunting.">
          <div className={c.grid2}>
            <PilihBidang label="Tabel karakter" nilai={t.sumber?.tabel_setup?.karakter?.id ?? ""} pilihan={[{ nilai: "", label: "(pilih)" }, ...pilihanTabel]} onUbah={(v) => ubah("sumber.tabel_setup.karakter", { ...(t.sumber?.tabel_setup?.karakter ?? {}), id: v, nama: contoh.struktur.tabel.find((x) => x.id === v)?.nama, kolom: t.sumber?.tabel_setup?.karakter?.kolom ?? {} })} />
            <PilihBidang label="Tabel rubrik" nilai={t.sumber?.tabel_setup?.rubrik?.id ?? ""} pilihan={[{ nilai: "", label: "(pilih)" }, ...pilihanTabel]} onUbah={(v) => ubah("sumber.tabel_setup.rubrik", { ...(t.sumber?.tabel_setup?.rubrik ?? {}), id: v, nama: contoh.struktur.tabel.find((x) => x.id === v)?.nama, kolom: t.sumber?.tabel_setup?.rubrik?.kolom ?? {} })} />
            {t.sumber?.tabel_setup?.karakter?.id && ["nama", "kode"].map((k) => (
              <PilihBidang key={`k-${k}`} label={`Kolom ${k} karakter`} nilai={t.sumber.tabel_setup.karakter.kolom?.[k] ?? ""} pilihan={kolomTabel(t.sumber.tabel_setup.karakter.id)} onUbah={(v) => ubah(`sumber.tabel_setup.karakter.kolom.${k}`, v)} />
            ))}
            {t.sumber?.tabel_setup?.rubrik?.id && ["kode", "teks", "kode_karakter"].map((k) => (
              <PilihBidang key={`r-${k}`} label={`Kolom ${k.replace("_", " ")} rubrik`} nilai={t.sumber.tabel_setup.rubrik.kolom?.[k] ?? ""} pilihan={kolomTabel(t.sumber.tabel_setup.rubrik.id)} onUbah={(v) => ubah(`sumber.tabel_setup.rubrik.kolom.${k}`, v)} />
            ))}
          </div>
          <div className={c.baris} style={{ marginTop: 12 }}>
            <button type="button" className={c.tombolLembut} onClick={bacaSetup} disabled={sibuk === "setup"}>{sibuk === "setup" ? "Membaca..." : "Baca dari tabel Setup"}</button>
          </div>
          {setupHasil?.galat?.length > 0 && <div style={{ marginTop: 12 }}><Pesan nada="bahaya" judul="Tabel Setup belum bisa dipakai"><DaftarIsu isu={setupHasil.galat} /></Pesan></div>}
        </Kartu>
      ) : (
        <Pesan nada="ungu">Jalur CSV tidak membawa tabel Setup. Isi karakter dan indikator langsung di bawah.</Pesan>
      )}
      <EditorInstrumen t={t} ubah={ubah} />
    </div>,

    // 3 Pemetaan
    <div key="3" className={c.tumpuk}>
      <div className={c.barisAntara}>
        <p className={c.redup}>{kolomContoh.length ? `${kolomContoh.length} kolom di dokumen contoh.` : pesanBelumAdaKolom}</p>
        <button type="button" className={c.tombolLembut} onClick={usulkan} disabled={!kolomContoh.length}><MagicWand size={16} weight="bold" aria-hidden="true" /> Usulkan otomatis</button>
      </div>
      {belum.length > 0 && <Pesan nada="peringatan">{belum.length} peran wajib belum dipetakan.</Pesan>}
      <EditorPemetaan t={t} ubah={ubah} kolom={kolomContoh} usulan={usulan} sekolahPemakai={sekolahPemakai} />
    </div>,

    // 4 Skala dan aturan
    <div key="4" className={c.tumpuk}>
      <Kartu judul="Skala kategori"><EditorSkala t={t} ubah={ubah} /></Kartu>
      <Kartu judul="Aturan"><EditorAturan t={t} ubah={ubah} /></Kartu>
    </div>,

    // 5 Sumber pendukung
    <EditorSumberLain key="5" t={t} ubah={ubah} petunjuk={petunjukContoh} />,

    // 6 Tampilan
    <EditorTampilan key="6" t={t} ubah={ubah} />,

    // 7 Sidik formula
    <div key="7" className={c.tumpuk}>
      {contoh.jenis !== "superhuman" || !contoh.tabelId ? (
        <Pesan nada="ungu">Sidik formula hanya bisa direkam dari dokumen Superhuman. Jalur CSV tidak membawa formula; periode dari CSV terbit dengan peringatan "sidik tidak diperiksa".</Pesan>
      ) : (
        <>
          <div className={c.barisAntara}>
            <p className={c.redup}>Rekam sidik formula kolom nilai dan tabel acuan dari dokumen contoh. Penarikan berikutnya dibandingkan dengan sidik ini; bila berbeda, terbit diblokir.</p>
            <button type="button" className={c.tombolLembut} onClick={rekamSidik} disabled={sibuk === "sidik"}><Fingerprint size={16} weight="bold" aria-hidden="true" /> {sibuk === "sidik" ? "Merekam..." : "Rekam sidik formula"}</button>
          </div>
          {(contoh.struktur?.tabel ?? []).some((x) => x.id !== contoh.tabelId) && (
            <div className={c.tumpukRapat}>
              <p className={c.kecil}>Tabel acuan yang ikut diawasi (mis. bobot kategori atau kode penilaian). Centang lalu rekam ulang sidik.</p>
              <div className={c.baris}>
                {(contoh.struktur?.tabel ?? []).filter((x) => x.id !== contoh.tabelId).map((tb) => (
                  <Centang key={tb.id} label={tb.nama} nilai={(t.sidik_formula?.tabel_acuan ?? []).some((a) => a.tabel_id === tb.id)} onUbah={(v) => aturAcuan(tb, v)} />
                ))}
              </div>
            </div>
          )}
        </>
      )}
      {penghalangSidik.length > 0 && <Pesan nada="bahaya" judul="Versi ini belum bisa diaktifkan"><ul>{penghalangSidik.map((p) => <li key={p}>{p}</li>)}</ul></Pesan>}
      <div className={c.gulir}>
        <table className={c.tabel}>
          <thead><tr><th>Kolom atau tabel</th><th>Id</th><th>Baris</th><th>Sidik</th></tr></thead>
          <tbody>
            {Object.entries(t.sidik_formula?.kolom ?? {}).map(([p, v]) => <tr key={p}><td>{p}</td><td className={c.mono}>{v.id}</td><td /><td className={c.mono}>{v.sha256 ? `${v.sha256.slice(0, 16)}...` : <Chip nada="bahaya">kosong</Chip>}</td></tr>)}
            {(t.sidik_formula?.tabel_acuan ?? []).map((a) => {
              const nol = a.sha256 != null && (a.jumlah_baris === 0 || a.sha256 === SHA256_LARIK_KOSONG);
              return (
                <tr key={a.tabel_id}>
                  <td>Tabel acuan {a.nama}</td>
                  <td className={c.mono}>{a.tabel_id}</td>
                  <td className={c.angka}>{nol ? <Chip nada="bahaya">0 baris</Chip> : a.sha256 == null ? <span className={c.redup}>belum direkam</span> : a.jumlah_baris ?? ""}</td>
                  <td className={c.mono}>{a.sha256 ? `${a.sha256.slice(0, 16)}...` : <Chip nada="bahaya">kosong</Chip>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {t.sidik_formula?.diambil_dari && <p className={c.kecil}>Diambil dari: {t.sidik_formula.diambil_dari}</p>}
      {sidik && <p className={c.kecil}>Kolom tanpa formula: {Object.values(sidik.kolom ?? {}).filter((v) => !v.ada_formula).length}</p>}
    </div>,

    // 8 Uji dan simpan
    <div key="8" className={c.tumpuk}>
      {validasi.galat.length > 0 ? (
        <Pesan nada="bahaya" judul={`${validasi.galat.length} galat validasi template`}><DaftarIsu isu={validasi.galat} /></Pesan>
      ) : (
        <Pesan nada="aman">Template lolos validasi.{validasi.peringatan.length ? ` ${validasi.peringatan.length} peringatan.` : ""}</Pesan>
      )}
      {validasi.peringatan.length > 0 && <Pesan nada="peringatan"><DaftarIsu isu={validasi.peringatan} /></Pesan>}
      <div className={c.baris}>
        <button type="button" className={c.tombolLembut} onClick={jalankanUji} disabled={sibuk === "uji"}>{sibuk === "uji" ? "Menguji..." : "Uji teks terpanjang"}</button>
        <button type="button" className={c.tombolAbu} onClick={pratinjauContoh} disabled={sibuk === "contoh"}>{sibuk === "contoh" ? "Menyusun..." : "Pratinjau dengan data contoh"}</button>
        {uji && !ujiSegar && <Chip nada="peringatan">Template berubah sejak uji terakhir</Chip>}
      </div>
      {uji && <HasilUjiEkstrem hasil={uji} izinkanTanpaPdf={izinkanTanpaPdf} />}
      {rapor && (
        <Kartu judul="Pratinjau data contoh" sub={`${rapor.jumlah} siswa terbaca dari dokumen contoh. Wali kelas dan isian periode di pratinjau ini tiruan.`}>
          {rapor.galat.length > 0 && <Pesan nada="peringatan"><DaftarIsu isu={rapor.galat} batas={5} /></Pesan>}
          <PratinjauRapor rapor={rapor.rapor} />
        </Kartu>
      )}
    </div>,
  ];

  return (
    <Kartu
      judul={mode === "sunting" ? `Sunting draf ${t.kode} v${versiSimpan}` : mode === "versi" ? `Versi baru ${t.kode} v${versiSimpan}` : "Template baru"}
      sub="Versi yang sudah aktif tidak pernah diubah. Simpan selalu menghasilkan draf; aktifkan dari daftar setelah dicek."
      aksi={<button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={onBatal}><X size={14} weight="bold" aria-hidden="true" /> Tutup</button>}
    >
      <div className={c.langkahBaris} role="tablist" aria-label="Langkah wizard">
        {LANGKAH.map((l, i) => (
          <button key={l} type="button" role="tab" aria-selected={i === langkah} className={c.langkah} data-status={i === langkah ? "aktif" : i < langkah ? "selesai" : undefined} onClick={() => setLangkah(i)}>
            <span className={c.langkahNomor}>{i + 1}</span>{l}
          </button>
        ))}
      </div>
      {isiLangkah[langkah]}
      <div className={c.barisAntara} style={{ marginTop: 20 }}>
        <button type="button" className={c.tombolAbu} onClick={() => setLangkah((x) => Math.max(0, x - 1))} disabled={langkah === 0}><ArrowLeft size={16} weight="bold" aria-hidden="true" /> Sebelumnya</button>
        {langkah < LANGKAH.length - 1 ? (
          <button type="button" className={c.tombolUtama} onClick={() => setLangkah((x) => x + 1)}>Berikutnya <ArrowRight size={16} weight="bold" aria-hidden="true" /></button>
        ) : (
          <button type="button" className={c.tombolUtama} onClick={simpan} disabled={sibuk === "simpan"}><FloppyDisk size={16} weight="bold" aria-hidden="true" /> {sibuk === "simpan" ? "Menyimpan..." : `Simpan sebagai versi ${versiSimpan}`}</button>
        )}
      </div>
    </Kartu>
  );
}
