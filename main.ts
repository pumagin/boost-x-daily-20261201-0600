import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

// Copy the entry's post list (POSTS.json) from this repository into the
// grader's output directory. Nothing else is written, and the output
// directory itself is never removed: only its children are cleared first,
// so a mounted /output volume stays intact.
const root = dirname(fileURLToPath(import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? join(root, "out");
const postsPath = join(root, "POSTS.json");

// Validate the post list before anything is copied: a stale or malformed
// POSTS.json must fail loudly instead of shipping a broken entry. The list
// has to be an object with a "posts" array of 1 to 4 entries, each an X post
// URL of the form https://x.com/<handle>/status/<digits> (twitter.com and
// the /i/web/status/<digits> form are accepted too).
let parsed: unknown;
try {
  parsed = JSON.parse(readFileSync(postsPath, "utf8"));
} catch (error) {
  console.error(`error: POSTS.json is not valid JSON: ${(error as Error).message}`);
  process.exit(1);
}
if (typeof parsed !== "object" || parsed === null || !Array.isArray((parsed as { posts?: unknown }).posts)) {
  console.error('error: POSTS.json must be an object with a "posts" array');
  process.exit(1);
}
const posts = (parsed as { posts: unknown[] }).posts;
if (posts.length < 1 || posts.length > 4) {
  console.error(`error: POSTS.json must list 1 to 4 posts, found ${posts.length}`);
  process.exit(1);
}
const postUrl = /^https:\/\/(?:x\.com|twitter\.com)\/(?:[A-Za-z0-9_]+\/status\/\d+|i\/web\/status\/\d+)$/;
for (const entry of posts) {
  if (typeof entry !== "string" || !postUrl.test(entry)) {
    console.error(`error: invalid post URL in POSTS.json: ${JSON.stringify(entry)} (expected https://x.com/<handle>/status/<digits>)`);
    process.exit(1);
  }
}

mkdirSync(out, { recursive: true });
for (const child of readdirSync(out)) {
  rmSync(join(out, child), { recursive: true, force: true });
}
copyFileSync(postsPath, join(out, "POSTS.json"));
