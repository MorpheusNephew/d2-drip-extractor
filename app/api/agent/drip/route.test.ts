import assert from "node:assert/strict";
import test from "node:test";
import { createRequire } from "node:module";
import { syntheticBungie } from "@/lib/destiny/synthetic-guardian";
import { GET, POST, DELETE } from "./route";
import { GET as collection } from "@/app/api/drip/route";

test("snapshot handlers isolate members and never accept a read key for management", async (t) => {
  const auth = createRequire(import.meta.url)("next-auth/next");
  let member = "";
  t.mock.method(auth, "getServerSession", async () =>
    member
      ? {
          user: { name: "Player" },
          accessToken: "synthetic-access",
          destinyMembershipType: 1,
          destinyMembershipId: member,
        }
      : null,
  );
  let offline = false;
  t.mock.method(globalThis, "fetch", (url: string) => {
    if (offline) {
      throw new Error("Synthetic outage");
    }
    return syntheticBungie(member)(url);
  });
  const request = (method: string, key = "") =>
    new Request("http://localhost/api/agent/drip", {
      method,
      headers: { "X-Drip-Action": "manage", Authorization: "Bearer " + key },
    });
  async function create(id: string) {
    member = id;
    const response = await POST(request("POST"));
    assert.equal(response.status, 201);
    const grant = await response.json();
    const snapshot = GET(request("GET", grant.key));
    assert.equal(snapshot.status, 200);
    assert.match(snapshot.headers.get("cache-control") ?? "", /no-store/);
    const data = await snapshot.json();
    assert.deepEqual(data, await (await collection()).json());
    assert.doesNotMatch(
      JSON.stringify(data),
      /synthetic-access|drip_|synthetic-provider/,
    );
    return { ...grant, data };
  }
  assert.equal((await collection()).status, 401);
  const first = await create("test");
  offline = true;
  const failed = await POST(request("POST"));
  assert.equal(failed.status, 502);
  assert.equal((await failed.json()).unchanged, true);
  assert.equal(GET(request("GET", first.key)).status, 200);
  offline = false;
  const second = await create("other");
  assert.notDeepEqual(first.data, second.data);
  member = "";
  assert.equal((await POST(request("POST", first.key))).status, 401);
  assert.equal((await DELETE(request("DELETE", first.key))).status, 401);
  assert.equal(GET(request("GET", first.key)).status, 200);
  const rotated = await create("test");
  assert.equal(GET(request("GET", first.key)).status, 401);
  assert.equal((await DELETE(request("DELETE"))).status, 200);
  assert.equal(GET(request("GET", rotated.key)).status, 401);
  assert.equal(GET(request("GET", second.key)).status, 200);
  t.mock.method(Date, "now", () => second.expiresAt);
  assert.equal(GET(request("GET", second.key)).status, 401);
});
