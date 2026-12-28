import { useSession } from "next-auth/react";

export function useGuardianSession() {
  const { data: session, status } = useSession();
  return {
    status,
    displayName: session?.user?.name ?? "Not Connected",
    membershipId: session?.destinyMembershipId,
  };
}
