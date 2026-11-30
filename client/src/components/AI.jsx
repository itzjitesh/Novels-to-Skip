import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { BookCard } from "./Book.jsx";
import { IconSparkle, IconX } from "./Icons.jsx";

export function useAiEnabled() {
  const { data } = useQuery({ queryKey: ["ai-status"], queryFn: () => api.get("/ai/status"), staleTime: Infinity });
  return Boolean(data?.enabled);
}

/* ---------------- Ask about this book ---------------- */

const SUGGESTIONS = (book) => [
  "Is it worth reading the whole book?",
  "Who are the main characters?",
  "What's the big theme, in one line?",
  book.spoilers ? "Explain the ending" : null,
  "What should I read if I liked this?",
].filter(Boolean);

function Typing() {
  return (
    <span className="typing" aria-label="AI is thinking">
      <i />
      <i />
      <i />
    </span>
  );
}

export function AskAI({ book }) {
  const enabled = useAiEnabled();
  const [open, setOpen] = useState(false);
  const [spoilers, setSpoilers] = useState(false);
  const [input, setInput] = useState("");
  const [messages, setMessages] = useState([]);
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const ask = useMutation({
    mutationFn: ({ question, history, allowSpoilers }) => api.post(`/ai/books/${book.id}/ask`, { question, history, spoilers: allowSpoilers }),
    onSuccess: (r) => setMessages((m) => [...m, { role: "assistant", content: r.answer }]),
    onError: (e) => setMessages((m) => [...m, { role: "assistant", content: e.message, error: true }]),
  });

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages, ask.isPending]);

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 250);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open]);

  // A new book starts a new conversation.
  useEffect(() => {
    setMessages([]);
    setSpoilers(false);
  }, [book.id]);

  if (!enabled) return null;

  const send = (text) => {
    const question = text.trim();
    if (!question || ask.isPending) return;
    // "Explain the ending" only makes sense with spoilers on.
    const allowSpoilers = spoilers || question === "Explain the ending";
    if (allowSpoilers && !spoilers) setSpoilers(true);
    const history = messages.filter((m) => !m.error).slice(-6);
    setMessages((m) => [...m, { role: "user", content: question }]);
    setInput("");
    ask.mutate({ question, history, allowSpoilers });
  };

  return (
    <>
      <button className={`ask-fab${open ? " hidden" : ""}`} onClick={() => setOpen(true)} aria-label={`Ask AI about ${book.title}`}>
        <IconSparkle /> <span>Ask AI about this book</span>
      </button>
      <div className={`ask-sheet${open ? " open" : ""}`} role="dialog" aria-modal="false" aria-label={`Ask about ${book.title}`} aria-hidden={!open}>
        <div className="ask-head">
          <div className="ask-title">
            <span className="ai-badge">
              <IconSparkle />
            </span>
            <div>
              <strong>Ask about this book</strong>
              <div className="small muted">{book.title}</div>
            </div>
          </div>
          <button className="btn btn-ghost btn-icon btn-sm" onClick={() => setOpen(false)} aria-label="Close" tabIndex={open ? 0 : -1}>
            <IconX />
          </button>
        </div>

        <div className="ask-body" ref={listRef} aria-live="polite">
          {messages.length === 0 && (
            <div className="ask-empty">
              <p className="muted">Ask anything about {book.title} — characters, themes, whether it's worth your time.</p>
              <div className="ask-suggestions">
                {SUGGESTIONS(book).map((s) => (
                  <button key={s} className="chip" onClick={() => send(s)} tabIndex={open ? 0 : -1}>
                    {s}
                  </button>
                ))}
              </div>
            </div>
          )}
          {messages.map((m, i) => (
            <div key={i} className={`msg msg-${m.role}${m.error ? " msg-error" : ""}`}>
              {m.content}
            </div>
          ))}
          {ask.isPending && (
            <div className="msg msg-assistant">
              <Typing />
            </div>
          )}
        </div>

        <form
          className="ask-input"
          onSubmit={(e) => {
            e.preventDefault();
            send(input);
          }}
        >
          <label className="spoiler-toggle">
            <input type="checkbox" checked={spoilers} onChange={(e) => setSpoilers(e.target.checked)} tabIndex={open ? 0 : -1} />
            <span className="switch" aria-hidden />
            Allow spoilers
          </label>
          <div className="ask-row">
            <label htmlFor="ask-q" className="sr-only">
              Your question
            </label>
            <input
              id="ask-q"
              ref={inputRef}
              className="input"
              placeholder="Ask a question…"
              value={input}
              maxLength={500}
              onChange={(e) => setInput(e.target.value)}
              tabIndex={open ? 0 : -1}
            />
            <button className="btn btn-primary" disabled={!input.trim() || ask.isPending} tabIndex={open ? 0 : -1}>
              Ask
            </button>
          </div>
          <p className="ask-note">AI answers can be wrong. The summary on this page is the reference.</p>
        </form>
      </div>
    </>
  );
}

/* ---------------- Find my next read ---------------- */

const EXAMPLES = [
  "Something short and gripping for a weekend",
  "A classic romance that isn't boring",
  "Dark stories about power and control",
  "I loved Harry Potter — what next?",
];

export function BookFinder({ compact }) {
  const enabled = useAiEnabled();
  const { user } = useAuth();
  const [prompt, setPrompt] = useState("");
  const find = useMutation({ mutationFn: (p) => api.post("/ai/recommend", { prompt: p }) });

  if (!enabled) return null;

  const go = (p) => {
    const text = (p ?? prompt).trim();
    if (text.length < 3 || find.isPending) return;
    setPrompt(text);
    find.mutate(text);
  };

  return (
    <section className={`finder${compact ? " compact" : ""}`} aria-labelledby="finder-h">
      <div className="finder-head">
        <span className="ai-badge lg">
          <IconSparkle />
        </span>
        <h2 id="finder-h">Not sure what to read next?</h2>
        <p>Describe your mood, a book you loved, or how much time you have. AI picks from our library and tells you why.</p>
      </div>
      <form
        className="finder-form"
        onSubmit={(e) => {
          e.preventDefault();
          go();
        }}
      >
        <label htmlFor="finder-q" className="sr-only">
          What are you in the mood for?
        </label>
        <input id="finder-q" className="input" placeholder="e.g. a gripping classic under 300 pages" value={prompt} maxLength={400} onChange={(e) => setPrompt(e.target.value)} />
        <button className="btn btn-primary btn-lg" disabled={prompt.trim().length < 3 || find.isPending}>
          {find.isPending ? "Finding…" : "Find books"}
        </button>
      </form>
      {!find.data && !find.isPending && (
        <div className="finder-examples">
          {EXAMPLES.map((e) => (
            <button key={e} className="chip" onClick={() => go(e)}>
              {e}
            </button>
          ))}
        </div>
      )}
      {find.isPending && (
        <div className="finder-results" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <div key={i} className="skeleton" style={{ height: 150, borderRadius: 18 }} />
          ))}
        </div>
      )}
      {find.error && (
        <p className="form-error" role="alert" style={{ marginTop: "1.5rem" }}>
          {find.error.message} {!user && find.error.status === 429 && <Link to="/login">Log in</Link>}
        </p>
      )}
      {find.data && !find.isPending && (
        <div className="finder-answer">
          {find.data.intro && <p className="finder-intro">{find.data.intro}</p>}
          <div className="finder-results">
            {find.data.picks.map((p) => (
              <div key={p.book.id} className="finder-pick">
                <BookCard book={p.book} />
                <p className="why">
                  <IconSparkle /> {p.why}
                </p>
              </div>
            ))}
          </div>
          <button className="btn btn-ghost btn-sm" onClick={() => find.reset()}>
            Ask something else
          </button>
        </div>
      )}
    </section>
  );
}
