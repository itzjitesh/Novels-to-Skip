import Book from "./models/Book.js";
import User from "./models/User.js";
import part1 from "./data/starter-1.js";
import part2 from "./data/starter-2.js";

export const STARTER_LIBRARY = [...part2.slice(0, 6), ...part1, ...part2.slice(6)];
const MARKER = "starter-library-v1";
// Shown on the home page until an admin features something else.
const FEATURED = ["1984", "To Kill a Mockingbird", "Harry Potter and the Philosopher's Stone"];

/**
 * Adds the starter library once. A marker document records that it ran,
 * so books an admin deletes later don't come back on the next restart.
 * Books whose title already exists are skipped.
 */
export async function seedStarterLibrary({ db, log = console.log, force = false }) {
  const meta = db.collection("meta");
  if (!force && (await meta.findOne({ _id: MARKER }))) return 0;

  const admin = await User.findOne({ role: "admin" }).sort({ createdAt: 1 });
  let added = 0;
  const now = Date.now();
  for (const [i, data] of STARTER_LIBRARY.entries()) {
    if (await Book.exists({ title: data.title })) continue;
    await Book.create({
      ...data,
      slug: await Book.uniqueSlug(data.title),
      status: "published",
      featured: FEATURED.includes(data.title),
      createdBy: admin?._id ?? null,
      // Stagger publish dates so "newest" has a sensible order.
      publishedAt: new Date(now - i * 6 * 60 * 60 * 1000),
    });
    added += 1;
  }
  await meta.updateOne({ _id: MARKER }, { $set: { ranAt: new Date(), added } }, { upsert: true });
  if (added) log(`Added ${added} starter summaries to the library.`);
  return added;
}

/** Gives starter books with no writer to the first admin, once one exists. */
export async function claimOrphanBooks(log = console.log) {
  const admin = await User.findOne({ role: "admin" }).sort({ createdAt: 1 });
  if (!admin) return 0;
  const { modifiedCount } = await Book.updateMany({ createdBy: null }, { createdBy: admin._id });
  if (modifiedCount) log(`Assigned ${modifiedCount} summaries without a writer to @${admin.username}.`);
  return modifiedCount;
}
