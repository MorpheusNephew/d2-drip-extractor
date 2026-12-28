import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";
import { syntheticBungie } from "@/lib/destiny/synthetic-guardian";
import * as agent from "@/app/api/agent/drip/route";
import { GET } from "./route";

test("upstream errors cannot masquerade as exports or replace a valid snapshot", async (t) => {
  const auth = createRequire(import.meta.url)("next-auth/next");
  t.mock.method(auth, "getServerSession", async () => ({
    user: { name: "Player" },
    destinyMembershipType: 1,
    destinyMembershipId: "test",
    accessToken: "synthetic-access",
  }));
  const fixture = syntheticBungie();
  let failure: { path: string; payload: unknown; status: number } | undefined;
  t.mock.method(globalThis, "fetch", (url: string) => {
    if (failure && new URL(url).pathname === failure.path) {
      return Response.json(failure.payload, { status: failure.status });
    }
    return fixture(url);
  });
  const logs = t.mock.method(console, "error", () => {});
  const refresh = () => agent.POST(new Request("http://localhost/api/agent/drip", {
    method: "POST",
    headers: { "X-Drip-Action": "manage" },
  }));
  const initial = await refresh();
  assert.equal(initial.status, 201);
  const { key } = await initial.json();
  const read = () => agent.GET(new Request("http://localhost/api/agent/drip", {
    headers: { Authorization: "Bearer " + key },
  }));
  const original = await read().json();
  const profilePath = "/Platform/Destiny2/1/Profile/test/";
  for (failure of [
    ...[false, [], {}, { characters: { data: {} } }].map((profile) => ({
      path: profilePath,
      status: 200,
      payload: { ErrorCode: 1, Response: profile },
    })),
    { path: "/collectibles", status: 503, payload: { message: "private upstream detail" } },
    { path: "/items", status: 200, payload: { invalid: {} } },
    { path: "/plugs", status: 200, payload: { 1: null } },
    { path: profilePath, status: 200, payload: { ErrorCode: 5, Response: {} } },
    { path: "/Platform/Destiny2/Manifest", status: 200, payload: { ErrorCode: 1 } },
  ]) {
    const response = await GET();
    assert.equal(response.status, 500, failure.path);
    assert.doesNotMatch(await response.text(), /private upstream detail|synthetic-access/);
    assert.equal((await refresh()).status, 502);
    assert.deepEqual(await read().json(), original);
  }
  assert.doesNotMatch(JSON.stringify(logs.mock.calls.map((call) => call.arguments)), /private upstream detail|synthetic-access/);
  failure = {
    path: profilePath,
    status: 200,
    payload: {
      ErrorCode: 1,
      Response: {
        characters: { data: {} },
        profileCollectibles: { data: { collectibles: {} } },
      },
    },
  };
  const empty = await GET();
  assert.equal(empty.status, 200);
  assert.deepEqual((await empty.json()).characterArmorDrip, []);
  failure = undefined;
  assert.deepEqual(await (await GET()).json(), original);
});
