import '../../admin.css';
import { TtdRapor } from './TtdRapor';

/**
 * Pratinjau Admin CMS > Tempel TTD Rapor, HANYA di dev server (?preview=ttd-rapor). Layar ini tidak
 * memanggil Supabase sama sekali, jadi tidak perlu tiruan: cukup dibungkus akar CMS.
 */
export default function TtdRaporPreview() {
  return (
    <div className="admin-cms-root" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <TtdRapor />
    </div>
  );
}
