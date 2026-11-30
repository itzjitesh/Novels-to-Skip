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

test("retries, then falls back to other models when one is overloaded", async () => {
  const tried = [];
  globalThis.fetch = async (url) => {
    const name = decodeURIComponent(url.match(/models\/(.+):generateContent/)[1]);
    tried.push(name);
    if (name === "gemini-flash-latest") return new Response('{"error":{"code":503}}', { status: 503 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "From fallback" }] } }] }), { status: 200 });
  };
  const out = await complete({ system: "s", messages: [{ role: "user", content: "x" }] });
  assert.equal(out, "From fallback");
  assert.deepEqual(tried, ["gemini-flash-latest", "gemini-flash-latest", "gemini-flash-lite-latest"]);
});

test("skips models that don't exist on the key", async () => {
  const tried = [];
  globalThis.fetch = async (url) => {
    const name = decodeURIComponent(url.match(/models\/(.+):generateContent/)[1]);
    tried.push(name);
    if (name !== "gemini-2.5-flash") return new Response("not found", { status: 404 });
    return new Response(JSON.stringify({ candidates: [{ content: { parts: [{ text: "ok" }] } }] }), { status: 200 });
  };
  assert.equal(await complete({ system: "s", messages: [{ role: "user", content: "x" }] }), "ok");
  assert.deepEqual(tried, ["gemini-flash-latest", "gemini-flash-lite-latest", "gemini-2.5-flash"]);
});

test("turns provider failures into friendly errors", async () => {
  globalThis.fetch = async () => new Response("overloaded", { status: 503 });
  await assert.rejects(complete({ system: "s", messages: [{ role: "user", content: "x" }] }), (e) => e.status === 503 && /busy/.test(e.message));
  globalThis.fetch = async () => new Response("bad key", { status: 400 });
  await assert.rejects(complete({ system: "s", messages: [{ role: "user", content: "x" }] }), (e) => e.status === 502);
  globalThis.fetch = async () => {
    throw new Error("network down");
  };
  await assert.rejects(complete({ system: "s", messages: [{ role: "user", content: "x" }] }), (e) => e.status === 502);
});

test("parseJson finds JSON inside chatty replies", () => {
  assert.deepEqual(parseJson('Sure! ```json\n{"a":1}\n```'), { a: 1 });
  assert.throws(() => parseJson("no json here"), (e) => e.status === 502);
});
