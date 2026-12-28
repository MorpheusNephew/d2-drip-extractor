"use client";

import { useGuardianSession } from "@/components/hooks";
import { Collection } from "./collection";

export function DripClient() {
  const { status, membershipId } = useGuardianSession();
  if (status !== "authenticated") {
    return null;
  }
  return <Collection key={membershipId} />;
}
