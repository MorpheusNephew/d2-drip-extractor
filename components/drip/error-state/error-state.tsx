import styles from "./error-state.module.css";
interface ErrorStateProps {
  error: string;
}

export function ErrorState({ error }: ErrorStateProps) {
  return (
    <div className={styles.panel}>
      <p className={styles.heading}>⚠️ Error</p>
      <p className={styles.message}>{error}</p>
      <button
        type="button"
        className={styles.retry}
        onClick={() => window.location.reload()}
      >
        Retry collection
      </button>
    </div>
  );
}
