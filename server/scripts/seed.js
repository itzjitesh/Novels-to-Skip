/** Adds the starter library by hand (the server also does this once on start). Usage: npm run seed */
import mongoose from "mongoose";
import { seedStarterLibrary } from "../src/seed.js";

if (!process.env.MONGO_URI) {
  console.error("Set MONGO_URI first.");
  process.exit(1);
}
await mongoose.connect(process.env.MONGO_URI);
const added = await seedStarterLibrary({ db: mongoose.connection.db, force: true });
console.log(`Added ${added} summaries.`);
await mongoose.disconnect();
