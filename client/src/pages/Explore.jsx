import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useInfiniteQuery, useQuery } from "@tanstack/react-query";
import { api, qs } from "../lib/api.js";
import { useDebounced, useTitle, VERDICTS } from "../lib/hooks.js";
import { BookGrid, BookGridSkeleton, BookList, Stamp } from "../components/Book.jsx";
import { Empty, ErrorState, Spinner } from "../components/ui.jsx";
import { IconGrid, IconList, IconSearch } from "../components/Icons.jsx";

const SORT_LABELS = {
  newest: "Newest",
  popular: "Most liked",
  top: "Best rated",
  quick: "Quickest to read",
  saves: "Most time saved",
  title: "Title A–Z",
};
const PAGE = 18;
const VIEW_KEY = "nts-browse-view";

export default function Explore() {
  const [params, setParams] = useSearchParams();
  const q = params.get("q") || "";
  const genre = params.get("genre") || "";
  const verdict = params.get("verdict") || "";
  const sort = params.get("sort") || "newest";

  const [search, setSearch] = useState(q);
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) || "grid";
    } catch {
      return "grid";
    }
  });
  const debounced = useDebounced(search, 300);
  useTitle(q ? `Search: ${q}` : genre ? `${genre.charAt(0).toUpperCase() + genre.slice(1)} summaries` : "Browse summaries");

  const update = (patch) => {
    const next = new URLSearchParams(params);
    for (const [k, v] of Object.entries(patch)) (v ? next.set(k, v) : next.delete(k));
    setParams(next, { replace: true });
  };

  useEffect(() => {
    if (debounced.trim() !== q) update({ q: debounced.trim() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);
  useEffect(() => setSearch(q), [q]);
  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      /* storage unavailable */
    }
  }, [view]);

  const filters = { q, genre, verdict, sort };
  const list = useInfiniteQuery({
    queryKey: ["books", filters],
    queryFn: ({ pageParam }) => api.get(`/books${qs({ ...filters, page: pageParam, limit: PAGE })}`),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
    placeholderData: (prev) => prev,
  });
  const genres = useQuery({ queryKey: ["genres"], queryFn: () => api.get("/books/genres"), staleTime: 5 * 60_000 });

  // Load the next page when the sentinel scrolls near the viewport.
  const sentinel = useRef(null);
  useEffect(() => {
    const el = sentinel.current;
    if (!el || !list.hasNextPage) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && !list.isFetchingNextPage && list.fetchNextPage(), { rootMargin: "600px" });
    io.observe(el);
    return () => io.disconnect();
  }, [list.hasNextPage, list.isFetchingNextPage, list.fetchNextPage, list]);

  const items = list.data?.pages.flatMap((p) => p.items) ?? [];
  const total = list.data?.pages[0]?.total ?? 0;
  const filtering = q || genre || verdict;

  return (
    <>
      <div className="explore-head">
        <div className="page-head" style={{ margin: 0 }}>
          <h1>Browse summaries</h1>
          <p>Find a novel and decide in five minutes whether it deserves your next twenty hours.</p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="search-wrap">
          <IconSearch />
          <label htmlFor="explore-q" className="sr-only">
            Search
          </label>
          <input id="explore-q" type="search" className="input" placeholder="Search a title, author or genre" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <div className="segmented" role="group" aria-label="Verdict">
          <button aria-pressed={!verdict} onClick={() => update({ verdict: "" })}>
            All
          </button>
          {Object.entries(VERDICTS).map(([k, v]) => (
            <button key={k} aria-pressed={verdict === k} onClick={() => update({ verdict: verdict === k ? "" : k })}>
              {v.short}
            </button>
          ))}
        </div>
        <label htmlFor="sort" className="sr-only">
          Sort by
        </label>
        <select id="sort" className="select" value={sort} onChange={(e) => update({ sort: e.target.value })}>
          {Object.entries(SORT_LABELS).map(([k, v]) => (
            <option key={k} value={k}>
              {v}
            </option>
          ))}
        </select>
        <div className="segmented" role="group" aria-label="Layout">
          <button aria-pressed={view === "grid"} aria-label="Grid view" onClick={() => setView("grid")}>
            <IconGrid />
          </button>
          <button aria-pressed={view === "list"} aria-label="List view" onClick={() => setView("list")}>
            <IconList />
          </button>
        </div>
      </div>

      {genres.data?.genres?.length > 0 && (
        <div className="chip-scroller" role="group" aria-label="Genre">
          <button className={`chip${!genre ? " on" : ""}`} aria-pressed={!genre} onClick={() => update({ genre: "" })}>
            All genres
          </button>
          {genres.data.genres.map((g) => (
            <button key={g.name} className={`chip${genre === g.name ? " on" : ""}`} aria-pressed={genre === g.name} onClick={() => update({ genre: genre === g.name ? "" : g.name })}>
              {g.name} <span className="n">{g.count}</span>
            </button>
          ))}
        </div>
      )}

      <p className="result-line" aria-live="polite">
        {list.data && (
          <>
            {total} {total === 1 ? "summary" : "summaries"}
            {verdict && (
              <>
                {" "}
                marked <Stamp verdict={verdict} size="0.68rem" />
              </>
            )}
            {genre && (
              <>
                {" "}
                in <strong style={{ textTransform: "capitalize" }}>{genre}</strong>
              </>
            )}
            {q && <> matching “{q}”</>}
            {filtering && (
              <button className="btn btn-ghost btn-sm" onClick={() => setParams({}, { replace: true })}>
                Clear filters
              </button>
            )}
          </>
        )}
      </p>

      {list.error ? (
        <ErrorState error={list.error} retry={list.refetch} />
      ) : list.isLoading ? (
        <BookGridSkeleton count={12} />
      ) : items.length === 0 ? (
        <Empty title="No summaries match" action={filtering && <button className="btn" onClick={() => setParams({}, { replace: true })}>Clear filters</button>}>
          Try a different spelling, or remove a filter.
        </Empty>
      ) : (
        <div style={{ opacity: list.isPlaceholderData ? 0.55 : 1, transition: "opacity 200ms" }} key={JSON.stringify(filters) + view}>
          {view === "list" ? <BookList books={items} /> : <BookGrid books={items} animate />}
          <div className="load-more" ref={sentinel}>
            {list.isFetchingNextPage ? <Spinner /> : list.hasNextPage ? <button className="btn" onClick={() => list.fetchNextPage()}>Load more</button> : items.length > PAGE && <span className="small faint">That's everything.</span>}
          </div>
        </div>
      )}
    </>
  );
}
