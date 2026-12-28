import assert from "node:assert/strict";
import test from "node:test";
import { generateOutfit } from "./provider";

test("provider receives only styling data and returns verified selections", async (t) => {
  const request = {
    key: "synthetic-secret",
    provider: "OpenAI" as const,
    model: "test",
    theme: "ice",
    catalog: {
      guardian: "Titan",
      slots: [{ slot: "helmet" as const, armor: "Ice", ornaments: [] }],
      shaders: ["Snow"],
    },
  };
  t.mock.method(globalThis, "fetch", async (url: string, init: RequestInit) => {
    assert.equal(url, "https://api.openai.com/v1/responses");
    assert.equal(
      new Headers(init.headers).get("authorization"),
      "Bearer synthetic-secret",
    );
    assert.doesNotMatch(String(init.body), /synthetic-secret/);
    const look = {
      name: "Winter",
      concept: "Cool",
      pieces: [{ slot: "helmet", ornament: -1, shader: 0 }],
    };
    return Response.json({
      output: [{ type: "message", content: [{ text: JSON.stringify(look) }] }],
    });
  });
  const result = await generateOutfit(request);
  assert.equal(result.pieces[0].shader, "Snow");
  assert.equal(result.pieces[0].ornament, null);
});
