"use client";

import styles from "./header.module.css";
import { useGuardianSession } from "@/components/hooks";
import { AuthButton } from "./auth-button";
import { StatusIndicator } from "./status-indicator";

export function Header() {
  const { status, displayName } = useGuardianSession();

  return (
    <header className={styles.header}>
      <div className={styles.content}>
        <StatusIndicator status={status} message={displayName} />
        <AuthButton status={status} />
      </div>
    </header>
  );
}
