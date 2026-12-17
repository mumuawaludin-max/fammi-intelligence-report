// Layar Master Tindak Lanjut (arsitektur 2.9, 7.1 langkah 3): satu baris per (indikator,
// kategori), berversi. Kategorinya tingkat perlu perhatian, atau semua tingkat bernilai bila
// template memakai tindak_lanjut.untuk = "semua" (praktik baik untuk tingkat positif). Baris dari Excel database tindak lanjut sekolah langsung
// disetujui saat diunggah; baris yang diketik di CMS menunggu persetujuan. Persetujuan dan
// penolakan lewat fungsi database. Hanya baris disetujui yang dipakai rapor. Spreadsheet master
// bisa ditarik langsung dari Google Sheet (sheetGoogle.js); hasilnya lewat jalur Excel yang sama.

import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowsClockwise, Check, FileXls, PencilSimple, X } from "@phosphor-icons/react";
import { bacaMasterTindakLanjut } from "../../../nir/lib/sumber.js";
import { daftarIndikator, tingkatTindakLanjut } from "../../../nir/lib/template.js";
import { useNir } from "./konteks.js";
import { useSekolah } from "./useSekolah.js";
import { muatMaster, muatTemplate, pastikan } from "./data.js";
import { masterPerluDitulis, periksaTulisan, pesanGalatNir, potong } from "./alat.js";
import { bukaBukuKerja, pilihSheet } from "./xlsx.js";
import { ambilSheetGoogle, daftarPerubahan, idSheetDariTautan, muatSumberSheet, simpanSumberSheet, tabSheetGoogle, tautanDariIdSheet } from "./sheetGoogle.js";
import { Chip, ChipStatus, DaftarIsu, Isian, Kartu, Kosong, Pesan, PilihBidang, Stat, Unggah } from "./ui.jsx";
import c from "./nirCms.module.css";

const SARING = [
  { nilai: "semua", label: "Semua" },
  { nilai: "menunggu_persetujuan", label: "Menunggu persetujuan" },
  { nilai: "disetujui", label: "Disetujui" },
  { nilai: "ditolak", label: "Ditolak" },
  { nilai: "kosong", label: "Belum ada" },
  { nilai: "peringatan", label: "Ada peringatan tulisan" },
];

export default function LayarTindakLanjut() {
  const { klien, beriTahu, tanya, berkasContoh } = useNir();
  const { sekolah } = useSekolah();
  const [templat, setTemplat] = useState(null);
  const [kode, setKode] = useState("");
  const [cakupan, setCakupan] = useState("umum");
  const [master, setMaster] = useState(null);
  const [muatKe, setMuatKe] = useState(0);
  const [saring, setSaring] = useState("semua");
  const [pilih, setPilih] = useState(() => new Set());
  const [sunting, setSunting] = useState(null);
  const [catatan, setCatatan] = useState("");
  const [tinjauan, setTinjauan] = useState({});
  const [galatSheet, setGalatSheet] = useState([]);
  const [sibuk, setSibuk] = useState("");
  const [tautan, setTautan] = useState("");
  const [sumberSheet, setSumberSheet] = useState(null);

  useEffect(() => {
    let batal = false;
    muatTemplate(klien).then((t) => {
      if (batal) return;
      setTemplat(t);
      setKode((k) => k || t.find((x) => x.status === "aktif")?.kode || t[0]?.kode || "");
    }).catch((e) => beriTahu(pesanGalatNir(e), "bahaya"));
    return () => { batal = true; };
  }, [klien, beriTahu]);

  const ulang = useCallback(() => setMuatKe((x) => x + 1), []);
  useEffect(() => {
    let batal = false;
    if (!kode) return undefined;
    muatMaster(klien, kode).then((m) => { if (!batal) { setMaster(m); setPilih(new Set()); } }).catch((e) => beriTahu(pesanGalatNir(e), "bahaya"));
    return () => { batal = true; };
  }, [klien, beriTahu, kode, muatKe]);

  // Link Google Sheet tersimpan untuk template dan cakupan ini.
  useEffect(() => {
    let batal = false;
    if (!kode) return undefined;
    muatSumberSheet(klien, kode, cakupan).then((r) => {
      if (batal) return;
      setSumberSheet(r);
      setTautan(tautanDariIdSheet(r?.sheet_id));
    }).catch(() => { /* tabel belum dipasang: isian tetap bisa dipakai */ });
    return () => { batal = true; };
  }, [klien, kode, cakupan, muatKe]);

  // Template acuan: versi aktif terbaru, selain itu versi terbaru.
  const acuan = useMemo(() => {
    const v = (templat ?? []).filter((t) => t.kode === kode).sort((a, b) => b.versi - a.versi);
    return (v.find((t) => t.status === "aktif") ?? v[0])?.isi ?? null;
  }, [templat, kode]);
  const jumlahTahap = acuan?.tindak_lanjut?.jumlah_tahap ?? 1;
  const schoolId = cakupan === "umum" ? null : cakupan;
  const kategori = useMemo(() => (acuan ? tingkatTindakLanjut(acuan) : []), [acuan]);
  const indikator = useMemo(() => (acuan ? daftarIndikator(acuan) : []), [acuan]);
  const barisCakupan = useMemo(() => (master ?? []).filter((m) => (m.school_id ?? null) === schoolId), [master, schoolId]);

  const matriks = useMemo(() => {
    const per = new Map();
    for (const m of barisCakupan) {
      const k = `${m.indikator}|${m.kategori}`;
      if (!per.has(k)) per.set(k, []);
      per.get(k).push(m);
    }
    const hasil = [];
    for (const i of indikator) {
      for (const t of kategori) {
        const versi = (per.get(`${i.kode}|${t.kode}`) ?? []).sort((a, b) => b.versi - a.versi);
        const terakhir = versi[0] ?? null;
        const disetujui = versi.find((v) => v.status === "disetujui") ?? null;
        const tulisan = terakhir ? terakhir.tahap.flatMap((x) => periksaTulisan(x)) : [];
        hasil.push({ kunci: `${i.kode}|${t.kode}`, indikator: i, kategori: t, versi, terakhir, disetujui, tulisan, tahapSalah: terakhir && terakhir.tahap.length !== jumlahTahap });
      }
    }
    return hasil;
  }, [barisCakupan, indikator, kategori, jumlahTahap]);

  const tampil = matriks.filter((r) => {
    if (saring === "semua") return true;
    if (saring === "kosong") return !r.terakhir;
    if (saring === "peringatan") return r.tulisan.length > 0 || r.tahapSalah;
    return r.terakhir?.status === saring;
  });
  const menunggu = matriks.filter((r) => r.terakhir?.status === "menunggu_persetujuan");
  const dipilih = menunggu.filter((r) => pilih.has(r.terakhir.id));
  const hitung = { kosong: matriks.filter((r) => !r.terakhir).length, menunggu: menunggu.length, disetujui: matriks.filter((r) => r.disetujui).length };

  async function unggahExcel(buffer, asal = "Sheet") {
    if (acuan?.sumber?.tindak_lanjut?.jalur !== "xlsx") return beriTahu("Template ini mengisi tindak lanjut lewat CMS, bukan Excel.", "bahaya");
    try {
      const bk = await bukaBukuKerja(buffer);
      await bacaTab(bk, pilihSheet(bk.sheet, acuan.sumber.tindak_lanjut.sheet), asal);
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  async function bacaTab(bk, nama, asal) {
    const { baris, galat } = bacaMasterTindakLanjut(bk.baris(nama) ?? [], acuan);
    setGalatSheet(galat);
    await tulisMaster(baris, "xlsx", `${asal} ${nama}`);
  }

  // Tombol Tarik dari Google Sheet: unduh lewat Edge Function, pastikan tab milik template ada,
  // simpan link-nya, lalu baca dengan jalur Excel yang sama (dialog konfirmasi tetap muncul
  // sebelum apa pun ditulis). Tab yang tidak ada menghentikan tarikan, tanpa cadangan tab pertama.
  async function tarikSheet() {
    if (acuan?.sumber?.tindak_lanjut?.jalur !== "xlsx") return beriTahu("Template ini mengisi tindak lanjut lewat CMS, bukan Excel.", "bahaya");
    const id = idSheetDariTautan(tautan);
    if (!id) return beriTahu("Link Google Sheet tidak dikenali. Salin dari bilah alamat browser saat spreadsheet terbuka.", "bahaya");
    setSibuk("tarik");
    try {
      const buffer = await ambilSheetGoogle(klien, id);
      const bk = await bukaBukuKerja(buffer);
      const tab = tabSheetGoogle(bk.sheet, acuan.sumber.tindak_lanjut.sheet);
      if (tab.galat) {
        setGalatSheet([]);
        return beriTahu(tab.galat, "bahaya");
      }
      try {
        await simpanSumberSheet(klien, kode, cakupan, id, true);
        setSumberSheet({ sheet_id: id, ditarik_pada: new Date().toISOString() });
      } catch {
        beriTahu("Link tidak tersimpan; isi tetap dibaca.", "info");
      }
      await bacaTab(bk, tab.nama, "Google Sheet, sheet");
    } catch (e) {
      beriTahu(e?.message || pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  // Tulis kunci yang baru atau teksnya berubah sebagai versi baru. Baris dari Excel database
  // tindak lanjut sekolah langsung disetujui sesudah ditulis (keputusan pemilik produk
  // 2026-12-17: isi berkas itu sudah ia tinjau sendiri). Persetujuannya tetap lewat
  // nir_setujui_tindak_lanjut, jadi peninjau dan waktunya tercatat. Baris yang diketik atau
  // disunting di CMS tetap menunggu persetujuan.
  async function tulisMaster(semua, sumber, asal) {
    const langsungSetujui = sumber === "xlsx";
    // Hanya kunci (indikator, kategori tindak lanjut) milik template; sisanya dilewati.
    const sah = new Set(matriks.map((r) => r.kunci));
    const baris = semua.filter((b) => sah.has(`${b.indikator}|${b.kategori}`));
    if (baris.length < semua.length) beriTahu(`${semua.length - baris.length} baris dilewati karena indikator atau kategorinya tidak dipakai tindak lanjut di template.`, "info");
    const salah = baris.filter((b) => b.tahap.length !== jumlahTahap);
    if (salah.length) return beriTahu(`${salah.length} baris jumlah tahapnya tidak sama dengan template (${jumlahTahap}).`, "bahaya");
    const tulis = masterPerluDitulis(baris, barisCakupan);
    if (!tulis.length) return beriTahu(`${asal}: ${baris.length} baris, tidak ada yang berubah.`, "aman");
    const bertanda = tulis.filter((b) => b.tahap.some((x) => periksaTulisan(x).length)).length;
    const perubahan = daftarPerubahan(tulis, new Map(indikator.map((i) => [i.kode, i])), new Map(kategori.map((t) => [t.kode, t]))).join("\n");
    const ok = await tanya(langsungSetujui
      ? { judul: `Tulis dan setujui ${tulis.length} tindak lanjut?`, isi: `${asal} berisi ${baris.length} baris. ${tulis.length} kunci baru atau berubah ditulis, langsung disetujui, dan langsung tampil di rapor orang tua, termasuk periode yang sudah terbit.${bertanda ? ` ${bertanda} baris punya peringatan tulisan.` : ""}\n${perubahan}`, aksi: "Tulis dan setujui" }
      : { judul: `Tulis ${tulis.length} versi baru?`, isi: `${asal} berisi ${baris.length} baris. ${tulis.length} kunci baru atau berubah ditulis sebagai versi baru berstatus menunggu persetujuan. Versi yang sudah disetujui tetap dipakai sampai versi baru disetujui.`, aksi: "Tulis" });
    if (!ok) return;
    const ids = [];
    try {
      for (const bagian of potong(tulis, 200)) {
        const baru = await pastikan(klien.from("nir_tindak_lanjut").insert(bagian.map((b) => ({ template_kode: kode, school_id: schoolId, indikator: b.indikator, kategori: b.kategori, versi: b.versi, tahap: b.tahap, sumber }))).select("id"));
        ids.push(...(baru ?? []).map((b) => b.id));
      }
      if (langsungSetujui) {
        for (const bagian of potong(ids, 500)) await pastikan(klien.rpc("nir_setujui_tindak_lanjut", { p_ids: bagian }));
        beriTahu(`${ids.length} tindak lanjut ditulis dan disetujui.`, "aman");
      } else {
        beriTahu(`${tulis.length} versi baru menunggu persetujuan.`, "aman");
      }
    } catch (e) {
      // Baris yang sudah tertulis tapi gagal disetujui tetap menunggu dan bisa disetujui manual.
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      ulang();
    }
  }

  async function simpanSunting() {
    const tahap = sunting.tahap.map((x) => x.trim());
    if (tahap.some((x) => !x)) return beriTahu("Setiap tahap wajib diisi.", "bahaya");
    if (tahap.some((x) => x.length > 600)) return beriTahu("Satu tahap paling panjang 600 karakter.", "bahaya");
    const r = sunting.baris;
    setSibuk("sunting");
    try {
      if (r.terakhir?.status === "menunggu_persetujuan") {
        await pastikan(klien.from("nir_tindak_lanjut").update({ tahap }).eq("id", r.terakhir.id));
      } else {
        await pastikan(klien.from("nir_tindak_lanjut").insert({ template_kode: kode, school_id: schoolId, indikator: r.indikator.kode, kategori: r.kategori.kode, versi: (r.terakhir ? Number(r.terakhir.versi) : 0) + 1, tahap, sumber: "cms" }));
      }
      beriTahu("Tersimpan, menunggu persetujuan.", "aman");
      setSunting(null);
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function setujui() {
    const salah = dipilih.filter((r) => r.tahapSalah);
    if (salah.length) return beriTahu(`${salah.length} baris jumlah tahapnya tidak sama dengan template (${jumlahTahap}). Perbaiki dulu.`, "bahaya");
    const bertanda = dipilih.filter((r) => r.tulisan.length).length;
    const ok = await tanya({
      judul: `Setujui ${dipilih.length} tindak lanjut?`,
      isi: `Teks yang disetujui langsung tampil di rapor orang tua, termasuk periode yang sudah terbit.${bertanda ? ` ${bertanda} baris punya peringatan tulisan.` : ""}`,
      aksi: "Setujui",
    });
    if (!ok) return;
    setSibuk("setujui");
    try {
      for (const bagian of potong(dipilih.map((r) => r.terakhir.id), 500)) await pastikan(klien.rpc("nir_setujui_tindak_lanjut", { p_ids: bagian }));
      beriTahu(`${dipilih.length} disetujui.`, "aman");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function tolak() {
    if (catatan.length > 1000) return beriTahu("Catatan paling panjang 1000 karakter.", "bahaya");
    const ok = await tanya({ judul: `Tolak ${dipilih.length} tindak lanjut?`, isi: "Baris ditolak tidak dipakai rapor. Versi disetujui sebelumnya, bila ada, tetap berlaku.", aksi: "Tolak", bahaya: true });
    if (!ok) return;
    setSibuk("tolak");
    try {
      for (const bagian of potong(dipilih.map((r) => r.terakhir.id), 500)) await pastikan(klien.rpc("nir_tolak_tindak_lanjut", { p_ids: bagian, p_catatan: catatan || null }));
      setCatatan("");
      ulang();
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    } finally {
      setSibuk("");
    }
  }

  async function lihatTinjauan(r) {
    try {
      const d = await pastikan(klien.rpc("nir_tindak_lanjut_tinjauan", { p_ids: r.versi.map((v) => v.id) }));
      setTinjauan((t) => ({ ...t, ...Object.fromEntries((d?.baris ?? []).map((b) => [b.id, b.catatan_peninjau])) }));
    } catch (e) {
      beriTahu(pesanGalatNir(e), "bahaya");
    }
  }

  const pilihanKode = [...new Set((templat ?? []).map((t) => t.kode))].map((k) => ({ nilai: k, label: k, keterangan: (templat ?? []).find((t) => t.kode === k)?.nama }));
  const pilihanCakupan = [{ nilai: "umum", label: "Umum (semua sekolah)" }, ...(sekolah ?? []).filter((s) => s.nir?.template_kode === kode).map((s) => ({ nilai: s.id, label: `Khusus ${s.nama ?? s.id}`, keterangan: "menimpa master umum untuk sekolah ini" }))];

  return (
    <div className={c.tumpuk}>
      <div className={c.grid3}>
        <PilihBidang label="Template" judul={pilihanKode.find((p) => p.nilai === kode)?.keterangan} nilai={kode} pilihan={pilihanKode.length ? pilihanKode : [{ nilai: "", label: "(belum ada template)" }]} onUbah={(v) => { setKode(v); setCakupan("umum"); setSunting(null); }} />
        <PilihBidang label="Cakupan" nilai={cakupan} pilihan={pilihanCakupan} onUbah={(v) => { setCakupan(v); setSunting(null); setPilih(new Set()); }} />
        <PilihBidang label="Tampilkan" nilai={saring} pilihan={SARING} onUbah={setSaring} />
      </div>
      {acuan && !acuan.tindak_lanjut?.aktif && <Pesan nada="ungu">Template ini tidak memakai tindak lanjut.</Pesan>}
      {acuan && (
        <div className={c.statGrid}>
          <Stat angka={matriks.length} label="Kunci (indikator x kategori)" />
          <Stat angka={hitung.disetujui} label="Punya versi disetujui" nada="aman" />
          <Stat angka={hitung.menunggu} label="Menunggu persetujuan" nada="peringatan" />
          <Stat angka={hitung.kosong} label="Belum ada" />
          <Stat angka={jumlahTahap} label="Tahap per kunci" />
        </div>
      )}

      {acuan?.sumber?.tindak_lanjut?.jalur === "xlsx" && (
        <Kartu judul="Tarik dari Google Sheet" sub={`Sheet ${acuan.sumber.tindak_lanjut.sheet ?? "(pertama)"}. Tekan tombol setiap kali spreadsheet berubah; Anda melihat daftar perubahannya sebelum ditulis.`}>
          <div className={c.tumpukRapat}>
            <Isian label="Link Google Sheet" bantu={'Spreadsheet wajib dibagikan "Siapa saja yang memiliki link" sebagai Pelihat. Berkas Excel di Drive juga bisa.'} nilai={tautan} onUbah={setTautan} placeholder="https://docs.google.com/spreadsheets/d/..." inputMode="url" />
            <div className={c.baris}>
              <button type="button" className={c.tombolUtama} onClick={tarikSheet} disabled={!!sibuk || !tautan.trim()}>
                <ArrowsClockwise size={16} weight="bold" aria-hidden="true" /> {sibuk === "tarik" ? "Menarik..." : "Tarik dari Google Sheet"}
              </button>
              <span className={c.kecil}>{sumberSheet?.ditarik_pada ? `Terakhir ditarik ${new Date(sumberSheet.ditarik_pada).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" })}` : "Belum pernah ditarik."}</span>
            </div>
          </div>
        </Kartu>
      )}

      {acuan?.sumber?.tindak_lanjut?.jalur === "xlsx" && (
        <Kartu judul="Atau unggah berkas Excel" sub={`Sheet ${acuan.sumber.tindak_lanjut.sheet ?? "(pertama)"}. Kunci yang baru atau teksnya berubah ditulis sebagai versi baru dan langsung disetujui.`}
          aksi={berkasContoh?.masterXlsx && <button type="button" className={`${c.tombolLembut} ${c.kecilTombol}`} onClick={() => unggahExcel(berkasContoh.masterXlsx)}>Pakai berkas pratinjau</button>}>
          <Unggah judul="Pilih berkas Excel tindak lanjut" terima=".xlsx,.xls" onBerkas={async (b) => unggahExcel(await b.arrayBuffer())} />
        </Kartu>
      )}

      {galatSheet.length > 0 && <Pesan nada="bahaya" judul="Baris bergalat tidak ditulis"><DaftarIsu isu={galatSheet} /></Pesan>}

      {acuan?.sumber?.tindak_lanjut?.jalur !== "xlsx" && berkasContoh?.masterBaris?.length > 0 && (
        <Kartu judul="Isi dari master pratinjau" sub="Hanya di pratinjau dev: mengisi semua kunci sekaligus seperti admin mengetik manual.">
          <button type="button" className={c.tombolLembut} onClick={() => tulisMaster(berkasContoh.masterBaris.map((b) => ({ indikator: b.indikator, kategori: b.kategori, tahap: b.tahap })), "cms", "Master pratinjau")}>Isi {berkasContoh.masterBaris.length} kunci</button>
        </Kartu>
      )}

      {menunggu.length > 0 && (
        <Kartu judul={`${dipilih.length} dari ${menunggu.length} baris menunggu dipilih`}>
          <div className={c.tumpukRapat}>
            <div className={c.baris}>
              <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => setPilih(new Set(menunggu.map((r) => r.terakhir.id)))}>Pilih semua menunggu</button>
              <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} onClick={() => setPilih(new Set())}>Kosongkan</button>
            </div>
            <Isian label="Catatan penolakan (opsional)" panjang rows={2} nilai={catatan} onUbah={setCatatan} />
            <div className={c.baris}>
              <button type="button" className={c.tombolUtama} onClick={setujui} disabled={!dipilih.length || !!sibuk}><Check size={16} weight="bold" aria-hidden="true" /> Setujui</button>
              <button type="button" className={c.tombolBahaya} onClick={tolak} disabled={!dipilih.length || !!sibuk}><X size={16} weight="bold" aria-hidden="true" /> Tolak</button>
            </div>
          </div>
        </Kartu>
      )}

      {master == null && kode && <p className={c.redup}>Memuat master...</p>}
      {master && !tampil.length && <Kosong>Tidak ada baris untuk saringan ini.</Kosong>}
      {tampil.map((r) => (
        <div key={r.kunci} className={c.kartuLembut}>
          <div className={c.barisAntara}>
            <div className={c.baris}>
              {r.terakhir?.status === "menunggu_persetujuan" && (
                <input type="checkbox" aria-label={`Pilih ${r.kunci}`} checked={pilih.has(r.terakhir.id)} onChange={(e) => setPilih((p) => { const n = new Set(p); if (e.target.checked) n.add(r.terakhir.id); else n.delete(r.terakhir.id); return n; })} />
              )}
              <span className={c.mono}>{r.indikator.kode}</span>
              <Chip nada={r.kategori.perlu_perhatian ? "bahaya" : "aman"}>{r.kategori.label}</Chip>
              {r.terakhir ? <ChipStatus status={r.terakhir.status} /> : <Chip nada="bahaya">belum ada</Chip>}
              {r.terakhir && <span className={c.kecil}>v{r.terakhir.versi} · {r.terakhir.sumber}</span>}
              {r.disetujui && r.terakhir?.status !== "disetujui" && <span className={c.kecil}>(v{r.disetujui.versi} disetujui masih berlaku)</span>}
              {r.tahapSalah && <Chip nada="bahaya">{r.terakhir.tahap.length} tahap, template {jumlahTahap}</Chip>}
            </div>
            <div className={c.baris}>
              {r.versi.some((v) => v.status === "ditolak") && <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`Catatan ${r.indikator.kode} ${r.kategori.label}`} onClick={() => lihatTinjauan(r)}>Catatan</button>}
              <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label={`${r.terakhir ? "Sunting" : "Isi"} ${r.indikator.kode} ${r.kategori.label}`} onClick={() => setSunting({ baris: r, tahap: Array.from({ length: jumlahTahap }, (_, i) => r.terakhir?.tahap?.[i] ?? "") })}><PencilSimple size={14} aria-hidden="true" /> {r.terakhir ? "Sunting" : "Isi"}</button>
            </div>
          </div>
          <p className={c.kecil} style={{ marginTop: 4 }}>{r.indikator.teks}</p>
          {r.terakhir && (
            <ol style={{ margin: "8px 0 0", paddingLeft: 20 }}>
              {r.terakhir.tahap.map((t, i) => <li key={i}>{t}</li>)}
            </ol>
          )}
          {r.tulisan.length > 0 && <div className={c.baris} style={{ marginTop: 6 }}>{[...new Set(r.tulisan.map((x) => x.teks))].map((x) => <Chip key={x} nada="peringatan">{x}</Chip>)}</div>}
          {r.versi.filter((v) => v.status === "ditolak" && tinjauan[v.id]).map((v) => <p key={v.id} className={c.kecil} style={{ marginTop: 4 }}>Catatan v{v.versi}: {tinjauan[v.id]}</p>)}
          {sunting?.baris.kunci === r.kunci && (
            <div className={c.tumpukRapat} style={{ marginTop: 12 }}>
              {sunting.tahap.map((t, i) => (
                <div key={i}>
                  <Isian label={`Tahap ${i + 1}`} panjang rows={2} nilai={t} onUbah={(v) => setSunting((s) => ({ ...s, tahap: s.tahap.map((x, j) => (j === i ? v : x)) }))} />
                  <div className={c.baris}>{periksaTulisan(t).map((x) => <Chip key={x.teks} nada="peringatan">{x.teks}</Chip>)}</div>
                </div>
              ))}
              <p className={c.kecil}>{r.terakhir?.status === "menunggu_persetujuan" ? "Mengubah versi yang sedang menunggu." : "Disimpan sebagai versi baru yang menunggu persetujuan."}</p>
              <div className={c.baris}>
                <button type="button" className={c.tombolUtama} onClick={simpanSunting} disabled={sibuk === "sunting"}>Simpan</button>
                <button type="button" className={c.tombolAbu} onClick={() => setSunting(null)}>Batal</button>
              </div>
            </div>
          )}
        </div>
      ))}
      {acuan && !acuan.tindak_lanjut?.aktif ? null : <p className={c.kecil}><FileXls size={14} aria-hidden="true" style={{ verticalAlign: "-2px" }} /> Peringatan tulisan mengikuti aturan penulisan: tanpa tanda pisah panjang dan tanpa kata klise.</p>}
    </div>
  );
}
