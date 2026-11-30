import config from "../config.js";
import { HttpError } from "../utils/http.js";

const DEFAULT_MODELS = {
  // An alias Google keeps pointed at its current Flash model, which is on the free tier.
  gemini: "gemini-flash-latest",
  anthropic: "claude-haiku-5-5",
};

/** Which AI provider is configured, or null if AI is off. */
export function aiProvider() {
  const want = config.aiProvider.toLowerCase();
  if (want === "gemini" && config.geminiApiKey) return "gemini";
  if (want === "anthropic" && config.anthropicApiKey) return "anthropic";
  if (config.geminiApiKey) return "gemini";
  if (config.anthropicApiKey) return "anthropic";
  return null;
}

const model = (provider) => config.aiModel || DEFAULT_MODELS[provider];

async function callGemini({ system, messages, maxTokens, json, temperature }) {
  const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model("gemini"))}:generateContent`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-goog-api-key": config.geminiApiKey },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      generationConfig: { maxOutputTokens: maxTokens, temperature, ...(json ? { responseMimeType: "application/json" } : {}) },
    }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw await providerError(res, "Gemini");
  const data = await res.json();
  return (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text || "").join("");
}

async function callAnthropic({ system, messages, maxTokens, temperature }) {
  const res = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "content-type": "application/json", "x-api-key": config.anthropicApiKey, "anthropic-version": "2023-06-01" },
    body: JSON.stringify({ model: model("anthropic"), max_tokens: maxTokens, temperature, system, messages }),
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw await providerError(res, "Anthropic");
  const data = await res.json();
  return (data.content ?? []).filter((b) => b.type === "text").map((b) => b.text).join("");
}

async function providerError(res, name) {
  const body = await res.text().catch(() => "");
  if (!config.isTest) console.error(`${name} API error`, res.status, body.slice(0, 500));
  if (res.status === 429) return new HttpError(429, "The AI is busy right now. Please try again in a minute.");
  return new HttpError(502, "The AI couldn't answer right now. Please try again.");
}

/**
 * Sends a conversation to whichever provider is configured and returns the reply text.
 * messages: [{ role: "user" | "assistant", content }]
 */
export async function complete({ system, messages, maxTokens = 800, json = false, temperature = 0.6 }) {
  const provider = aiProvider();
  if (!provider) throw new HttpError(503, "AI isn't set up on this site yet.");
  try {
    const call = provider === "gemini" ? callGemini : callAnthropic;
    const text = await call({ system, messages, maxTokens, json, temperature });
    if (!text.trim()) throw new HttpError(502, "The AI returned an empty answer. Please try again.");
    return text.trim();
  } catch (err) {
    if (err instanceof HttpError) throw err;
    if (!config.isTest) console.error("AI request failed:", err.message);
    throw new HttpError(502, "The AI couldn't answer right now. Please try again.");
  }
}

/** Pulls the first JSON object out of a model reply. */
export function parseJson(text) {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new HttpError(502, "The AI returned something unreadable. Please try again.");
  try {
    return JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new HttpError(502, "The AI returned something unreadable. Please try again.");
  }
}
