import '../../admin.css';
import { TtdRapor } from './TtdRapor';
import TtdSekolahApp from '../../../ttd/TtdSekolahApp.jsx';

/**
 * Pratinjau Tempel TTD Rapor, HANYA di dev server. ?preview=ttd-rapor memuat layar Admin CMS dengan
 * akun sekolah tiruan di memori (create-user tidak dipanggil); &tampilan=sekolah memuat shell akun
 * sekolah berperan OperatorTtd.
 */
export default function TtdRaporPreview() {
  const tampilan = new URLSearchParams(window.location.search).get('tampilan');
  if (tampilan === 'sekolah') {
    return <TtdSekolahApp session={{ nama: 'SD Contoh Fiktif', username: 'sdcontohfiktif.ttd' }} onLogout={() => window.alert('Keluar (pratinjau)')} />;
  }
  return (
    <div className="admin-cms-root" style={{ minHeight: '100vh', background: 'var(--bg)' }}>
      <TtdRapor klienAkun={klienTiruan} />
    </div>
  );
}

// Klien Supabase tiruan: hanya bentuk panggilan yang dipakai AkunSekolah.jsx.
const akun = [{ id: 'u1', username: 'smpcontoh.ttd', nama: 'SMP Contoh', peran: 'OperatorTtd' }];
const pin = () => String(Math.floor(Math.random() * 1e6)).padStart(6, '0');
const tunda = (x) => new Promise((r) => setTimeout(() => r(x), 300));

const klienTiruan = {
  from() {
    const saring = [];
    const q = {
      select() { return q; },
      eq(k, v) { saring.push((a) => a[k] === v); return q; },
      in(k, vs) { saring.push((a) => vs.includes(a[k])); return q; },
      order() { return q; },
      then(ok, gagal) {
        const data = akun.filter((a) => saring.every((f) => f(a))).sort((a, b) => a.nama.localeCompare(b.nama));
        return tunda({ data, error: null }).then(ok, gagal);
      },
    };
    return q;
  },
  functions: {
    async invoke(_nama, { body }) {
      if (body.users) {
        const u = body.users[0];
        const baru = { id: `u${Date.now()}`, username: u.username, nama: u.nama, peran: u.peran };
        akun.push(baru);
        return tunda({ data: { ok: true, results: [{ ok: true, username: u.username, password: pin(), user_id: baru.id }] }, error: null });
      }
      if (body.reset_users) return tunda({ data: { ok: true, results: [{ ok: true, username: body.reset_users[0].username, password: pin() }] }, error: null });
      if (body.delete_user_id) {
        const i = akun.findIndex((a) => a.id === body.delete_user_id);
        if (i >= 0) akun.splice(i, 1);
        return tunda({ data: { ok: true, id: body.delete_user_id }, error: null });
      }
      return { data: null, error: new Error('tiruan: body tidak dikenal') };
    },
  },
};
