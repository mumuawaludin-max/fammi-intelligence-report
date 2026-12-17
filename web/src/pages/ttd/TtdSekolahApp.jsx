import { SignOut } from '@phosphor-icons/react';
import '../admin/admin.css';
import { TtdRapor } from '../admin/screens/ttdRapor/TtdRapor.jsx';
import s from './ttdSekolah.module.css';

/**
 * Shell akun sekolah berperan OperatorTtd (migration 20261217130000): satu akun per sekolah, dibuat
 * Admin Fammi di Admin CMS > Tempel TTD Rapor. Isinya hanya alat Tempel TTD yang sama dengan di
 * CMS, tanpa tombol kelola akun. Semua proses di browser; akun ini tidak membaca data sekolah.
 *
 * @param {{ session: { nama?: string, username?: string }, onLogout: () => void }} props
 */
export default function TtdSekolahApp({ session, onLogout }) {
  const nama = session?.nama || session?.username || '';
  return (
    <div className={`admin-cms-root ${s.akar}`}>
      <header className={s.bilah}>
        <span className={s.merek}>
          <img src="/favicon-512.png" alt="" width="28" height="28" />
          <span className={s.merekNama}>Fammi</span>
        </span>
        <span className={s.kanan}>
          <span className={s.sekolah} title={nama}>{nama}</span>
          <button type="button" className={s.keluar} onClick={onLogout}>
            <SignOut size={16} weight="bold" aria-hidden="true" /> Keluar
          </button>
        </span>
      </header>
      <main className={s.isi}>
        <TtdRapor namaSekolah={nama} />
      </main>
    </div>
  );
}
