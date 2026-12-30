"use client";
import styles from "./agent-access.module.css";
import { useAgentAccess } from "./hooks";

export function AgentAccess() {
  const {
    origin,
    originStatus,
    grant,
    pending,
    status,
    copyOrigin,
    copyKey,
    createKey,
    revokeKey,
  } = useAgentAccess();

  return (
    <details className={styles.panel}>
      <summary className={styles.heading}>Connect an external agent</summary>
      <p className={styles.description}>
        Ask your own agent to style your Guardian using a read-only snapshot.
        Anyone with the key can download your full export, including character
        IDs, equipment, owned cosmetics and wishlist. They can’t equip gear.
        The built-in Outfit stylist uses a separate AI provider key.
      </p>
      <div className={styles.steps}>
        <section>
          <h3>1. Copy the app address</h3>
          <p>
            Your agent must be able to reach this address. Localhost means
            the machine or container running the agent.
          </p>
          <label className={styles.label}>
            DRIP_URL
            <input
              readOnly
              value={origin}
              onFocus={(event) => event.target.select()}
              className={styles.field}
            />
          </label>
          <button className={styles.copy} disabled={pending} onClick={copyOrigin}>
            Copy DRIP_URL
          </button>
          <p role="status">{originStatus}</p>
        </section>
        <section>
          <h3>2. Create your DRIP_KEY</h3>
          <p>
            Replace the key to refresh the snapshot and invalidate the old key.
            Access lasts one hour, even after sign-out, unless revoked or the
            server restarts. Revoking won’t erase downloaded copies.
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
          <p role="status">{status}</p>
          {grant && (
            <>
              <label className={styles.label}>
                Export key · expires{" "}
                {new Date(grant.expiresAt).toLocaleTimeString()}
                <input
                  type="password"
                  readOnly
                  value={grant.key}
                  onFocus={(event) => event.target.select()}
                  className={styles.field}
                />
              </label>
              <button className={styles.copy} onClick={copyKey}>
                Copy export key
              </button>
            </>
          )}
        </section>
        <section>
          <h3>3. Configure your agent</h3>
          <p>
            Set both environment variables in your agent launcher. Store the
            key as a secret. Keep it out of prompts and URLs.
          </p>
          <code className={styles.example}>
            DRIP_URL=&lt;app origin&gt;<br />
            DRIP_KEY=&lt;export key&gt;
          </code>
          <p>
            Restart the agent. If it can’t connect, check the server and port.
            For a 401, replace the key and update the secret.
          </p>
          <a
            className={styles.guide}
            href="https://github.com/MorpheusNephew/d2-drip-extractor#connect-an-external-agent"
            target="_blank"
            rel="noopener noreferrer"
          >
            Setup guide and connection test (new tab)
          </a>
        </section>
      </div>
      <p className={styles.prompt}>
        <strong>Try asking</strong> “Read /api/agent/drip at DRIP_URL using
        DRIP_KEY as the Bearer token. Style my Hunter as a winter scout with
        owned shaders and ornaments. Keep my exotic helmet.”
      </p>
    </details>
  );
}
