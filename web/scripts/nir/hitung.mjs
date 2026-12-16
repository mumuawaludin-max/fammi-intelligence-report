// CLI `npm run nir:hitung`: bangun dataset rapor dari bundle lokal web/nir-data-lokal/ dan
// tulis web/nir-data-lokal/hasil/dataset.json untuk pratinjau dan demo.
// Keluaran berisi nama siswa, jadi hanya ditulis ke folder bundle yang gitignored. Layar hanya
// mencetak jumlah, tidak pernah nama.
//
// Teks tindak lanjut tertutup bila ragu (aturan 6): sheet master bundle tidak membawa status, jadi
// tidak ada teks yang dianggap disetujui. Untuk demo lokal, tambahkan `-- --master-disetujui`
// supaya sheet itu ditandai disetujui secara eksplisit; keluaran mencatat pilihan itu.

import fs from "node:fs";
import path from "node:path";
import { adaBundle, DIR_BUNDLE, muatBundle, SEKOLAH_NAMA } from "./bundle.js";
import { bangunDataset } from "../../src/pages/nir/lib/dataset.js";
import { kunciBelumDisetujui, petaMasterTindakLanjut, tandaiMasterDisetujui } from "../../src/pages/nir/lib/sumber.js";
import { templateTampil } from "../../src/pages/nir/lib/template.js";

if (!adaBundle()) {
  console.error("Bundle tidak ditemukan di web/nir-data-lokal/2_data_masukan. Salin Paket Programmer ke folder itu dulu.");
  process.exit(1);
}

const tandai = process.argv.slice(2).includes("--master-disetujui");
const { template, sumber, master, galatKelengkapan } = muatBundle();
const dataset = bangunDataset(sumber, template, { sekolah_nama: SEKOLAH_NAMA });
const peta = petaMasterTindakLanjut(tandai ? tandaiMasterDisetujui(master.baris) : master.baris);

const hasil = {
  dibuat_pada: new Date().toISOString(),
  template_tampil: templateTampil(template),
  periode: dataset.periode,
  kelas: dataset.kelas,
  siswa: dataset.siswa,
  tindak_lanjut: peta,
  master_ditandai_disetujui: tandai,
  validasi: {
    galat: [...dataset.validasi.galat, ...galatKelengkapan, ...master.galat],
    peringatan: dataset.validasi.peringatan,
  },
};

const dirHasil = path.join(DIR_BUNDLE, "hasil");
fs.mkdirSync(dirHasil, { recursive: true });
const berkas = path.join(dirHasil, "dataset.json");
fs.writeFileSync(berkas, `${JSON.stringify(hasil, null, 2)}\n`, "utf8");

const p = dataset.periode;
const belum = kunciBelumDisetujui(p.kunci_tindak_lanjut_terpakai, peta).length;
console.log(`Siswa ${p.jumlah_siswa}, kelas ${p.jumlah_kelas}, Terbaik ${p.jumlah_terbaik}, Perlu Perhatian ${p.jumlah_perlu_perhatian}, Belum Lengkap ${p.jumlah_belum_lengkap}, PDF ditahan ${p.jumlah_pdf_ditahan}.`);
console.log(`Tindak lanjut ${p.jumlah_tindak_lanjut} kunci untuk ${p.jumlah_siswa_tindak_lanjut} siswa; ${p.kunci_tindak_lanjut_terpakai.length} kunci master terpakai, ${belum} belum punya master disetujui.`);
if (!tandai && belum) console.log("Sheet master bundle tidak membawa status, jadi teksnya tidak ditulis. Untuk demo lokal jalankan ulang dengan -- --master-disetujui.");
console.log(`Galat ${hasil.validasi.galat.length}, peringatan ${hasil.validasi.peringatan.length}.`);
console.log(`Ditulis ke ${path.relative(process.cwd(), berkas)}`);
if (hasil.validasi.galat.length) process.exitCode = 1;
