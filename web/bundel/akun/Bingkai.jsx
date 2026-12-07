import DemoBilah from "../../src/pages/demo/DemoBilah";
import styles from "../../src/pages/demo/DemoModeBar.module.css";

/** Bilah demo yang sama dengan tampilan akun demo di aplikasi, tanpa pemeriksaan sesi ke server. */
export default function Bingkai({ sistem, label, onKembali, children }) {
  return (
    <div className={styles.aplikasi}>
      <DemoBilah sistem={sistem} label={label} onKembali={onKembali} />
      <div className={styles.isi}>{children}</div>
    </div>
  );
}
