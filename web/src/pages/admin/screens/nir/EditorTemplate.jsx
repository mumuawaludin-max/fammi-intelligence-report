// Penyunting bagian template untuk wizard: instrumen, pemetaan kolom, skala, aturan, sumber
// pendukung, dan tampilan. Setiap penyunting menerima template `t` dan `ubah(jalur, nilai)`.

import { useMemo, useState } from "react";
import { Plus, Trash, Warning } from "@phosphor-icons/react";
import { jenjangDokumen } from "../../../nir/lib/validasi.js";
import { judulBerbauSekolahLain, periksaTulisan, sinonimKeTeks, teksKeSinonim } from "./alat.js";
import { kunciKelas } from "../../../nir/lib/kelas.js";
import { bacaPeran, daftarPeranPemetaan, jalurPeran } from "./pemetaan.js";
import { Centang, Chip, Isian, Pesan, PilihBidang } from "./ui.jsx";
import { Pilih } from "../katalogBuku/Pilih";
import c from "./nirCms.module.css";

const angkaAtauNull = (v) => (v === "" || v == null ? null : Number(String(v).replace(",", ".")));

// ── Instrumen ──────────────────────────────────────────────────────────────────────────────

export function EditorInstrumen({ t, ubah }) {
  const karakter = t.instrumen?.karakter ?? [];
  const set = (baru) => ubah("instrumen.karakter", baru);
  const ubahKar = (i, kunci, nilai) => set(karakter.map((k, j) => (j === i ? { ...k, [kunci]: nilai } : k)));
  const ubahInd = (i, n, kunci, nilai) => set(karakter.map((k, j) => (j === i ? { ...k, indikator: k.indikator.map((x, m) => (m === n ? { ...x, [kunci]: nilai } : x)) } : k)));
  return (
    <div className={c.tumpuk}>
      {karakter.map((k, i) => (
        <div key={i} className={c.kartuLembut}>
          <div className={c.grid3}>
            <Isian label="Kode karakter" nilai={k.kode} onUbah={(v) => ubahKar(i, "kode", v.trim())} />
            <Isian label="Nama tampil" nilai={k.nama} onUbah={(v) => ubahKar(i, "nama", v)} />
            <div className={c.bidang} style={{ justifyContent: "flex-end" }}>
              <button type="button" className={`${c.tombolBahaya} ${c.kecilTombol}`} onClick={() => set(karakter.filter((_, j) => j !== i))}>
                <Trash size={14} weight="bold" aria-hidden="true" /> Hapus karakter
              </button>
            </div>
          </div>
          <div className={c.tumpukRapat} style={{ marginTop: 10 }}>
            {(k.indikator ?? []).map((x, n) => (
              <div key={n} className={c.baris} style={{ alignItems: "flex-start" }}>
                <input className={`${c.isian} ${c.isianKecil}`} style={{ width: 110 }} aria-label="Kode indikator" value={x.kode} onChange={(e) => ubahInd(i, n, "kode", e.target.value.trim())} />
                <input className={`${c.isian} ${c.isianKecil} ${c.isi}`} aria-label="Teks indikator" value={x.teks} onChange={(e) => ubahInd(i, n, "teks", e.target.value)} />
                <button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label="Hapus indikator" onClick={() => set(karakter.map((kk, j) => (j === i ? { ...kk, indikator: kk.indikator.filter((_, m) => m !== n) } : kk)))}>
                  <Trash size={14} aria-hidden="true" />
                </button>
              </div>
            ))}
            <button type="button" className={c.tombolTeks} style={{ alignSelf: "flex-start" }} onClick={() => set(karakter.map((kk, j) => (j === i ? { ...kk, indikator: [...(kk.indikator ?? []), { kode: `${kk.kode}P${(kk.indikator ?? []).length + 1}`, teks: "" }] } : kk)))}>
              + Tambah indikator
            </button>
          </div>
        </div>
      ))}
      <button type="button" className={c.tombolLembut} style={{ alignSelf: "flex-start" }} onClick={() => set([...karakter, { kode: `K${karakter.length + 1}`, nama: "", indikator: [] }])}>
        <Plus size={16} weight="bold" aria-hidden="true" /> Tambah karakter
      </button>
    </div>
  );
}

// ── Pemetaan kolom ─────────────────────────────────────────────────────────────────────────

/**
 * @param {{ t, ubah, kolom: Array<{id: string|null, nama: string}>, usulan: object|null, sekolahPemakai: string }} props
 */
export function EditorPemetaan({ t, ubah, kolom, usulan, sekolahPemakai }) {
  const peran = useMemo(() => daftarPeranPemetaan(t), [t]);
  const pilihan = useMemo(() => [{ nilai: "", label: "(tidak dipetakan)" }, ...kolom.map((k, i) => ({ nilai: k.id ?? `judul:${i}`, label: k.nama, keterangan: k.id ?? undefined }))], [kolom]);
  const nilaiDari = (spek) => {
    if (!spek) return "";
    if (spek.id && kolom.some((k) => k.id === spek.id)) return spek.id;
    const i = kolom.findIndex((k) => k.nama === spek.judul);
    return i >= 0 ? (kolom[i].id ?? `judul:${i}`) : "";
  };
  const pasang = (p, nilai) => {
    const jalur = jalurPeran(p).join(".");
    if (!nilai) return ubah(jalur, null);
    const k = nilai.startsWith("judul:") ? kolom[Number(nilai.slice(6))] : kolom.find((x) => x.id === nilai);
    const lama = bacaPeran(t, p) ?? {};
    ubah(jalur, { ...lama, id: k.id ?? null, judul: k.nama });
  };
  const dasarUsulan = (p) => {
    if (!usulan) return null;
    const [, , grup, kode] = jalurPeran(p);
    const u = kode ? usulan.kolom?.[grup]?.[kode] : usulan.kolom?.[grup];
    return u?.dasar ?? null;
  };
  return (
    <div className={c.gulir}>
      <table className={c.tabel}>
        <thead><tr><th>Peran</th><th style={{ minWidth: 260 }}>Kolom sumber</th><th>Keterangan</th></tr></thead>
        <tbody>
          {peran.map((p) => {
            const spek = bacaPeran(t, p.peran);
            const dasar = dasarUsulan(p.peran);
            const curiga = spek?.judul && judulBerbauSekolahLain(spek.judul, sekolahPemakai);
            return (
              <tr key={p.peran}>
                <td><span className={c.tebal}>{p.label}</span>{p.wajib && <span className={c.redup}> *</span>}</td>
                <td><Pilih nilai={nilaiDari(spek)} pilihan={pilihan} onUbah={(v) => pasang(p.peran, v)} label={p.label} /></td>
                <td>
                  <div className={c.baris}>
                    {!spek && p.wajib && <Chip nada="bahaya">belum dipetakan</Chip>}
                    {dasar === "id_lama" && <Chip nada="aman">id template lama</Chip>}
                    {dasar === "judul_persis" && <Chip nada="aman">judul sama</Chip>}
                    {dasar === "judul_mirip" && <Chip nada="peringatan">judul mirip, periksa</Chip>}
                    {dasar === "judul_bawaan" && <Chip nada="peringatan">tebakan dari judul, periksa</Chip>}
                    {curiga && <Chip nada="bahaya"><Warning size={12} weight="fill" /> judul berbau sekolah lain</Chip>}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

// ── Skala ──────────────────────────────────────────────────────────────────────────────────

const PILIHAN_WARNA = [{ nilai: "hijau", label: "Hijau" }, { nilai: "merah", label: "Merah" }, { nilai: "ungu", label: "Ungu" }, { nilai: "abu", label: "Abu" }];

export function EditorSkala({ t, ubah }) {
  const skala = t.skala ?? { tingkat: [] };
  const rentang = skala.jenis === "rentang";
  const tingkat = skala.tingkat ?? [];
  const set = (baru) => ubah("skala.tingkat", baru);
  const ubahT = (i, kunci, nilai) => set(tingkat.map((x, j) => (j === i ? { ...x, [kunci]: nilai } : x)));
  return (
    <div className={c.tumpuk}>
      <div className={c.grid3}>
        <PilihBidang label="Jenis skala" nilai={skala.jenis ?? "diskret"} pilihan={[{ nilai: "diskret", label: "Diskret (nilai tetap per tingkat)" }, { nilai: "rentang", label: "Rentang (batas bawah per tingkat)" }]} onUbah={(v) => ubah("skala.jenis", v)} />
        <PilihBidang label="Format nilai sumber" nilai={t.sumber?.format_nilai ?? "otomatis"} pilihan={[{ nilai: "otomatis", label: "Otomatis" }, { nilai: "persen_0_100", label: "Persen 0 sampai 100" }, { nilai: "kode_tingkat", label: "Kode tingkat" }]} onUbah={(v) => ubah("sumber.format_nilai", v)} />
        <Isian label="Toleransi" nilai={skala.toleransi ?? ""} onUbah={(v) => ubah("skala.toleransi", angkaAtauNull(v))} />
      </div>
      <div className={c.gulir}>
        <table className={c.tabel}>
          <thead><tr><th>Kode</th><th>Label</th><th>Label di sumber</th><th>{rentang ? "Batas bawah" : "Nilai"}</th><th>Warna</th><th>Tercapai</th><th>Perlu perhatian</th><th>Belum dinilai</th><th>Keterangan</th><th /></tr></thead>
          <tbody>
            {tingkat.map((x, i) => (
              <tr key={i}>
                <td><input className={`${c.isian} ${c.isianKecil}`} style={{ width: 110 }} aria-label="Kode" value={x.kode ?? ""} onChange={(e) => ubahT(i, "kode", e.target.value.trim())} /></td>
                <td><input className={`${c.isian} ${c.isianKecil}`} style={{ width: 150 }} aria-label="Label" value={x.label ?? ""} onChange={(e) => ubahT(i, "label", e.target.value)} /></td>
                <td><input className={`${c.isian} ${c.isianKecil}`} style={{ width: 150 }} aria-label="Label sumber" value={x.label_sumber ?? ""} onChange={(e) => ubahT(i, "label_sumber", e.target.value || null)} /></td>
                <td><input className={`${c.isian} ${c.isianKecil}`} style={{ width: 80 }} aria-label="Nilai" value={(rentang ? x.min : x.nilai) ?? ""} onChange={(e) => ubahT(i, rentang ? "min" : "nilai", angkaAtauNull(e.target.value))} /></td>
                <td style={{ minWidth: 120 }}><Pilih nilai={x.warna ?? "abu"} pilihan={PILIHAN_WARNA} onUbah={(v) => ubahT(i, "warna", v)} label="Warna" /></td>
                <td><input type="checkbox" aria-label="Tercapai" checked={!!x.tercapai} onChange={(e) => ubahT(i, "tercapai", e.target.checked)} /></td>
                <td><input type="checkbox" aria-label="Perlu perhatian" checked={!!x.perlu_perhatian} onChange={(e) => ubahT(i, "perlu_perhatian", e.target.checked)} /></td>
                <td><input type="checkbox" aria-label="Belum dinilai" checked={!!x.belum_dinilai} onChange={(e) => ubahT(i, "belum_dinilai", e.target.checked)} /></td>
                <td><input className={`${c.isian} ${c.isianKecil}`} style={{ width: 200 }} aria-label="Keterangan" value={x.keterangan ?? ""} onChange={(e) => ubahT(i, "keterangan", e.target.value || null)} /></td>
                <td><button type="button" className={`${c.tombolAbu} ${c.kecilTombol}`} aria-label="Hapus tingkat" onClick={() => set(tingkat.filter((_, j) => j !== i))}><Trash size={14} aria-hidden="true" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className={c.tombolLembut} style={{ alignSelf: "flex-start" }} onClick={() => set([...tingkat.filter((x) => !x.belum_dinilai), { kode: `tingkat${tingkat.length}`, label: "", label_sumber: null, warna: "hijau", tercapai: false, perlu_perhatian: false, belum_dinilai: false, keterangan: null, ...(rentang ? { min: 0 } : { nilai: 0 }) }, ...tingkat.filter((x) => x.belum_dinilai)])}>
        <Plus size={16} weight="bold" aria-hidden="true" /> Tambah tingkat
      </button>
    </div>
  );
}

// ── Aturan ─────────────────────────────────────────────────────────────────────────────────

export function EditorAturan({ t, ubah }) {
  const a = t.aturan ?? {};
  const bilangan = (jalur) => (v) => ubah(jalur, angkaAtauNull(v));
  return (
    <div className={c.tumpuk}>
      <div className={c.grid3}>
        <PilihBidang label="Nilai akhir" nilai={a.nilai_akhir?.cara ?? "kolom"} pilihan={[{ nilai: "kolom", label: "Dari kolom sumber" }, { nilai: "rata_karakter", label: "Rata-rata karakter" }, { nilai: "rata_indikator", label: "Rata-rata indikator" }]} onUbah={(v) => ubah("aturan.nilai_akhir", { cara: v })} />
        <PilihBidang label="Nilai karakter" nilai={a.nilai_karakter?.cara ?? "kolom"} pilihan={[{ nilai: "kolom", label: "Dari kolom sumber" }, { nilai: "rata_indikator", label: "Rata-rata indikator" }]} onUbah={(v) => ubah("aturan.nilai_karakter", { cara: v })} />
        <PilihBidang label="Belum dinilai dalam rata-rata" nilai={a.belum_dinilai_dalam_rata ?? "nol"} pilihan={[{ nilai: "nol", label: "Dihitung nol" }, { nilai: "abaikan", label: "Diabaikan" }]} onUbah={(v) => ubah("aturan.belum_dinilai_dalam_rata", v)} />
        <Isian label="Badge Perlu Perhatian di bawah (persen)" nilai={a.badge?.perlu_perhatian_di_bawah_persen ?? ""} onUbah={bilangan("aturan.badge.perlu_perhatian_di_bawah_persen")} />
        <Isian label="Ambang warna bar dashboard (persen)" nilai={a.ambang_warna_bar_dashboard ?? ""} onUbah={bilangan("aturan.ambang_warna_bar_dashboard")} />
        <Isian label="Ambang karakter tercapai (0 sampai 1)" nilai={a.ambang_tercapai_karakter ?? ""} onUbah={bilangan("aturan.ambang_tercapai_karakter")} />
        <Isian label="Top karakter (1 sampai 3)" nilai={a.top_n ?? ""} onUbah={bilangan("aturan.top_n")} />
        <Isian label="Perlu perhatian di PDF (1 sampai 3)" nilai={a.maks_perlu_perhatian_pdf ?? ""} onUbah={bilangan("aturan.maks_perlu_perhatian_pdf")} />
        <Isian label="Siswa per halaman dashboard" nilai={a.per_halaman_dashboard ?? ""} onUbah={bilangan("aturan.per_halaman_dashboard")} />
        <Isian label="Tahan PDF bila proporsi dinilai kurang dari (0 sampai 1)" nilai={a.tahan_pdf?.proporsi_dinilai_kurang_dari ?? ""} onUbah={bilangan("aturan.tahan_pdf.proporsi_dinilai_kurang_dari")} />
      </div>
      <div className={c.baris}>
        <Centang label="Berita Baik wajib dari indikator tercapai" nilai={a.berita_baik_wajib_tercapai !== false} onUbah={(v) => ubah("aturan.berita_baik_wajib_tercapai", v)} />
        <Centang label="Cek silang nilai karakter dan nilai akhir" nilai={!!a.cek_silang?.aktif} onUbah={(v) => ubah("aturan.cek_silang.aktif", v)} />
        <Centang label="Tahan PDF siswa tanpa nilai akhir" nilai={a.tahan_pdf?.tanpa_nilai_akhir !== false} onUbah={(v) => ubah("aturan.tahan_pdf.tanpa_nilai_akhir", v)} />
      </div>
    </div>
  );
}

// ── Sumber pendukung: jenjang, kelengkapan, tindak lanjut ──────────────────────────────────

const daftarKeTeks = (x) => (Array.isArray(x) ? x.join("\n") : "");
const teksKeDaftar = (v) => v.split("\n").map((s) => s.trim()).filter(Boolean);

/**
 * Isian banyak baris yang menyimpan teks mentahnya sendiri. Template baru diperbarui dari hasil
 * olahan, jadi baris kosong saat menekan Enter dan baris setengah jadi tidak hilang saat mengetik.
 */
function IsianBaris({ label, awal, olah, onUbah }) {
  const [teks, setTeks] = useState(awal);
  return <Isian label={label} panjang nilai={teks} onUbah={(v) => { setTeks(v); onUbah(olah(v)); }} />;
}

/** @param {{ t, ubah, petunjuk: string[] }} props petunjuk = judul dokumen atau nama berkas contoh */
export function EditorSumberLain({ t, ubah, petunjuk }) {
  const j = t.sumber?.jenjang ?? {};
  const kel = t.sumber?.kelengkapan ?? { jalur: "cms" };
  const stl = t.sumber?.tindak_lanjut ?? { jalur: "cms" };
  const tl = t.tindak_lanjut ?? {};
  return (
    <div className={c.tumpuk}>
      <h3 className={c.kartuJudul}>Jenjang</h3>
      <div className={c.grid3}>
        <PilihBidang label="Cara membaca jenjang" nilai={j.cara ?? "pola_kelas"} pilihan={[{ nilai: "dokumen", label: "Dari nama dokumen" }, { nilai: "pola_kelas", label: "Dari label kelas" }, { nilai: "kolom", label: "Dari kolom jenjang" }, ...(j.cara === "peta_kelas" ? [{ nilai: "peta_kelas", label: "Peta kelas ke jenjang (dari paket data)" }] : [])]} onUbah={(v) => ubah("sumber.jenjang.cara", v)} />
        <IsianBaris label="Pola (satu regex per baris, grup jenjang)" awal={daftarKeTeks(j.pola)} olah={teksKeDaftar} onUbah={(v) => ubah("sumber.jenjang.pola", v)} />
        <IsianBaris label="Urutan jenjang (satu per baris, kosong = alami)" awal={daftarKeTeks(j.urutan)} olah={teksKeDaftar} onUbah={(v) => ubah("sumber.jenjang.urutan", v.length ? v : "alami")} />
      </div>
      {j.cara === "dokumen" && petunjuk?.length > 0 && (
        <div className={c.gulir}>
          <table className={c.tabel}>
            <thead><tr><th>Dokumen contoh</th><th>Jenjang terbaca</th></tr></thead>
            <tbody>{petunjuk.map((p) => { const hasil = jenjangDokumen(p, j.pola ?? []); return <tr key={p}><td>{p}</td><td>{hasil ? <Chip nada="aman">{hasil}</Chip> : <Chip nada="bahaya">tidak terbaca</Chip>}</td></tr>; })}</tbody>
          </table>
        </div>
      )}

      <EditorLabelKelas t={t} ubah={ubah} />

      <h3 className={c.kartuJudul}>Kelengkapan periode</h3>
      <div className={c.grid3}>
        <PilihBidang label="Sumber kelengkapan" nilai={kel.jalur ?? "cms"} pilihan={[{ nilai: "xlsx", label: "Sheet Excel" }, { nilai: "cms", label: "Diisi di CMS" }]} onUbah={(v) => ubah("sumber.kelengkapan", v === "xlsx" ? { nama_orang: "title_case_gelar_utuh", ...kel, jalur: "xlsx", kolom: kel.kolom ?? { kelas: "Kelas", wali_kelas: "Wali Kelas", kepala_sekolah: "Kepala Sekolah", tempat: "Tempat", tanggal: "Tanggal" } } : { ...kel, jalur: "cms" })} />
        {kel.jalur === "xlsx" && <Isian label="Nama sheet" nilai={kel.sheet ?? ""} onUbah={(v) => ubah("sumber.kelengkapan.sheet", v)} />}
        {kel.jalur === "xlsx" && <Isian label="Buang akhiran label kelas" nilai={kel.label_kelas_buang_akhiran ?? ""} onUbah={(v) => ubah("sumber.kelengkapan.label_kelas_buang_akhiran", v || undefined)} />}
        {kel.jalur === "xlsx" && ["kelas", "wali_kelas", "kepala_sekolah", "tempat", "tanggal"].map((k) => (
          <Isian key={k} label={`Judul kolom ${k.replace("_", " ")}`} nilai={kel.kolom?.[k] ?? ""} onUbah={(v) => ubah(`sumber.kelengkapan.kolom.${k}`, v)} />
        ))}
        {kel.jalur === "xlsx" && (
          <Isian
            label="Judul kolom wali kelas kedua (opsional)"
            nilai={kel.kolom?.wali_kelas_2 ?? ""}
            onUbah={(v) => ubah("sumber.kelengkapan.kolom.wali_kelas_2", v || undefined)}
          />
        )}
      </div>

      <h3 className={c.kartuJudul}>Tindak lanjut</h3>
      <div className={c.baris}>
        <Centang label="Tindak lanjut aktif" nilai={!!tl.aktif} onUbah={(v) => ubah("tindak_lanjut.aktif", v)} />
        <Centang label="Wajib disetujui sebelum terbit" nilai={tl.wajib_disetujui !== false} onUbah={(v) => ubah("tindak_lanjut.wajib_disetujui", v)} />
      </div>
      <div className={c.grid3}>
        <PilihBidang label="Tindak lanjut untuk" nilai={tl.untuk ?? "perlu_perhatian"} pilihan={[{ nilai: "semua", label: "Semua indikator (penguatan dan praktik baik)" }, { nilai: "perlu_perhatian", label: "Hanya indikator perlu perhatian" }]} onUbah={(v) => ubah("tindak_lanjut.untuk", v)} />
        <Isian label="Jumlah tahap (1 sampai 5)" nilai={tl.jumlah_tahap ?? ""} onUbah={(v) => ubah("tindak_lanjut.jumlah_tahap", angkaAtauNull(v))} />
        <PilihBidang label="Sumber master" nilai={stl.jalur ?? "cms"} pilihan={[{ nilai: "xlsx", label: "Sheet Excel" }, { nilai: "cms", label: "Diisi di CMS" }]} onUbah={(v) => ubah("sumber.tindak_lanjut", v === "xlsx" ? { cocok_indikator: "teks_persis", ...stl, jalur: "xlsx", kolom: stl.kolom ?? { indikator: "Indikator", kategori: "Rubrik", tahap: Array.from({ length: tl.jumlah_tahap ?? 1 }, (_, i) => `Tindak Lanjut ${i + 1}`) } } : { ...stl, jalur: "cms", cocok_indikator: stl.cocok_indikator ?? "kode" })} />
        <PilihBidang label="Cocokkan indikator lewat" nilai={stl.cocok_indikator ?? "kode"} pilihan={[{ nilai: "kode", label: "Kode indikator" }, { nilai: "teks_persis", label: "Teks indikator persis" }]} onUbah={(v) => ubah("sumber.tindak_lanjut.cocok_indikator", v)} />
        {stl.jalur === "xlsx" && <Isian label="Nama sheet" nilai={stl.sheet ?? ""} onUbah={(v) => ubah("sumber.tindak_lanjut.sheet", v)} />}
        {stl.jalur === "xlsx" && <Isian label="Judul kolom indikator" nilai={stl.kolom?.indikator ?? ""} onUbah={(v) => ubah("sumber.tindak_lanjut.kolom.indikator", v)} />}
        {stl.jalur === "xlsx" && <Isian label="Judul kolom kategori" nilai={stl.kolom?.kategori ?? ""} onUbah={(v) => ubah("sumber.tindak_lanjut.kolom.kategori", v)} />}
        {stl.jalur === "xlsx" && <IsianBaris label="Judul kolom tahap (satu per baris)" awal={daftarKeTeks(stl.kolom?.tahap)} olah={teksKeDaftar} onUbah={(v) => ubah("sumber.tindak_lanjut.kolom.tahap", v)} />}
        {stl.jalur === "xlsx" && <Isian label="Pola awalan tahap ({n} = nomor)" nilai={stl.awalan_tahap ?? ""} onUbah={(v) => ubah("sumber.tindak_lanjut.awalan_tahap", v || undefined)} />}
      </div>
    </div>
  );
}

// ── Tampilan ───────────────────────────────────────────────────────────────────────────────

function PeringatanTulisan({ teks }) {
  const isu = periksaTulisan(teks);
  if (!isu.length) return null;
  return <div className={c.baris}>{isu.map((x, i) => <Chip key={i} nada="peringatan">{x.teks}</Chip>)}</div>;
}

export function EditorTampilan({ t, ubah }) {
  const tp = t.tampilan ?? {};
  const label = tp.label ?? {};
  return (
    <div className={c.tumpuk}>
      <div className={c.grid3}>
        <Isian label="Judul PDF" nilai={tp.judul_pdf ?? ""} onUbah={(v) => ubah("tampilan.judul_pdf", v)} />
        <Isian label="Judul rapor web" nilai={tp.judul_web ?? ""} onUbah={(v) => ubah("tampilan.judul_web", v)} />
        <Isian label="Sapaan siswa" nilai={tp.sapaan ?? ""} onUbah={(v) => ubah("tampilan.sapaan", v)} />
        <Isian label="Nama berkas PDF ({nama})" nilai={tp.nama_berkas_pdf ?? ""} onUbah={(v) => ubah("tampilan.nama_berkas_pdf", v)} />
        <Isian label="Format kelas ({kelas}, {sekolah})" nilai={tp.format_kelas ?? ""} onUbah={(v) => ubah("tampilan.format_kelas", v)} />
      </div>
      <Isian label="Kalimat Berita Baik ({sapaan}, {indikator})" nilai={tp.berita_baik_kalimat ?? ""} onUbah={(v) => ubah("tampilan.berita_baik_kalimat", v)} />
      <PeringatanTulisan teks={tp.berita_baik_kalimat} />
      <Isian
        label="Pesan WhatsApp bawaan wali kelas"
        bantu="Wajib memuat [NAMA_SISWA] dan [LINK_LAPORAN]. Dilarang memuat [USERNAME] atau [PASSWORD]."
        panjang
        rows={7}
        nilai={tp.pesan_wa_bawaan ?? ""}
        onUbah={(v) => ubah("tampilan.pesan_wa_bawaan", v)}
      />
      <PeringatanTulisan teks={tp.pesan_wa_bawaan} />
      {!(tp.pesan_wa_bawaan ?? "").includes("[LINK_LAPORAN]") && <Pesan nada="bahaya">Pesan belum memuat [LINK_LAPORAN].</Pesan>}
      <details>
        <summary className={c.tebal} style={{ cursor: "pointer" }}>Label tampilan ({Object.keys(label).length})</summary>
        <div className={c.grid2} style={{ marginTop: 12 }}>
          {Object.entries(label).map(([k, v]) => (
            <div key={k} className={c.tumpukRapat}>
              <Isian label={k} nilai={v} onUbah={(x) => ubah(`tampilan.label.${k}`, x)} />
              <PeringatanTulisan teks={v} />
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

// ── Label kelas ─────────────────────────────────────────────────────────────────────────────

const CONTOH_KELAS = "Kelas XI MIGO 1";

/**
 * Aturan kunci kelas (template.sumber.kelas). Label kelas di dokumen nilai dan di sheet
 * kelengkapan bisa ditulis berbeda; kuncinya harus sama supaya wali kelas bertemu kelasnya.
 */
function EditorLabelKelas({ t, ubah }) {
  const k = t.sumber?.kelas ?? {};
  const [uji, setUji] = useState(CONTOH_KELAS);
  const kunci = kunciKelas(uji, k);
  return (
    <>
      <h3 className={c.kartuJudul}>Label kelas</h3>
      <p className={c.kecil}>Label kelas dari dokumen nilai dan dari sheet kelengkapan diubah jadi kunci yang sama, mis. "Kelas XI MIGO 1" dan "Kelas XI - MIGEO - 1" sama-sama XI|MIGEO|1.</p>
      <div className={c.grid3}>
        <IsianBaris label="Teks yang dibuang (satu per baris)" awal={daftarKeTeks(k.buang_teks)} olah={teksKeDaftar} onUbah={(v) => ubah("sumber.kelas.buang_teks", v)} />
        <IsianBaris label="Sinonim (satu per baris, LAMA = BARU)" awal={sinonimKeTeks(k.sinonim)} olah={teksKeSinonim} onUbah={(v) => ubah("sumber.kelas.sinonim", v)} />
        <Isian label="Coba label kelas" nilai={uji} onUbah={setUji} />
      </div>
      <div className={c.baris}>
        <Centang label="Abaikan huruf besar kecil" nilai={k.huruf_besar !== false} onUbah={(v) => ubah("sumber.kelas.huruf_besar", v)} />
        <Centang label="Potongan pertama wajib sama dengan jenjang" nilai={!!k.token_pertama_wajib_jenjang} onUbah={(v) => ubah("sumber.kelas.token_pertama_wajib_jenjang", v)} />
        <span className={c.kecil}>Kunci: {kunci ? <span className={c.mono}>{kunci}</span> : <Chip nada="bahaya">kosong</Chip>}</span>
      </div>
    </>
  );
}
