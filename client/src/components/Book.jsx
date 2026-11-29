import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { scrollRail, VERDICTS } from "../lib/hooks.js";
import { IconChat, IconClock, IconHeart, IconLeft, IconRight, IconStar } from "./Icons.jsx";

function hash(str = "") {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

/** Stable hue for a string. Skips the muddy yellow-greens. */
export function hashHue(str = "") {
  const hues = [8, 22, 196, 212, 228, 248, 266, 284, 320, 340, 160, 178];
  return hues[hash(str) % hues.length];
}

/** Name used to morph a cover between pages with the View Transitions API. */
export const coverTransitionName = (slug) => `c-${slug}`;

export function Stamp({ verdict = "skip", tilted, size, slam, waiting }) {
  const v = VERDICTS[verdict] ?? VERDICTS.skip;
  return (
    <span
      className={`stamp stamp-${verdict}${tilted ? " tilted" : ""}${slam ? " slam" : ""}${waiting ? " waiting" : ""}`}
      style={size ? { "--stamp-size": size } : undefined}
    >
      {v.label}
    </span>
  );
}

export const Cover = ({ book, small, showStamp = true, transitionName, coverRef }) => {
  const [state, setState] = useState("loading");
  const seed = book.title + (book.author || "");
  const hue = hashHue(seed);
  const pattern = ["p-stripes", "p-dots", "p-band", "p-arc"][hash(seed + "#") % 4];
  const lit = [24, 30, 36, 28][hash(seed + "!") % 4];
  const hasImage = Boolean(book.coverUrl) && state !== "error";
  const len = book.title?.length || 0;
  const size = small ? undefined : len > 40 ? "0.95rem" : len > 22 ? "1.05rem" : undefined;
  return (
    <div
      ref={coverRef}
      className={`cover ${pattern}${small ? " cover-sm" : ""}`}
      style={{
        "--hue": hue,
        "--lit": `${lit}%`,
        "--angle": `${(hue % 4) * 45}deg`,
        ...(size ? { "--cover-size": size } : {}),
        ...(transitionName ? { viewTransitionName: transitionName } : {}),
      }}
    >
      {/* The generated cover sits underneath, so a slow or missing image never leaves a blank. */}
      <div className="cover-pattern" />
      <div className="cover-title">{book.title}</div>
      {book.author && <div className="cover-author">{book.author}</div>}
      {hasImage && (
        <img
          src={book.coverUrl}
          alt=""
          loading="lazy"
          decoding="async"
          className={state === "loaded" ? "loaded" : ""}
          onLoad={(e) => setState(e.currentTarget.naturalWidth > 1 ? "loaded" : "error")}
          onError={() => setState("error")}
        />
      )}
      {showStamp && book.verdict && <Stamp verdict={book.verdict} />}
    </div>
  );
};

export function BookStats({ book }) {
  return (
    <div className="stats-line">
      <span title="Time to read the summary">
        <IconClock /> {book.readingTime} min
      </span>
      {book.ratingCount > 0 && (
        <span title={`${book.ratingCount} rating${book.ratingCount === 1 ? "" : "s"}`}>
          <IconStar /> {book.ratingAvg.toFixed(1)}
        </span>
      )}
      {book.likesCount > 0 && (
        <span title="Likes">
          <IconHeart /> {book.likesCount}
        </span>
      )}
      {book.commentsCount > 0 && (
        <span title="Comments">
          <IconChat /> {book.commentsCount}
        </span>
      )}
    </div>
  );
}

/** Link that morphs its cover into the book page cover. */
function BookLink({ book, className, children, coverRef }) {
  return (
    <Link
      to={`/books/${book.slug}`}
      className={className}
      viewTransition
      onClick={() => {
        // Only the clicked cover gets the shared name, so duplicates on the page never clash.
        if (coverRef.current) coverRef.current.style.viewTransitionName = coverTransitionName(book.slug);
      }}
    >
      {children}
    </Link>
  );
}

export function BookTile({ book }) {
  const coverRef = useRef(null);
  return (
    <BookLink book={book} className="book-tile" coverRef={coverRef}>
      <Cover book={book} coverRef={coverRef} />
      <div>
        <h3>{book.title}</h3>
        {book.author && <div className="meta">{book.author}</div>}
      </div>
      <BookStats book={book} />
    </BookLink>
  );
}

export function BookCard({ book }) {
  const coverRef = useRef(null);
  return (
    <BookLink book={book} className="book-card" coverRef={coverRef}>
      <Cover book={book} coverRef={coverRef} small />
      <div style={{ minWidth: 0 }}>
        <h3>{book.title}</h3>
        <div className="small muted">{book.author || "Unknown author"}</div>
        <p className="theme">{book.theme}</p>
        <div className="row">
          <Stamp verdict={book.verdict} size="0.7rem" />
          <BookStats book={book} />
        </div>
      </div>
    </BookLink>
  );
}

export function BookGrid({ books, animate }) {
  return (
    <div className={`book-grid${animate ? " grid-enter" : ""}`}>
      {books.map((b) => (
        <BookTile key={b.id} book={b} />
      ))}
    </div>
  );
}

export function BookList({ books }) {
  return (
    <div className="book-list grid-enter">
      {books.map((b) => (
        <BookCard key={b.id} book={b} />
      ))}
    </div>
  );
}

export function BookGridSkeleton({ count = 8 }) {
  return (
    <div className="book-grid" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="book-tile">
          <div className="skeleton" style={{ aspectRatio: "2/3" }} />
          <div className="skeleton" style={{ height: 16, width: "80%" }} />
          <div className="skeleton" style={{ height: 12, width: "50%" }} />
        </div>
      ))}
    </div>
  );
}

/** A horizontally scrolling shelf, like a row in a store. */
export function Rail({ title, subtitle, books, seeAll }) {
  const track = useRef(null);
  if (!books?.length) return null;
  return (
    <section className="rail" aria-label={title}>
      <div className="rail-head">
        <div>
          <h2>{title}</h2>
          {subtitle && <p>{subtitle}</p>}
        </div>
        <div className="row">
          {seeAll && (
            <Link className="see-all" to={seeAll} viewTransition>
              See all
            </Link>
          )}
          <button className="btn btn-icon btn-sm" aria-label={`Scroll ${title} left`} onClick={() => scrollRail(track.current, -1)}>
            <IconLeft />
          </button>
          <button className="btn btn-icon btn-sm" aria-label={`Scroll ${title} right`} onClick={() => scrollRail(track.current, 1)}>
            <IconRight />
          </button>
        </div>
      </div>
      <div className="rail-track" ref={track}>
        {books.map((b) => (
          <BookTile key={b.id} book={b} />
        ))}
      </div>
    </section>
  );
}

export function BookRow({ book, children }) {
  return (
    <div className="book-row">
      <Cover book={book} small showStamp={false} />
      <div>
        <h3>
          <Link to={`/books/${book.slug}`}>{book.title}</Link>
        </h3>
        <div className="small muted">{book.author || "Unknown author"}</div>
      </div>
      <div className="row">{children}</div>
    </div>
  );
}
