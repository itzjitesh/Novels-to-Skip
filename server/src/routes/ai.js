import { Router } from "express";
import mongoose from "mongoose";
import rateLimit from "express-rate-limit";
import config from "../config.js";
import Book from "../models/Book.js";
import { requireAuth } from "../middleware/auth.js";
import { aiProvider, complete, parseJson } from "../services/ai.js";
import { CARD_FIELDS, toCard } from "../services/books.js";
import { asyncHandler, HttpError, notFound } from "../utils/http.js";
import { aiAskSchema, aiDraftSchema, aiRecommendSchema } from "../validation.js";

const router = Router();

/** Hourly limits: signed-in readers get more than guests. */
const limiter = (guest, member, what) =>
  rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: (req) => (config.isTest ? 1000 : req.user ? member : guest),
    keyGenerator: (req) => (req.user ? `u:${req.user._id}` : `ip:${req.ip}`),
    standardHeaders: "draft-7",
    legacyHeaders: false,
    message: (req) => ({
      error: req.user ? `You've reached this hour's limit for ${what}. Try again later.` : `You've reached the guest limit for ${what}. Log in for more.`,
    }),
  });

router.get("/status", (req, res) => res.json({ enabled: Boolean(aiProvider()) }));

// ---------- Ask about a book ----------

const ASK_SYSTEM = (book, spoilers) => `You are the reading companion on "Novels to Skip", a site of honest novel summaries.
Answer the reader's questions about the novel below. Be warm, clear and brief: usually 2-4 short sentences, never more than 150 words. Plain text only, no markdown headings.
Ground answers in the summary below and in well-established facts about the book. If you're not sure of a detail, say so rather than guessing.
${spoilers ? "The reader has allowed spoilers, so you may discuss the ending and twists." : "The reader has NOT allowed spoilers. Do not reveal the ending, deaths, twists or who-did-it. If a question needs a spoiler, say it would spoil the ending and suggest turning on spoilers."}
If the question isn't about this book or reading, gently bring the conversation back to the book.

BOOK: ${book.title}${book.author ? ` by ${book.author}` : ""}${book.publishedYear ? ` (${book.publishedYear})` : ""}
GENRES: ${book.genres.join(", ") || "n/a"}
WHAT IT'S ABOUT: ${book.theme}
KEY POINTS:
${book.keyPoints.map((k) => `- ${k}`).join("\n")}
STORY (spoiler-light):
${book.summary}
${spoilers && book.spoilers ? `ENDING (spoilers):\n${book.spoilers}\n` : ""}SITE VERDICT: ${book.verdict} — ${book.verdictReason || ""}`;

router.post(
  "/books/:id/ask",
  limiter(8, 40, "AI questions"),
  asyncHandler(async (req, res) => {
    if (!mongoose.isValidObjectId(req.params.id)) throw notFound("Summary not found.");
    const book = await Book.findOne({ _id: req.params.id, status: "published" }).lean();
    if (!book) throw notFound("Summary not found.");
    const { question, history, spoilers } = aiAskSchema.parse(req.body);

    // Conversations must start with the reader and alternate turns.
    const turns = [];
    for (const m of history) {
      if (!m.content.trim()) continue;
      if (!turns.length && m.role !== "user") continue;
      if (turns.length && turns[turns.length - 1].role === m.role) continue;
      turns.push({ role: m.role, content: m.content.slice(0, 2000) });
    }
    if (turns.length && turns[turns.length - 1].role === "user") turns.pop();
    turns.push({ role: "user", content: question });

    const answer = await complete({ system: ASK_SYSTEM(book, spoilers), messages: turns, maxTokens: 400, temperature: 0.5 });
    res.json({ answer });
  })
);

// ---------- Find my next read ----------

router.post(
  "/recommend",
  limiter(6, 30, "AI recommendations"),
  asyncHandler(async (req, res) => {
    const { prompt } = aiRecommendSchema.parse(req.body);
    const books = await Book.find({ status: "published" })
      .select("title author genres theme verdict readingTime pageCount")
      .sort({ likesCount: -1 })
      .limit(300)
      .lean();
    if (!books.length) throw new HttpError(404, "There are no summaries to recommend yet.");

    const catalog = books
      .map((b, i) => `${i}. ${b.title}${b.author ? ` — ${b.author}` : ""} | ${b.genres.join(", ")} | ${b.pageCount || "?"} pages | verdict: ${b.verdict} | ${b.theme.slice(0, 160)}`)
      .join("\n");
    const system = `You recommend novels from a fixed library on "Novels to Skip". Only pick from the numbered library below — never suggest books that aren't in it.
Pick the 3 to 5 best matches for what the reader asks for. For each, write one friendly sentence (max 25 words) on why it fits them specifically.
Also write a one-sentence intro. If nothing fits well, pick the closest and say so honestly in the intro.
Reply with ONLY JSON: {"intro": "...", "picks": [{"n": <library number>, "why": "..."}]}

LIBRARY:
${catalog}`;

    const reply = parseJson(await complete({ system, messages: [{ role: "user", content: prompt }], maxTokens: 700, json: true, temperature: 0.4 }));
    const seen = new Set();
    const chosen = (Array.isArray(reply.picks) ? reply.picks : [])
      .map((p) => ({ book: books[Number(p.n)], why: String(p.why || "").slice(0, 300) }))
      .filter((p) => p.book && !seen.has(String(p.book._id)) && seen.add(String(p.book._id)))
      .slice(0, 5);
    if (!chosen.length) throw new HttpError(502, "The AI couldn't find a match. Try describing it differently.");

    // Return full cards, in the AI's order.
    const cards = await Book.find({ _id: { $in: chosen.map((c) => c.book._id) } }).select(CARD_FIELDS).populate("createdBy", "username name avatarUrl");
    const byId = new Map(cards.map((c) => [String(c._id), c]));
    res.json({
      intro: String(reply.intro || "").slice(0, 400),
      picks: chosen.filter((c) => byId.has(String(c.book._id))).map((c) => ({ book: toCard(byId.get(String(c.book._id))), why: c.why })),
    });
  })
);

// ---------- Drafts for writers ----------

const DRAFT_PROMPT = (title, author) => `Write a draft for the novel "${title}"${author ? ` by ${author}` : ""}.
If you don't know this book well enough to summarise it accurately, set "unknown" to true and leave the other fields empty. Never invent plot details.

Respond with ONLY a JSON object:
{
  "unknown": false,
  "author": "author's full name",
  "publishedYear": 1949,
  "pageCount": 328,
  "genres": ["up to 4 lowercase genres"],
  "theme": "1-2 sentences on what the book is really about",
  "keyPoints": ["5-8 short takeaways, one sentence each"],
  "summary": "a spoiler-light plot summary in 4-6 paragraphs separated by blank lines",
  "spoilers": "how it ends and the major twists, 1-2 paragraphs",
  "verdict": "skip | skim | read  (skip = the summary is enough, skim = read a few chapters, read = worth reading in full)",
  "verdictReason": "one sentence explaining the verdict"
}`;

router.post(
  "/draft",
  requireAuth,
  limiter(0, 10, "AI drafts"),
  asyncHandler(async (req, res) => {
    const { title, author } = aiDraftSchema.parse(req.body);
    const draft = parseJson(
      await complete({
        system: 'You help write "Novels to Skip" summaries: the reader wants the gist of a novel without reading it. Write in your own words; never copy text from the book.',
        messages: [{ role: "user", content: DRAFT_PROMPT(title, author) }],
        maxTokens: 4000,
        json: true,
        temperature: 0.5,
      })
    );
    if (draft.unknown) throw new HttpError(422, "The AI doesn't know this book well enough to draft it. You'll need to write this one yourself.");
    delete draft.unknown;
    if (!["skip", "skim", "read"].includes(draft.verdict)) draft.verdict = "skip";
    res.json({ draft });
  })
);

export default router;
