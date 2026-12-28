import styles from "./empty-state.module.css";
export function EmptyState() {
  return (
    <div className={styles.panel}>
      <p className={styles.message}>
        No data returned from <code className={styles.code}>/api/drip</code>.
      </p>
    </div>
  );
}
