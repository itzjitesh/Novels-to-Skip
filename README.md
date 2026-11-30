# Novels to Skip

**Read the summary. Skip the book.**

Novels to Skip is a community site for honest novel summaries. Each one covers what the book is really about, the key points, the story without spoilers, the ending behind a reveal button, and a verdict: **Skip it**, **Skim it** or **Read it**.

## Features

**Starter library.** 30 original summaries of the most-read novels, from *1984* and *Pride and Prejudice* to *Harry Potter*, *The Hunger Games* and *Gone Girl*, load automatically the first time the server starts. A marker in the database makes sure this only happens once, so a book you delete later won't come back. Set `SEED_STARTER_LIBRARY=false` to turn it off.

**AI features** (optional; they turn on when an AI key is set)
- **Ask about this book**: a chat panel on every summary page. Answers stay grounded in the summary, and the ending stays hidden unless the reader turns on spoilers.
- **Find your next read**: readers describe a mood or a book they loved, and AI picks 3–5 books from *this site's library* with a reason for each (home page and `/discover`).
- **AI drafts** for writers on the Write page.
- Works with **Google Gemini** (free tier) or **Anthropic Claude**. Requests are rate-limited per hour, with lower limits for guests.

**Reading experience**
- Covers glide from the list into the book page (View Transitions API). Every animation respects "reduce motion".
- Quick search from anywhere with ⌘K / Ctrl K or `/`, with keyboard navigation and recent searches.
- Reading settings: text size, serif or sans typeface, and Paper, Sepia or Night pages, remembered per browser.
- A reading progress bar, an "on this page" menu that follows your scroll, and the time left to read.
- Home page shelves that scroll sideways: trending, spotlight carousel, short books, biggest time savers, top genres and safe to skip.
- Browse with infinite scroll, grid or list view, verdict and genre filters, and sorting by most liked, best rated, quickest to read or most time saved.

**Readers**
- Browse, search (title, author, genre) and filter by verdict and genre. Sort by newest, most liked, best rated or title.
- Book pages with key points, spoiler-safe story, a hidden ending, reading time and an estimate of the hours you save.
- Like, rate (1–5), save to your library, and put books on shelves: *Want to read*, *Reading*, *Finished*, *Skipped*.
- Comments with one level of replies.
- Public profiles, a library page, and dark mode.

**Writers**
- Any signed-up user can write a summary. It goes to the admin review queue before it's published.
- Drafts autosave in the browser.
- Optional **AI draft**: enter a title and Claude fills in every field for the writer to check and rewrite.
- **Suggest an edit** on any live summary. An admin sees the changes side by side with the original and publishes or declines them.
- A *Your submissions* page shows the status of everything sent, plus admin notes.

**Admins**
- A dashboard with live stats, a queue of new summaries (publish, edit, or send back with a reason), and edit suggestions with a before/after view. It warns you when a summary changed after the suggestion was made.
- Feature summaries on the home page, edit or delete anything, promote or suspend users.

**Under the hood**
- Each summary page includes SEO tags rendered on the server (title, description, Open Graph, JSON-LD), plus `sitemap.xml` and `robots.txt`.
- httpOnly cookie sessions, bcrypt passwords, rate-limited login and sign-up, Helmet security headers with a content security policy, and validation on every input (zod).

## Tech stack

| Part | Stack |
| --- | --- |
| Frontend | React 18, Vite, React Router, TanStack Query, plain CSS with design tokens |
| Backend | Node 22, Express, Mongoose (MongoDB), zod, JWT in httpOnly cookies |
| Fonts | Plus Jakarta Sans (interface), Newsreader (reading) |

```
client/          React app (Vite)
  src/pages/     One file per page
  src/components/
  src/styles/app.css   Design tokens and all styles
server/
  src/models/    User, Book, Comment, Rating, EditRequest
  src/routes/    auth, books, admin, ai, seo, misc (me/users/comments)
  scripts/       migrate-legacy, make-admin, seed
  test/          node:test + supertest
```

## Run it locally

You need Node 22.9+ and a MongoDB database. A free MongoDB Atlas cluster works, or run MongoDB locally.

```bash
npm run install:all
cp .env.example .env        # then fill in MONGO_URI and JWT_SECRET
# The 30-book starter library loads automatically on first start.
npm run dev:server          # API on http://localhost:5000
npm run dev:client          # app on http://localhost:5173
```

To become an admin, put your email in `ADMIN_EMAILS` before signing up, or run:

```bash
npm run make-admin --prefix server -- you@example.com
```

### Tests

```bash
npm test                                                        # unit and HTTP tests, no database needed
TEST_MONGO_URI=mongodb://127.0.0.1:27017/nts-test npm test      # also runs the full flow tests (wipes that DB)
```

## Moving data over from v1

v1 stored books as `{ title, description, bulletPoint, mainTheme }`, and users without usernames (database `NovelDB`). **The server migrates them automatically on startup**: point `MONGO_URI` at the old database and deploy. It's safe on every start, because migrated documents are skipped. You can also run it by hand with `npm run migrate:legacy --prefix server`. Old passwords keep working, and existing accounts whose email is in `ADMIN_EMAILS` become admins. Afterwards, open each migrated summary as an admin to add the author, genres and verdict.

## Deploy

The server serves both the API and the built React app, so the whole site is one web service.

**Render (blueprint included):** New → Blueprint → pick this repo. Then set `MONGO_URI`, `ADMIN_EMAILS` and `SITE_URL` in the dashboard. To turn on AI, also add `GEMINI_API_KEY` (free at https://aistudio.google.com/apikey) or `ANTHROPIC_API_KEY`.

**Any Node host:**

```bash
npm run build
NODE_ENV=production npm start
```

In MongoDB Atlas, allow your host's IP address under Network Access.

## Environment variables

See [`.env.example`](.env.example). `MONGO_URI` and `JWT_SECRET` are required in production.

---

Designed and built by [Jitesh Singh](https://itzjitesh.netlify.app/).
