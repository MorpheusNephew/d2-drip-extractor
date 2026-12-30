import { useEffect, useRef, useState } from "react";

const uncertain = "Could not confirm the change. Retry or revoke access.";

export function useAgentAccess() {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  const [copyResult, setCopyResult] = useState<{
    target: "origin" | "key";
    message: string;
  } | null>(null);
  const [grant, setGrant] = useState<{ key: string; expiresAt: number } | null>(
    null,
  );
  const [pending, setPending] = useState(false);
  const [status, setStatus] = useState("");

  // A late clipboard result must not replace a newer management or expiry notice.
  const feedback = useRef(0);

  useEffect(() => {
    if (!grant) {
      return;
    }
    const timer = window.setTimeout(() => {
      feedback.current++;
      setCopyResult(null);
      setGrant(null);
      setStatus("Export key expired. Create another to share a fresh snapshot.");
    }, Math.max(0, grant.expiresAt - Date.now()));
    return () => window.clearTimeout(timer);
  }, [grant]);

  async function manage(method: "POST" | "DELETE") {
    feedback.current++;
    setCopyResult(null);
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
      const error = typeof result.error === "string" ? result.error : uncertain;
      if (
        method === "POST" &&
        response.status === 502 &&
        result.unchanged === true
      ) {
        setStatus(error);
        return;
      }
      if (method === "DELETE" && response.ok && result.revoked === true) {
        setGrant(null);
        setStatus("Agent access revoked.");
        return;
      }
      if (
        method === "POST" &&
        response.status === 201 &&
        typeof result.key === "string" &&
        result.key &&
        Number.isFinite(result.expiresAt)
      ) {
        setGrant({ key: result.key, expiresAt: result.expiresAt });
        setStatus("Key created. Copy it before leaving this page.");
        return;
      }
      setGrant(null);
      setStatus(error);
    } catch {
      setGrant(null);
      setStatus(uncertain);
    } finally {
      setPending(false);
    }
  }

  async function copy(target: "origin" | "key") {
    const isKey = target === "key";
    const value = isKey ? grant?.key : origin;
    if (pending || !value || (isKey && grant && grant.expiresAt <= Date.now())) {
      return;
    }
    const attempt = ++feedback.current;
    setCopyResult(null);
    let message = isKey ? "Key copied." : "DRIP_URL copied.";
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      message = isKey
        ? "Clipboard unavailable. Use HTTPS or localhost, allow clipboard access in your browser and retry Copy export key."
        : "Clipboard unavailable. Select the address and copy it manually.";
    }
    if (
      feedback.current === attempt &&
      (!isKey || (grant && grant.expiresAt > Date.now()))
    ) {
      setCopyResult({ target, message });
    }
  }
  return {
    origin,
    originStatus: copyResult?.target === "origin" ? copyResult.message : "",
    grant: pending ? null : grant,
    pending,
    status: copyResult?.target === "key" ? copyResult.message : status,
    copyOrigin: () => copy("origin"),
    copyKey: () => copy("key"),
    createKey: () => manage("POST"),
    revokeKey: () => manage("DELETE"),
  };
}
