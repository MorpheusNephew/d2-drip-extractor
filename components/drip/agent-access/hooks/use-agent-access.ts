import { useEffect, useState } from "react";

export function useAgentAccess() {
  const [grant, setGrant] = useState<{ key: string; expiresAt: number } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");

  useEffect(() => {
    if (!grant) {
      return;
    }
    const timer = window.setTimeout(() => {
      setGrant(null);
      setStatus("Export key expired. Create another to share a fresh snapshot.");
    }, Math.max(0, grant.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [grant]);

  async function manage(method: "POST" | "DELETE") {
    setPending(true);
    setStatus(
      method === "POST" ? "Refreshing your collection…" : "Revoking access…",
    );
    try {
      const response = await fetch("/api/agent/drip", {
        method,
        headers: { "X-Drip-Action": "manage" },
      });
      const result = await response.json();
      if (!response.ok) {
        setStatus(result.error);
        return;
      }
      setGrant(method === "POST" ? result : null);
      setStatus(
        method === "POST"
          ? "Key created. Copy it before leaving this page."
          : "Agent access revoked.",
      );
    } catch {
      setStatus("Could not confirm the change. Retry or revoke access.");
    } finally {
      setPending(false);
    }
  }

  async function copyKey() {
    if (!grant || grant.expiresAt <= Date.now()) {
      return;
    }
    try {
      await navigator.clipboard.writeText(grant.key);
      setStatus("Key copied.");
    } catch {
      setStatus("Clipboard unavailable. Select the key and copy it manually.");
    }
  }
  return {
    grant,
    pending,
    status,
    copyKey,
    createKey: () => manage("POST"),
    revokeKey: () => manage("DELETE"),
  };
}
