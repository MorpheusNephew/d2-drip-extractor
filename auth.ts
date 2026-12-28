import type { NextAuthOptions } from "next-auth";
import BungieProvider from "next-auth/providers/bungie";
import {
  BUNGIE_API_KEY,
  BUNGIE_CLIENT_ID,
  BUNGIE_PLATFORM,
  BUNGIE_SECRET,
} from "@/lib/bungie";

// BungieMembershipType Tiger platforms. None, All and BungieNext cannot identify a Destiny profile.
const destinyPlatforms = new Set([1, 2, 3, 4, 5, 6, 10]);

function selectMembership(value: unknown) {
  const memberships: unknown[] = Array.isArray(value) ? value : [];
  for (const candidate of memberships) {
    if (!candidate || typeof candidate !== "object") {
      continue;
    }
    if (
      memberships.length > 1 &&
      (!("applicableMembershipTypes" in candidate) ||
        !Array.isArray(candidate.applicableMembershipTypes) ||
        !candidate.applicableMembershipTypes.length)
    ) {
      continue;
    }
    if (
      "membershipId" in candidate &&
      typeof candidate.membershipId === "string" &&
      /^[1-9][0-9]*$/.test(candidate.membershipId) &&
      "membershipType" in candidate &&
      typeof candidate.membershipType === "number" &&
      destinyPlatforms.has(candidate.membershipType)
    ) {
      return {
        membershipId: candidate.membershipId,
        membershipType: candidate.membershipType,
      };
    }
  }
  throw new Error("No usable Destiny membership");
}

export const authConfig = {
  providers: [
    BungieProvider({
      clientId: BUNGIE_CLIENT_ID,
      clientSecret: BUNGIE_SECRET,
      authorization: { params: { scope: "" } },
      httpOptions: {
        headers: {
          "X-API-Key": BUNGIE_API_KEY,
        },
      },
      userinfo: {
        async request({ tokens, provider }) {
          const headers = new Headers(
            provider.httpOptions?.headers as HeadersInit | undefined
          );

          headers.append("authorization", `Bearer ${tokens.access_token}`);

          const response = await fetch(
            "https://www.bungie.net/platform/User/GetMembershipsForCurrentUser",
            { headers, cache: "no-store" }
          );
          if (!response.ok) {
            throw new Error("Bungie profile request failed");
          }
          const profile = await response.json();
          const user = profile?.Response?.bungieNetUser;
          if (
            profile?.ErrorCode !== 1 ||
            !user?.membershipId ||
            typeof user.profilePicturePath !== "string"
          ) {
            throw new Error("Invalid Bungie profile");
          }
          selectMembership(profile.Response.destinyMemberships);
          return profile;
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ account, token, profile }) {
      if (account) {
        token.accessToken = account.access_token;
        token.refreshToken = account.refresh_token;
        token.accessTokenExpiresAt = account.expires_at * 1000;

        const refreshTokenExpiration = new Date();
        refreshTokenExpiration.setSeconds(
          refreshTokenExpiration.getSeconds() + account.refresh_expires_in
        );
        token.refreshTokenExpiresAt = refreshTokenExpiration.getTime();
      }

      if (profile) {
        const destinyMembership = selectMembership(profile.Response?.destinyMemberships);
        token.destinyMembershipId = destinyMembership.membershipId;
        token.destinyMembershipType = destinyMembership.membershipType;
      }

      // If access token is expired, refresh it
      if (
        token.accessTokenExpiresAt &&
        token.accessTokenExpiresAt < Date.now() &&
        token.refreshToken &&
        token.refreshTokenExpiresAt &&
        token.refreshTokenExpiresAt > Date.now()
      ) {
        const response = await fetch(`${BUNGIE_PLATFORM}/app/oauth/token/`, {
          method: "POST",
          headers: {
            "Content-Type": "application/x-www-form-urlencoded",
            "X-API-Key": BUNGIE_API_KEY,
          },
          body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: token.refreshToken!,
            client_id: BUNGIE_CLIENT_ID,
            client_secret: BUNGIE_SECRET,
          }),
        });

        if (!response.ok) {
          throw new Error("Failed to refresh access token");
        }

        const updateTokenInfo = await response.json();

        const accessTokenExpiration = new Date();
        accessTokenExpiration.setSeconds(
          accessTokenExpiration.getSeconds() + updateTokenInfo.expires_in
        );

        token.accessToken = updateTokenInfo.access_token;
        token.accessTokenExpiresAt = accessTokenExpiration.getTime();

        const refreshTokenExpiration = new Date();
        refreshTokenExpiration.setSeconds(
          refreshTokenExpiration.getSeconds() +
            updateTokenInfo.refresh_expires_in
        );

        token.refreshToken = updateTokenInfo.refresh_token;
        token.refreshTokenExpiresAt = refreshTokenExpiration.getTime();
      }

      return token;
    },
    async session({ session, token }) {
      session.accessToken = token?.accessToken;
      session.destinyMembershipId = token?.destinyMembershipId;
      session.destinyMembershipType = token?.destinyMembershipType;

      return session;
    },
  },
} satisfies NextAuthOptions;
