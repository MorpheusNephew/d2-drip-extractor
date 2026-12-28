import { createHash, randomBytes } from "node:crypto";
import type { DripResponse } from "@/types/drip";

type Snapshot = { digest: string; data: DripResponse; expiresAt: number };

// Local single-process deployment. Never retain Bungie credentials or raw keys.
const snapshots = new Map<string, Snapshot>();
const pending = new Map<string, symbol>();
const digest = (key: string) => createHash("sha256").update(key).digest("hex");

export function revoke(owner: string) {
  pending.delete(owner);
  snapshots.delete(owner);
}

// Only the latest request can publish. Revocation also cancels in-flight loads.
export async function refresh(
  owner: string,
  load: () => Promise<DripResponse>,
) {
  const attempt = Symbol();
  pending.set(owner, attempt);
  try {
    const data = await load();
    if (pending.get(owner) !== attempt) {
      return null;
    }
    return issue(owner, data);
  } finally {
    if (pending.get(owner) === attempt) {
      pending.delete(owner);
    }
  }
}

function issue(owner: string, data: DripResponse) {
  const key = "drip_" + randomBytes(32).toString("base64url");
  const lifetime = 60 * 60 * 1000;
  const expiresAt = Date.now() + lifetime;
  const hash = digest(key);
  snapshots.set(owner, { digest: hash, data, expiresAt });
  setTimeout(() => {
    if (snapshots.get(owner)?.digest === hash) {
      snapshots.delete(owner);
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
