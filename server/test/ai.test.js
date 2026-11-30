process.env.NODE_ENV = "test";
process.env.GEMINI_API_KEY = "test-key";
import { test, after } from "node:test";
import assert from "node:assert/strict";
// Imported after the env vars above are set (static imports would run first).
const { aiProvider, complete, parseJson } = await import("../src/services/ai.js");

const realFetch = globalThis.fetch;
after(() => (globalThis.fetch = realFetch));

test("picks Gemini when its key is set", () => {
  assert.equal(aiProvider(), "gemini");
});

test("sends system prompt and maps roles for Gemini", async () => {
  let sent;
  globalThis.fetch = async (url, opts) => {
    sent = { url, body: JSON.parse(opts.body), headers: opts.headers };
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "Hello reader" }] } }] }), { status: 200 });
  };
  const out = await complete({ system: "SYS", messages: [{ role: "user", content: "hi" }, { role: "assistant", content: "yo" }, { role: "user", content: "q" }] });
  assert.equal(out, "Hello reader");
  assert.match(sent.url, /generativelanguage\.googleapis\.com\/v1beta\/models\/.+:generateContent$/);
  assert.equal(sent.headers["x-goog-api-key"], "test-key");
  assert.equal(sent.body.systemInstruction.parts[0].text, "SYS");
  assert.deepEqual(sent.body.contents.map((c) => c.role), ["user", "model", "user"]);
});

test("turns provider failures into friendly errors", async () => {
  globalThis.fetch = async () => new Response("quota", { status: 429 });
  await assert.rejects(complete({ system: "s", messages: [{ role: "user", content: "x" }] }), (e) => e.status === 429);
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  await assert.rejects(complete({ system: "s", messages: [{ role: "user", content: "x" }] }), (e) => e.status === 502);
});

test("parseJson finds JSON inside chatty replies", () => {
  assert.deepEqual(parseJson('Sure! ```json\n{"a":1}\n```'), { a: 1 });
  assert.throws(() => parseJson("no json here"), (e) => e.status === 502);
});
