import { useSession } from "next-auth/react";

export function useGuardianSession() {
  const { data: session, status } = useSession();
  let displayName = "Checking session…";
  if (status === "authenticated") {
    displayName = session.user?.name?.trim() || "Signed in";
  } else if (status === "unauthenticated") {
    displayName = "Not Connected";
  }

  return {
    status,
    displayName,
    membershipId: session?.destinyMembershipId,
  };
}
