import { createHash, randomBytes } from "node:crypto";
import type { DripResponse } from "@/types/drip";

type Snapshot = { digest: string; data: DripResponse; expiresAt: number };

// Local single-process deployment. Never retain Bungie credentials or raw keys.
const snapshots = new Map<string, Snapshot>();
const digest = (key: string) => createHash("sha256").update(key).digest("hex");

export function revoke(owner: string) {
  snapshots.delete(owner);
}

export function issue(owner: string, data: DripResponse) {
  const key = "drip_" + randomBytes(32).toString("base64url");
  const lifetime = 60 * 60 * 1000;
  const expiresAt = Date.now() + lifetime;
  const hash = digest(key);
  snapshots.set(owner, { digest: hash, data, expiresAt });
  setTimeout(() => {
    if (snapshots.get(owner)?.digest === hash) {
      revoke(owner);
    }
  }, lifetime).unref();
  return { key, expiresAt };
}

export function readSnapshot(authorization: string | null) {
  const key = /^Bearer (drip_[\w-]{43})$/i.exec(authorization ?? "")?.[1];
  if (!key) {
    return null;
  }
  const hash = digest(key);
  for (const snapshot of snapshots.values()) {
    if (snapshot.digest === hash && snapshot.expiresAt > Date.now()) {
      return snapshot.data;
    }
  }
  return null;
}
