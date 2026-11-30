import { useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet, ScrollRestoration, useLocation, useNavigate } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../lib/auth.jsx";
import { PORTFOLIO_URL, useTheme } from "../lib/hooks.js";
import { api } from "../lib/api.js";
import { Avatar } from "./ui.jsx";
import { SearchProvider, shortcutLabel, useSearch } from "./Search.jsx";
import { useAiEnabled } from "./AI.jsx";
import { IconExternal, IconMenu, IconMoon, IconPen, IconSearch, IconSparkle, IconSun } from "./Icons.jsx";

export function BrandMark() {
  return (
    <svg className="brand-mark" viewBox="0 0 64 64" aria-hidden>
      <rect width="64" height="64" rx="14" fill="var(--ink)" />
      <rect x="16" y="12" width="26" height="40" rx="3" fill="var(--paper)" />
      <rect x="20" y="18" width="14" height="3" rx="1.5" fill="var(--ink)" />
      <rect x="20" y="24" width="10" height="3" rx="1.5" fill="var(--ink)" />
      <g transform="rotate(-14 40 40)">
        <rect x="26" y="33" width="30" height="13" rx="3" fill="none" stroke="var(--skip)" strokeWidth="3.5" />
      </g>
    </svg>
  );
}

function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();
  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", esc);
    };
  }, []);
  return (
    <div className="dropdown" ref={ref}>
      <button className="btn btn-ghost" style={{ padding: 3, borderRadius: 999 }} onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account menu">
        <Avatar user={user} />
      </button>
      {open && (
        <div className="dropdown-menu" onClick={() => setOpen(false)}>
          <div className="who">
            Signed in as <strong>@{user.username}</strong>
          </div>
          <hr />
          <Link to="/write">Write a summary</Link>
          <Link to="/me/library">Your library</Link>
          <Link to="/me/submissions">Your submissions</Link>
          <Link to={`/u/${user.username}`}>Your profile</Link>
          {isAdmin && <Link to="/admin">Admin dashboard</Link>}
          <Link to="/me/settings">Settings</Link>
          <hr />
          <button onClick={() => logout.mutate(undefined, { onSuccess: () => navigate("/") })}>Log out</button>
        </div>
      )}
    </div>
  );
}

function AdminBadge() {
  const { data } = useQuery({ queryKey: ["admin", "stats"], queryFn: () => api.get("/admin/stats"), refetchInterval: 60_000 });
  const n = (data?.pendingBooks ?? 0) + (data?.pendingEdits ?? 0);
  return (
    <NavLink to="/admin" viewTransition>
      Review{n > 0 && <span className="badge-count" aria-label={`${n} waiting`}>{n}</span>}
    </NavLink>
  );
}

function Header() {
  const { user, isAdmin, loading } = useAuth();
  const [theme, toggleTheme] = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const openSearch = useSearch();
  const aiEnabled = useAiEnabled();
  const { pathname } = useLocation();

  useEffect(() => setMenuOpen(false), [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 4);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header className={`site-header${scrolled ? " scrolled" : ""}`}>
      <div className="wrap">
        <Link to="/" className="brand" aria-label="Novels to Skip home" viewTransition>
          <BrandMark />
          <span>Novels to Skip</span>
        </Link>
        <nav className={`nav${menuOpen ? " open" : ""}`} aria-label="Main">
          <NavLink to="/books" viewTransition>
            Browse
          </NavLink>
          {aiEnabled && (
            <NavLink to="/discover" viewTransition className="nav-ai">
              <IconSparkle /> Discover
            </NavLink>
          )}
          <NavLink to="/about" viewTransition>
            How it works
          </NavLink>
          {user && (
            <NavLink to="/me/library" viewTransition>
              Library
            </NavLink>
          )}
          {isAdmin && <AdminBadge />}
          {!loading && !user && (
            <>
              <NavLink to="/login" className="nav-auth">
                Log in
              </NavLink>
              <NavLink to="/register" className="nav-auth">
                Sign up
              </NavLink>
            </>
          )}
        </nav>
        <button className="search-trigger" onClick={openSearch} aria-label="Search summaries">
          <IconSearch />
          <span className="label-text">Search books</span>
          <span className="kbd">{shortcutLabel}</span>
        </button>
        <div className="header-actions">
          <button className="btn btn-ghost btn-icon" onClick={toggleTheme} aria-label={theme === "dark" ? "Switch to light theme" : "Switch to dark theme"}>
            {theme === "dark" ? <IconSun /> : <IconMoon />}
          </button>
          {!loading &&
            (user ? (
              <>
                <Link to="/write" className="btn btn-primary hide-mobile" viewTransition>
                  <IconPen /> Write
                </Link>
                <UserMenu />
              </>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost hide-xs">
                  Log in
                </Link>
                <Link to="/register" className="btn btn-primary hide-mobile">
                  Sign up
                </Link>
              </>
            ))}
          <button className="btn btn-ghost btn-icon menu-toggle" onClick={() => setMenuOpen((o) => !o)} aria-expanded={menuOpen} aria-label="Menu">
            <IconMenu />
          </button>
        </div>
      </div>
    </header>
  );
}

function Footer() {
  const { user } = useAuth();
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-grid">
          <div>
            <Link to="/" className="brand">
              <BrandMark />
              <span>Novels to Skip</span>
            </Link>
            <p style={{ maxWidth: "34ch" }}>Honest summaries of the world's most-read novels, and a clear verdict on whether the full book is worth your time.</p>
          </div>
          <div>
            <h4>Explore</h4>
            <nav aria-label="Explore">
              <Link to="/books">All summaries</Link>
              <Link to="/books?sort=popular">Most liked</Link>
              <Link to="/books?sort=quick">Quick reads</Link>
              <Link to="/books?verdict=skip">Books to skip</Link>
            </nav>
          </div>
          <div>
            <h4>Community</h4>
            <nav aria-label="Community">
              <Link to="/about">How it works</Link>
              {user ? <Link to="/write">Write a summary</Link> : <Link to="/register">Create an account</Link>}
              {user && <Link to="/me/library">Your library</Link>}
            </nav>
          </div>
          <div>
            <h4>The creator</h4>
            <nav aria-label="Creator">
              <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer">
                Portfolio
              </a>
              <a href="https://github.com/itzjitesh" target="_blank" rel="noreferrer">
                GitHub
              </a>
              <a href="https://www.linkedin.com/in/singhjitesh/" target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </nav>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© {new Date().getFullYear()} Novels to Skip</span>
          <span>
            Designed and built by{" "}
            <a href={PORTFOLIO_URL} target="_blank" rel="noreferrer">
              Jitesh Singh <IconExternal style={{ width: 13, height: 13, verticalAlign: "-1px" }} />
            </a>
          </span>
        </div>
      </div>
    </footer>
  );
}

export default function Layout() {
  return (
    <SearchProvider>
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <Header />
      <main id="main">
        <div className="wrap">
          <Outlet />
        </div>
      </main>
      <Footer />
      <ScrollRestoration />
    </SearchProvider>
  );
}

export function RequireAuth({ children, admin }) {
  const { user, isAdmin, loading } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  useEffect(() => {
    if (!loading && !user) navigate(`/login?next=${encodeURIComponent(pathname)}`, { replace: true });
  }, [loading, user, navigate, pathname]);
  if (loading || !user) return null;
  if (admin && !isAdmin) return <p className="muted">This page is for admins only.</p>;
  return children;
}
