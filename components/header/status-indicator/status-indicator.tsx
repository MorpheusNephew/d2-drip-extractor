import styles from "./status-indicator.module.css";
interface StatusIndicatorProps {
  status: string;
  message: string;
}

export function StatusIndicator({ status, message }: StatusIndicatorProps) {
  const isAuthenticated = status === "authenticated";

  return (
    <div className={styles.status} data-connected={isAuthenticated}>
      <div className={styles.indicator}></div>
      <div className={styles.text}>
        <span className={styles.label}>Guardian Status</span>
        <span className={styles.message} role="status">
          {message}
        </span>
      </div>
    </div>
  );
}
