import assert from "node:assert/strict";
import test from "node:test";
import { authConfig } from "./auth";

const profile = (memberships: unknown) => ({
  ErrorCode: 1,
  Response: {
    bungieNetUser: { membershipId: "999", displayName: "Test", profilePicturePath: "/icon" },
    destinyMemberships: memberships,
  },
});
const first = { membershipId: "111", membershipType: 1, applicableMembershipTypes: [] };
const active = { membershipId: "222", membershipType: 2, applicableMembershipTypes: [2] };

test("sign-in requires a successful profile with a usable membership", async (t) => {
  const provider = authConfig.providers[0];
  const userinfo = provider.options?.userinfo;
  assert.ok(userinfo && typeof userinfo !== "string" && userinfo.request);
  const request = userinfo.request;
  let response: Response;
  t.mock.method(globalThis, "fetch", async () => response);
  const load = async () => request({
    tokens: { access_token: "synthetic" },
    provider,
  } as Parameters<typeof request>[0]);

  for (response of [
    Response.json(profile([first]), { status: 503 }),
    Response.json({ ...profile([first]), ErrorCode: 5 }),
    Response.json({}),
    Response.json(profile([])),
    Response.json(profile([null])),
    ...[-1, 0, 254, 999].map((membershipType) =>
      Response.json(profile([{ ...first, membershipType }])),
    ),
    Response.json(profile([{ membershipId: "", membershipType: 1 }])),
    Response.json(profile([first, first])),
  ]) {
    await assert.rejects(load(), /Bungie|Destiny/);
  }

  const jwt = authConfig.callbacks.jwt;
  for (const memberships of [[first], [first, active], [{ ...active, membershipId: "333", membershipType: -1 }, active]]) {
    response = Response.json(profile(memberships));
    const token = await jwt({
      profile: await load(),
      token: { destinyMembershipId: "old" },
    } as Parameters<typeof jwt>[0]);
    assert.equal(token.destinyMembershipId, memberships.at(-1)?.membershipId);
    assert.equal(token.destinyMembershipType, memberships.at(-1)?.membershipType);
  }
});
