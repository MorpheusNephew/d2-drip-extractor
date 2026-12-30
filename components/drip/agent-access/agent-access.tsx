"use client";
import styles from "./agent-access.module.css";
import { useAgentAccess } from "./hooks";

export function AgentAccess() {
  const { grant, pending, status, copyKey, createKey, revokeKey } =
    useAgentAccess();
  return (
    <details className={styles.panel}>
      <summary className={styles.heading}>Connect an external agent</summary>
      <p className={styles.description}>
        Create a read-only snapshot of your full cosmetics export, including
        character IDs. Anyone with this key can read it for one hour, even after
        you sign out. Creating a new key replaces the previous one. Restarting
        the server clears access.{" "}
        <a
          className={styles.guide}
          href="https://github.com/MorpheusNephew/d2-drip-extractor#connect-an-external-agent"
          target="_blank"
          rel="noopener noreferrer"
        >
          Set up DRIP_URL and DRIP_KEY (opens in a new tab)
        </a>
      </p>
      <div className={styles.actions}>
        <button
          disabled={pending}
          onClick={createKey}
          className={styles.create}
        >
          Create or replace key
        </button>
        <button
          disabled={pending}
          onClick={revokeKey}
          className={styles.revoke}
        >
          Revoke access
        </button>
      </div>
      <p role="status" className={styles.status}>
        {status}
      </p>
      {grant && (
        <div className={styles.grant}>
          <label className={styles.label}>
            Export key · expires{" "}
            {new Date(grant.expiresAt).toLocaleTimeString()}
            <input
              type="password"
              readOnly
              value={grant.key}
              onFocus={(event) => event.target.select()}
              className={styles.key}
            />
          </label>
          <button className={styles.copy} onClick={copyKey}>
            Copy export key
          </button>
          <p>
            Save the key in your agent’s secret store as DRIP_KEY. Send this
            request from a machine that can reach this app.
          </p>
          <pre className={styles.command}>
            {'curl -H "Authorization: Bearer $DRIP_KEY" ' +
              window.location.origin +
              "/api/agent/drip"}
          </pre>
        </div>
      )}
    </details>
  );
}
