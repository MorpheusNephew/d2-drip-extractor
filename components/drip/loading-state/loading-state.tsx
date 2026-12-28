import styles from "./loading-state.module.css";
export function LoadingState() {
  return (
    <div className={styles.panel}>
      <div className={styles.spinner}>
        <div className={styles.track}></div>
        <div className={styles.ring}></div>
      </div>
      <p className={styles.message}>Scanning Guardian cosmetics…</p>
    </div>
  );
}
