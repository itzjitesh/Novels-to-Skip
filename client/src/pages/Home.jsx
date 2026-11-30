import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useTitle, VERDICTS } from "../lib/hooks.js";
import { BookGridSkeleton, Cover, coverTransitionName, Rail, Stamp } from "../components/Book.jsx";
import { Empty, ErrorState } from "../components/ui.jsx";
import { useSearch } from "../components/Search.jsx";
import { IconSearch } from "../components/Icons.jsx";

function Hero({ data }) {
  const openSearch = useSearch();
  const stack = (data?.featured ?? []).slice(0, 3);
  const refs = [useRef(null), useRef(null), useRef(null)];
  return (
    <section className="hero">
      <div className="hero-glow" aria-hidden />
      <div>
        <h1>
          <span className="line">Read the summary.</span>
          <span className="line">
            <span className="strike">Skip</span> the book.
          </span>
        </h1>
        <p className="hero-lede">
          Honest, spoiler-safe summaries of the world's most-read novels — what happens, what it means, and a clear verdict on whether the full book deserves your time.
        </p>
        <button className="hero-search" onClick={openSearch}>
          <IconSearch />
          <span className="label-text">Try “1984”, “Austen” or “fantasy”</span>
          <span className="btn btn-ink">Search</span>
        </button>
        {data?.stats?.books > 0 && (
          <div className="hero-facts">
            <div>
              <strong>{data.stats.books}</strong> summaries
            </div>
            {data.stats.hoursSaved > 0 && (
              <div>
                <strong>{data.stats.hoursSaved.toLocaleString()}</strong> hours of reading saved
              </div>
            )}
            <div>
              <strong>3</strong> honest verdicts
            </div>
          </div>
        )}
      </div>
      <div className="hero-stack" aria-label="Featured summaries">
        {stack.map((b, i) => (
          <Link
            key={b.id}
            to={`/books/${b.slug}`}
            aria-label={b.title}
            viewTransition
            onClick={() => refs[i].current && (refs[i].current.style.viewTransitionName = coverTransitionName(b.slug))}
          >
            <Cover book={b} coverRef={refs[i]} />
          </Link>
        ))}
      </div>
    </section>
  );
}

function Spotlight({ books }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const coverRef = useRef(null);
  const book = books[i % books.length];

  // Gentle auto-advance, paused on hover/focus and for reduced motion.
  useEffect(() => {
    if (paused || books.length < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setI((n) => (n + 1) % books.length), 7000);
    return () => clearInterval(t);
  }, [paused, books.length]);

  if (!book) return null;
  const verdict = VERDICTS[book.verdict];
  return (
    <section
      className="spotlight"
      style={{ "--hue": 230 }}
      aria-roledescription="carousel"
      aria-label="Spotlight"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <div className="spotlight-bg" style={book.coverUrl ? { backgroundImage: `url("${book.coverUrl}")` } : undefined} aria-hidden />
      <div className="spotlight-cover" key={`c-${book.id}`}>
        <Cover book={book} coverRef={coverRef} />
      </div>
      <div className="spotlight-body" key={book.id} aria-live="polite">
        <div className="eyebrow">In the spotlight</div>
        <h2>{book.title}</h2>
        {book.author && <div className="by">{book.author}</div>}
        <p className="theme">{book.theme}</p>
        <div className="row">
          <Link
            className="btn btn-primary btn-lg"
            to={`/books/${book.slug}`}
            viewTransition
            onClick={() => coverRef.current && (coverRef.current.style.viewTransitionName = coverTransitionName(book.slug))}
          >
            Read the summary · {book.readingTime} min
          </Link>
          <Link className="btn btn-lg" to={`/books?verdict=${book.verdict}`}>
            More “{verdict.label}”
          </Link>
        </div>
      </div>
      {books.length > 1 && (
        <div className="spotlight-nav">
          <div className="spotlight-dots">
            {books.map((b, n) => (
              <button key={b.id} aria-label={`Show ${b.title}`} aria-current={n === i % books.length} onClick={() => setI(n)} />
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

function VerdictStrip({ counts }) {
  return (
    <nav className="verdict-strip" aria-label="Browse by verdict">
      {Object.entries(VERDICTS).map(([k, v]) => (
        <Link key={k} to={`/books?verdict=${k}`} viewTransition>
          <Stamp verdict={k} tilted />
          <p>{v.help}</p>
          <span className="count">{counts?.[k] ? `See ${counts[k]} ${counts[k] === 1 ? "book" : "books"}` : "Browse"}</span>
        </Link>
      ))}
    </nav>
  );
}

export default function Home() {
  useTitle();
  const { user } = useAuth();
  const { data, isLoading, error, refetch } = useQuery({ queryKey: ["home"], queryFn: () => api.get("/books/home") });

  const counts = data?.verdictCounts;

  return (
    <>
      <Hero data={data} />

      {error ? (
        <div className="section">
          <ErrorState error={error} retry={refetch} />
        </div>
      ) : isLoading ? (
        <section className="rail">
          <BookGridSkeleton count={6} />
        </section>
      ) : data.latest.length === 0 ? (
        <section className="section">
          <Empty
            title="No summaries yet"
            action={user ? <Link className="btn btn-primary" to="/write">Write the first one</Link> : <Link className="btn btn-primary" to="/register">Sign up to write the first one</Link>}
          >
            This shelf is empty for now.
          </Empty>
        </section>
      ) : (
        <>
          <VerdictStrip counts={counts} />
          <Rail title="Trending now" subtitle="The summaries readers are opening most." books={data.popular} seeAll="/books?sort=popular" />
          <Spotlight books={data.featured} />
          <Rail title="Read it in one sitting" subtitle="Short books, under 250 pages — sometimes quicker to read than to skip." books={data.quick} />
          <Rail title="Biggest time savers" subtitle="Long books, short summaries. Hours back in your week." books={data.savers} seeAll="/books?sort=saves" />
          {data.genreRails.map((g) => (
            <Rail key={g.genre} title={g.genre.charAt(0).toUpperCase() + g.genre.slice(1)} subtitle={`${g.count} summaries`} books={g.books} seeAll={`/books?genre=${encodeURIComponent(g.genre)}`} />
          ))}
          <Rail title="Safe to skip" subtitle="The summary really is enough." books={data.skips} seeAll="/books?verdict=skip" />
          <Rail title="Just added" books={data.latest} seeAll="/books" />
        </>
      )}

      {!user && (
        <section className="cta-band">
          <div>
            <h2>Read a book someone else should skip?</h2>
            <p>Create a free account to write summaries, suggest fixes, rate books and keep your own library.</p>
          </div>
          <Link to="/register" className="btn btn-primary btn-lg">
            Create a free account
          </Link>
        </section>
      )}
    </>
  );
}
