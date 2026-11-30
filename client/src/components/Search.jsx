import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { api, qs } from "../lib/api.js";
import { useDebounced, VERDICTS } from "../lib/hooks.js";
import { Cover } from "./Book.jsx";
import { IconBook, IconHash, IconReturn, IconSearch } from "./Icons.jsx";

const SearchContext = createContext(() => {});
export const useSearch = () => useContext(SearchContext);

const RECENT_KEY = "nts-recent-searches";
const readRecent = () => {
  try {
    return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]");
  } catch {
    return [];
  }
};
const saveRecent = (q) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([q, ...readRecent().filter((x) => x !== q)].slice(0, 5)));
  } catch {
    /* storage unavailable */
  }
};

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
export const shortcutLabel = isMac ? "⌘K" : "Ctrl K";

function Palette({ onClose }) {
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const [index, setIndex] = useState(0);
  const dq = useDebounced(q.trim(), 160);
  const listRef = useRef(null);

  const results = useQuery({
    queryKey: ["palette", dq],
    queryFn: () => api.get(`/books${qs({ q: dq, limit: 7, sort: "popular" })}`),
    enabled: dq.length > 0,
    placeholderData: (prev) => prev,
  });
  const genres = useQuery({ queryKey: ["genres"], queryFn: () => api.get("/books/genres"), staleTime: 5 * 60_000 });
  const recent = useMemo(readRecent, []);

  // Everything the arrow keys can move through, in display order.
  const items = useMemo(() => {
    const out = [];
    if (dq) {
      (results.data?.items ?? []).forEach((b) => out.push({ type: "book", book: b, go: `/books/${b.slug}` }));
      out.push({ type: "all", label: `See all results for “${dq}”`, go: `/books?q=${encodeURIComponent(dq)}` });
    } else {
      recent.forEach((r) => out.push({ type: "recent", label: r, go: `/books?q=${encodeURIComponent(r)}` }));
      Object.entries(VERDICTS).forEach(([k, v]) => out.push({ type: "verdict", label: v.label, sub: v.help, go: `/books?verdict=${k}` }));
      (genres.data?.genres ?? []).slice(0, 6).forEach((g) => out.push({ type: "genre", label: g.name, sub: `${g.count} summaries`, go: `/books?genre=${encodeURIComponent(g.name)}` }));
    }
    return out;
  }, [dq, results.data, genres.data, recent]);

  useEffect(() => setIndex(0), [dq]);
  useEffect(() => {
    listRef.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: "nearest" });
  }, [index]);

  const choose = (item) => {
    if (!item) return;
    if (dq) saveRecent(dq);
    onClose();
    navigate(item.go, { viewTransition: true });
  };

  const onKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndex((i) => Math.min(items.length - 1, i + 1));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndex((i) => Math.max(0, i - 1));
    } else if (e.key === "Enter") {
      e.preventDefault();
      choose(items[index] ?? (dq && { go: `/books?q=${encodeURIComponent(dq)}` }));
    } else if (e.key === "Escape") onClose();
  };

  let lastGroup = null;
  const groupLabel = { book: "Summaries", all: null, recent: "Recent searches", verdict: "Browse by verdict", genre: "Popular genres" };

  return (
    <div className="palette-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Search summaries">
        <div className="palette-input">
          <IconSearch />
          <input
            autoFocus
            type="search"
            placeholder="Search titles, authors or genres"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={items[index] ? `pi-${index}` : undefined}
          />
          <span className="kbd">Esc</span>
        </div>
        <div className="palette-list" id="palette-list" role="listbox" ref={listRef}>
          {dq && results.data && results.data.items.length === 0 && <div className="palette-empty">No summaries match “{dq}” yet.</div>}
          {items.map((item, i) => {
            const label = groupLabel[item.type];
            const header = label && label !== lastGroup ? label : null;
            lastGroup = label ?? lastGroup;
            return (
              <div key={`${item.type}-${item.go}`}>
                {header && <div className="palette-group">{header}</div>}
                <div
                  id={`pi-${i}`}
                  role="option"
                  aria-selected={i === index}
                  className="palette-item"
                  onMouseMove={() => i !== index && setIndex(i)}
                  onClick={() => choose(item)}
                >
                  {item.type === "book" ? (
                    <Cover book={item.book} small />
                  ) : (
                    <span className="palette-icon">{item.type === "genre" ? <IconHash /> : item.type === "verdict" ? <IconBook /> : <IconSearch />}</span>
                  )}
                  <span>
                    <span className="t" style={item.type === "genre" ? { textTransform: "capitalize" } : undefined}>
                      {item.type === "book" ? item.book.title : item.label}
                    </span>
                    {(item.type === "book" ? item.book.author : item.sub) && <span className="s">{item.type === "book" ? item.book.author : item.sub}</span>}
                  </span>
                  {i === index && <IconReturn className="icon faint" />}
                </div>
              </div>
            );
          })}
        </div>
        <div className="palette-foot">
          <span>
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> to move
          </span>
          <span>
            <span className="kbd">↵</span> to open
          </span>
          <span>
            <span className="kbd">{shortcutLabel}</span> anywhere to search
          </span>
        </div>
      </div>
    </div>
  );
}

export function SearchProvider({ children }) {
  const [open, setOpen] = useState(false);
  const openSearch = useCallback(() => setOpen(true), []);

  useEffect(() => {
    const onKey = (e) => {
      const typing = /input|textarea|select/i.test(e.target.tagName) || e.target.isContentEditable;
      if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      } else if (e.key === "/" && !typing) {
        e.preventDefault();
        setOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [open]);

  return (
    <SearchContext.Provider value={openSearch}>
      {children}
      {open && <Palette onClose={() => setOpen(false)} />}
    </SearchContext.Provider>
  );
}
