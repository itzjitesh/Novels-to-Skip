import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useToast } from "../lib/toast.jsx";
import { formatDate, SHELVES, timeAgo, useInView, useReaderPrefs, useReadingProgress, useScrollSpy, useTitle, VERDICTS } from "../lib/hooks.js";
import { Cover, coverTransitionName, hashHue, Rail, Stamp } from "../components/Book.jsx";
import { Avatar, ErrorState, Modal, UserLink } from "../components/ui.jsx";
import { AskAI } from "../components/AI.jsx";
import { IconBookmark, IconHeart, IconPen, IconShare, IconStar, IconTrash, IconType } from "../components/Icons.jsx";

const paragraphs = (text) =>
  String(text || "")
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

function Reading({ text }) {
  return (
    <div className="reading">
      {paragraphs(text).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}

function Stars({ value, onRate, disabled }) {
  return (
    <div className="stars" role="radiogroup" aria-label="Rate this summary">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className={value >= n ? "on" : ""}
          disabled={disabled}
          onClick={() => onRate(n === value ? null : n)}
        >
          <IconStar />
        </button>
      ))}
    </div>
  );
}

/** Cover that tilts toward the pointer, like holding a book. */
function TiltCover({ book }) {
  const ref = useRef(null);
  const [active, setActive] = useState(false);
  const reduce = typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  const move = (e) => {
    if (reduce || e.pointerType === "touch") return;
    const r = ref.current.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    ref.current.style.setProperty("--ry", `${x * 14}deg`);
    ref.current.style.setProperty("--rx", `${-y * 10}deg`);
  };
  const leave = () => {
    setActive(false);
    ref.current?.style.setProperty("--ry", "0deg");
    ref.current?.style.setProperty("--rx", "0deg");
  };
  return (
    <div ref={ref} className={`tilt${active ? " active" : ""}`} onPointerEnter={() => setActive(true)} onPointerMove={move} onPointerLeave={leave}>
      <Cover book={book} transitionName={coverTransitionName(book.slug)} />
    </div>
  );
}

function LikeButton({ liked, count, onToggle, disabled }) {
  const [pop, setPop] = useState(0);
  return (
    <button
      className={`btn like-btn${liked ? " on liked" : ""}${pop ? " pop" : ""}`}
      aria-pressed={liked}
      disabled={disabled}
      onClick={() => {
        if (!liked) setPop((n) => n + 1);
        onToggle();
      }}
      onAnimationEnd={() => setPop(0)}
    >
      <IconHeart fill={liked ? "currentColor" : "none"} />
      {count > 0 ? count : "Like"}
      {pop > 0 && (
        <span className="burst" key={pop} aria-hidden>
          {Array.from({ length: 8 }, (_, i) => (
            <i key={i} style={{ "--a": `${i * 45}deg` }} />
          ))}
        </span>
      )}
    </button>
  );
}

const SIZES = [
  ["s", "Small"],
  ["m", "Medium"],
  ["l", "Large"],
  ["xl", "Extra large"],
];
const THEMES = [
  ["auto", "Site", { background: "var(--paper)", color: "var(--ink)" }],
  ["paper", "Paper", { background: "#fff", color: "#1a1d2e" }],
  ["sepia", "Sepia", { background: "#f4ecd8", color: "#3d3021" }],
  ["night", "Night", { background: "#0b0d1a", color: "#d9dbe6" }],
];

function ReaderSettings({ prefs, setPrefs }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return;
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, [open]);
  return (
    <div className="reader-menu" ref={ref}>
      <button className={`btn${open ? " on" : ""}`} aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <IconType /> Reading settings
      </button>
      {open && (
        <div className="reader-pop" role="dialog" aria-label="Reading settings">
          <div>
            <span className="label">Text size</span>
            <div className="segmented" role="group">
              {SIZES.map(([k, l], i) => (
                <button key={k} aria-pressed={prefs.size === k} aria-label={l} onClick={() => setPrefs({ size: k })} style={{ fontSize: `${0.78 + i * 0.12}rem` }}>
                  A
                </button>
              ))}
            </div>
          </div>
          <div>
            <span className="label">Typeface</span>
            <div className="segmented" role="group">
              <button aria-pressed={prefs.font === "serif"} onClick={() => setPrefs({ font: "serif" })} style={{ fontFamily: "var(--font-read)" }}>
                Literata
              </button>
              <button aria-pressed={prefs.font === "sans"} onClick={() => setPrefs({ font: "sans" })}>
                Grotesk
              </button>
            </div>
          </div>
          <div>
            <span className="label">Page</span>
            <div className="swatches" role="group">
              {THEMES.map(([k, l, style]) => (
                <button key={k} aria-pressed={prefs.theme === k} onClick={() => setPrefs({ theme: k })} style={style}>
                  {l}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function VerdictCard({ book }) {
  const [ref, inView] = useInView({ threshold: 0.6 });
  const verdict = VERDICTS[book.verdict];
  return (
    <div ref={ref} className={`verdict-card v-${book.verdict}`}>
      <Stamp verdict={book.verdict} tilted slam={inView} waiting={!inView} />
      <div>
        <strong>{verdict.help}</strong>
        {book.verdictReason && <p className="muted" style={{ marginTop: 4 }}>{book.verdictReason}</p>}
      </div>
    </div>
  );
}

export default function BookPage() {
  const { slug } = useParams();
  const { user, isAdmin } = useAuth();
  const toast = useToast();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [showSpoilers, setShowSpoilers] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [prefs, setPrefs] = useReaderPrefs();
  const articleRef = useRef(null);
  const progress = useReadingProgress(articleRef);
  const key = ["book", slug, user?.id ?? null];

  const { data, isLoading, error, refetch } = useQuery({ queryKey: key, queryFn: () => api.get(`/books/slug/${slug}`) });
  const book = data?.book;
  useTitle(book ? `${book.title}${book.author ? ` by ${book.author}` : ""} — summary` : undefined, book?.theme);
  useEffect(() => setShowSpoilers(false), [slug]);

  const sections = book
    ? [
        ["verdict", "Verdict"],
        ["about", "What it's about"],
        ...(book.keyPoints.length ? [["key-points", "Key points"]] : []),
        ["story", "The story"],
        ...(book.spoilers ? [["ending", "How it ends"]] : []),
        ...(book.status === "published" ? [["discussion", "Discussion"]] : []),
      ]
    : [];
  const activeSection = useScrollSpy(sections.map(([id]) => id));

  const patchBook = (patch) =>
    qc.setQueryData(key, (d) => d && { ...d, book: { ...d.book, ...patch, viewer: { ...d.book.viewer, ...(patch.viewer || {}) } } });
  const requireLogin = () => {
    if (user) return false;
    navigate(`/login?next=${encodeURIComponent(`/books/${slug}`)}`);
    return true;
  };
  const onError = (e) => toast(e.message, "error");

  const like = useMutation({
    mutationFn: () => api.post(`/books/${book.id}/like`),
    onMutate: () => patchBook({ likesCount: book.likesCount + (book.viewer?.liked ? -1 : 1), viewer: { liked: !book.viewer?.liked } }),
    onSuccess: (r) => patchBook({ likesCount: r.likesCount, viewer: { liked: r.liked } }),
    onError: (e) => {
      refetch();
      onError(e);
    },
  });
  const bookmark = useMutation({
    mutationFn: () => api.post(`/books/${book.id}/bookmark`),
    onSuccess: (r) => {
      patchBook({ viewer: { bookmarked: r.bookmarked } });
      qc.invalidateQueries({ queryKey: ["library"] });
      toast(r.bookmarked ? "Saved to your library" : "Removed from your library");
    },
    onError,
  });
  const shelf = useMutation({
    mutationFn: (value) => api.put(`/books/${book.id}/shelf`, { shelf: value || null }),
    onSuccess: (r) => {
      patchBook({ viewer: { shelf: r.shelf } });
      qc.invalidateQueries({ queryKey: ["library"] });
      if (r.shelf) toast(`Added to “${SHELVES[r.shelf]}”`);
    },
    onError,
  });
  const rate = useMutation({
    mutationFn: (value) => (value ? api.put(`/books/${book.id}/rating`, { value }) : api.del(`/books/${book.id}/rating`)),
    onSuccess: (r) => patchBook({ ratingAvg: r.ratingAvg, ratingCount: r.ratingCount, viewer: { rating: r.rating } }),
    onError,
  });
  const remove = useMutation({
    mutationFn: () => api.del(`/books/${book.id}`),
    onSuccess: () => {
      toast("Summary deleted");
      qc.invalidateQueries();
      navigate("/books");
    },
    onError,
  });
  const feature = useMutation({
    mutationFn: () => api.post(`/admin/books/${book.id}/feature`),
    onSuccess: (r) => {
      patchBook({ featured: r.featured });
      qc.invalidateQueries({ queryKey: ["home"] });
      toast(r.featured ? "Featured on the home page" : "Removed from the home page");
    },
    onError,
  });

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: `${book.title} — summary`, url });
      else {
        await navigator.clipboard.writeText(url);
        toast("Link copied");
      }
    } catch {
      /* user cancelled */
    }
  };

  if (isLoading)
    return (
      <div className="book-hero" aria-busy="true">
        <div className="book-hero-inner">
          <div className="skeleton" style={{ aspectRatio: "2/3" }} />
          <div className="stack">
            <div className="skeleton" style={{ height: 48, width: "70%" }} />
            <div className="skeleton" style={{ height: 22, width: "40%" }} />
            <div className="skeleton" style={{ height: 40, width: "60%" }} />
          </div>
        </div>
      </div>
    );
  if (error) return <ErrorState error={error} retry={refetch} />;

  const v = book.viewer;
  const minutesLeft = Math.max(1, Math.ceil(book.readingTime * (1 - progress)));
  const readerClass = `reader${prefs.font === "sans" ? " sans" : ""}${prefs.size !== "m" ? ` size-${prefs.size}` : ""}${prefs.theme !== "auto" ? ` theme-${prefs.theme}` : ""}`;

  return (
    <article className="book-page">
      <div className="progress-bar" style={{ "--p": progress }} aria-hidden />

      <header className="book-hero" style={{ "--hue": hashHue(book.title + (book.author || "")) }}>
        <div className="book-hero-bg" style={book.coverUrl ? { backgroundImage: `url("${book.coverUrl}")` } : undefined} aria-hidden />
        {book.status !== "published" && (
          <div className={`status-banner ${book.status}`} role="status">
            {book.status === "pending" ? (
              <>
                <strong>Waiting for review.</strong> Only you{isAdmin ? ", the writer and other admins" : " and the admins"} can see this summary until it's approved.
              </>
            ) : (
              <>
                <strong>Not approved.</strong> {book.rejectionReason || "An admin sent this back."} Edit it and it goes back into the review queue.
              </>
            )}
          </div>
        )}
        <div className="book-hero-inner">
          <TiltCover book={book} />
          <div className="book-head">
            <h1>{book.title}</h1>
            <p className="byline">
              {book.author ? (
                <>
                  by <Link to={`/books?q=${encodeURIComponent(book.author)}`}>{book.author}</Link>
                </>
              ) : (
                "Author unknown"
              )}
              {book.publishedYear ? `, ${book.publishedYear}` : ""}
            </p>
            {book.genres.length > 0 && (
              <div className="chip-list" style={{ marginTop: "1rem" }}>
                {book.genres.map((g) => (
                  <Link key={g} to={`/books?genre=${encodeURIComponent(g)}`} className="chip">
                    {g}
                  </Link>
                ))}
              </div>
            )}
            <dl className="facts">
              <div>
                <dt>Summary</dt>
                <dd>{book.readingTime} min read</dd>
              </div>
              {book.pageCount && (
                <div>
                  <dt>The book</dt>
                  <dd>{book.pageCount.toLocaleString()} pages</dd>
                </div>
              )}
              {book.hoursSaved > 0 && (
                <div>
                  <dt>You save</dt>
                  <dd>≈ {book.hoursSaved} hours</dd>
                </div>
              )}
              {book.ratingCount > 0 && (
                <div>
                  <dt>Readers rate it</dt>
                  <dd>
                    ★ {book.ratingAvg.toFixed(1)} <span className="faint" style={{ fontWeight: 500 }}>({book.ratingCount})</span>
                  </dd>
                </div>
              )}
            </dl>
            <div className="action-bar">
              {book.status === "published" && (
                <>
                  <LikeButton liked={!!v?.liked} count={book.likesCount} disabled={like.isPending} onToggle={() => !requireLogin() && like.mutate()} />
                  <button className={`btn${v?.bookmarked ? " on" : ""}`} aria-pressed={!!v?.bookmarked} onClick={() => !requireLogin() && bookmark.mutate()} disabled={bookmark.isPending}>
                    <IconBookmark fill={v?.bookmarked ? "currentColor" : "none"} /> {v?.bookmarked ? "Saved" : "Save"}
                  </button>
                  <button className="btn" onClick={share}>
                    <IconShare /> Share
                  </button>
                </>
              )}
              <ReaderSettings prefs={prefs} setPrefs={setPrefs} />
            </div>
          </div>
        </div>
      </header>

      <div className="book-body">
        <aside className="book-side">
          <nav className="toc" aria-label="On this page">
            {sections.map(([id, label]) => (
              <a key={id} href={`#${id}`} className={activeSection === id ? "on" : ""}>
                {label}
              </a>
            ))}
          </nav>
          {book.status === "published" && (
            <div className="side-card">
              <span className="label">{progress > 0.02 && progress < 0.98 ? `About ${minutesLeft} min left` : "Your shelf"}</span>
              <label htmlFor="shelf" className="sr-only">
                Your shelf
              </label>
              <select
                id="shelf"
                className="select"
                value={v?.shelf || ""}
                onChange={(e) => !requireLogin() && shelf.mutate(e.target.value)}
                onMouseDown={(e) => !user && (e.preventDefault(), requireLogin())}
              >
                <option value="">Add to a shelf</option>
                {Object.entries(SHELVES).map(([k, l]) => (
                  <option key={k} value={k}>
                    {l}
                  </option>
                ))}
              </select>
              <span className="label" style={{ marginTop: 6 }}>
                {v?.rating ? "Your rating" : "Rate this summary"}
              </span>
              <Stars value={v?.rating ?? 0} disabled={rate.isPending} onRate={(n) => !requireLogin() && rate.mutate(n)} />
            </div>
          )}
          {(v?.canEdit || v?.canSuggestEdit || (!user && book.status === "published") || v?.canDelete || isAdmin) && (
            <div className="side-card">
              <span className="label">Improve this summary</span>
              {v?.canEdit && (
                <Link className="btn btn-sm" to={`/books/${book.slug}/edit`}>
                  <IconPen /> Edit
                </Link>
              )}
              {(v?.canSuggestEdit || (!user && book.status === "published")) && (
                <Link className="btn btn-sm" to={user ? `/books/${book.slug}/suggest` : `/login?next=/books/${book.slug}/suggest`}>
                  <IconPen /> Suggest an edit
                </Link>
              )}
              {isAdmin && book.status === "published" && (
                <button className={`btn btn-sm${book.featured ? " on" : ""}`} onClick={() => feature.mutate()}>
                  {book.featured ? "Featured on home" : "Feature on home"}
                </button>
              )}
              {v?.canDelete && (
                <button className="btn btn-sm btn-danger" onClick={() => setConfirmDelete(true)}>
                  <IconTrash /> Delete
                </button>
              )}
            </div>
          )}
        </aside>

        <div ref={articleRef} className={readerClass}>
          <section id="verdict" className="reading-section" aria-label="Verdict">
            <VerdictCard book={book} />
          </section>

          <section id="about" className="reading-section">
            <h2>What it's really about</h2>
            <p className="theme-quote">{book.theme}</p>
          </section>

          {book.keyPoints.length > 0 && (
            <section id="key-points" className="reading-section">
              <h2>Key points</h2>
              <ol className="key-points">
                {book.keyPoints.map((k, i) => (
                  <li key={i}>{k}</li>
                ))}
              </ol>
            </section>
          )}

          <section id="story" className="reading-section">
            <h2>The story</h2>
            <Reading text={book.summary} />
          </section>

          {book.spoilers && (
            <section id="ending" className="reading-section">
              <h2>How it ends</h2>
              <div className="spoiler-box">
                {showSpoilers ? (
                  <div className="content">
                    <Reading text={book.spoilers} />
                    <button className="btn btn-sm" style={{ marginTop: "1.25rem" }} onClick={() => setShowSpoilers(false)}>
                      Hide the ending
                    </button>
                  </div>
                ) : (
                  <div className="veil">
                    <p className="muted">This part gives away the ending and the big twists.</p>
                    <button className="btn btn-ink" onClick={() => setShowSpoilers(true)}>
                      Show the ending
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          <p className="small muted" style={{ marginTop: "2.5rem", fontFamily: "var(--font-ui)" }}>
            Summary by <UserLink user={book.writer} />
            {book.publishedAt ? `, published ${formatDate(book.publishedAt)}` : `, submitted ${formatDate(book.createdAt)}`}
            {book.updatedAt && book.publishedAt && new Date(book.updatedAt) - new Date(book.publishedAt) > 86400000 && `, updated ${formatDate(book.updatedAt)}`}.
          </p>

          {book.status === "published" && <Comments bookId={book.id} slug={slug} />}
        </div>
      </div>

      <Rail title="If you liked this summary" books={data.related} />

      {book.status === "published" && <AskAI book={book} />}

      {confirmDelete && (
        <Modal title="Delete this summary?" onClose={() => setConfirmDelete(false)}>
          <p className="muted">“{book.title}” and all its comments, ratings and edit suggestions will be removed. This can't be undone.</p>
          <div className="row" style={{ justifyContent: "flex-end" }}>
            <button className="btn" onClick={() => setConfirmDelete(false)}>
              Keep it
            </button>
            <button className="btn btn-danger" onClick={() => remove.mutate()} disabled={remove.isPending}>
              Delete summary
            </button>
          </div>
        </Modal>
      )}
    </article>
  );
}

function CommentForm({ bookId, parent, onDone, autoFocus }) {
  const [body, setBody] = useState("");
  const qc = useQueryClient();
  const toast = useToast();
  const post = useMutation({
    mutationFn: () => api.post(`/books/${bookId}/comments`, { body, parent }),
    onSuccess: () => {
      setBody("");
      qc.invalidateQueries({ queryKey: ["comments", bookId] });
      onDone?.();
    },
    onError: (e) => toast(e.message, "error"),
  });
  return (
    <form
      className="stack"
      style={{ "--gap": "0.5rem", fontFamily: "var(--font-ui)" }}
      onSubmit={(e) => {
        e.preventDefault();
        if (body.trim()) post.mutate();
      }}
    >
      <label htmlFor={`c-${parent || "new"}`} className="sr-only">
        {parent ? "Your reply" : "Your comment"}
      </label>
      <textarea
        id={`c-${parent || "new"}`}
        className="textarea"
        rows={parent ? 2 : 3}
        maxLength={2000}
        placeholder={parent ? "Write a reply" : "Did the summary help? Did you read the book anyway?"}
        value={body}
        autoFocus={autoFocus}
        onChange={(e) => setBody(e.target.value)}
      />
      <div className="row">
        <button className="btn btn-primary btn-sm" disabled={!body.trim() || post.isPending}>
          {parent ? "Post reply" : "Post comment"}
        </button>
        {onDone && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={onDone}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
}

function Comments({ bookId, slug }) {
  const { user } = useAuth();
  const qc = useQueryClient();
  const toast = useToast();
  const [replyTo, setReplyTo] = useState(null);
  const { data } = useQuery({ queryKey: ["comments", bookId, user?.id], queryFn: () => api.get(`/books/${bookId}/comments`) });
  const del = useMutation({
    mutationFn: (id) => api.del(`/comments/${id}`),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["comments", bookId] }),
    onError: (e) => toast(e.message, "error"),
  });

  const all = data?.comments ?? [];
  const top = all.filter((c) => !c.parent);
  const repliesOf = (id) => all.filter((c) => String(c.parent) === String(id));
  const visibleCount = all.filter((c) => !c.deleted).length;

  const renderComment = (c, isReply) => (
    <div className="comment" key={c.id}>
      <Avatar user={c.user} />
      <div>
        <div className="small">
          {c.deleted ? <span className="faint">Deleted comment</span> : <strong><UserLink user={c.user} /></strong>} <span className="faint">{timeAgo(c.createdAt)}</span>
        </div>
        {!c.deleted && <p className="body">{c.body}</p>}
        <div className="row" style={{ gap: 0, marginTop: 2 }}>
          {user && !isReply && !c.deleted && (
            <button className="btn btn-ghost btn-sm" onClick={() => setReplyTo(replyTo === c.id ? null : c.id)}>
              Reply
            </button>
          )}
          {c.canDelete && (
            <button className="btn btn-ghost btn-sm btn-danger" onClick={() => del.mutate(c.id)}>
              Delete
            </button>
          )}
        </div>
        {!isReply && (
          <div className="replies">
            {repliesOf(c.id).map((r) => renderComment(r, true))}
            {replyTo === c.id && <CommentForm bookId={bookId} parent={c.id} autoFocus onDone={() => setReplyTo(null)} />}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <section id="discussion" className="reading-section" aria-labelledby="comments-h" style={{ fontFamily: "var(--font-ui)" }}>
      <h2 id="comments-h">
        Discussion {visibleCount > 0 && <span className="faint">({visibleCount})</span>}
      </h2>
      <div className="comments">
        {user ? (
          <CommentForm bookId={bookId} />
        ) : (
          <p className="muted">
            <Link to={`/login?next=/books/${slug}`}>Log in</Link> to join the discussion.
          </p>
        )}
        {top.map((c) => renderComment(c, false))}
        {data && top.length === 0 && <p className="faint">No comments yet. Be the first.</p>}
      </div>
    </section>
  );
}
