"use client";

import styles from "./auth-button.module.css";
import { signIn, signOut } from "next-auth/react";

interface AuthButtonProps {
  status: string;
}

export function AuthButton({ status }: AuthButtonProps) {
  if (status === "loading") {
    return null;
  }

  if (status === "authenticated") {
    return (
      <button onClick={() => signOut()} className={styles.signOut}>
        Sign Out
      </button>
    );
  }

  return (
    <button onClick={() => signIn("bungie")} className={styles.signIn}>
      Connect with Bungie
    </button>
  );
}
