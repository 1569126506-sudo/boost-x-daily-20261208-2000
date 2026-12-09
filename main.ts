// Entry for make.fun's "Boost make.fun's newest posts on X" bounty (Node 22,
// standard library only). The entry itself is the posts on X: up to four quote
// posts from one public account, each answering a different one of make.fun's
// newest posts. This program's job is to validate the list of those posts and
// hand it to the grader.
//
// It reads POSTS.json from the bot directory, checks that it holds 1-4 post
// addresses, that every address is an x.com status link, and that all of them
// come from the same account. If anything fails it exits 1 without writing
// output; if everything passes it writes the list to /output/POSTS.json and
// exits 0.
//
// Outside the grader's container, MAKEFUN_BOT_DIR and MAKEFUN_OUTPUT_DIR
// stand in for /bot and /output:
//   mkdir -p out && MAKEFUN_BOT_DIR=. MAKEFUN_OUTPUT_DIR=out node main.ts

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const BOT_DIR = process.env.MAKEFUN_BOT_DIR ?? '/bot';
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const POST_RE = /^https:\/\/x\.com\/([A-Za-z0-9_]{1,15})\/status\/(\d+)$/;

function fail(message: string): never {
  console.error(`POSTS.json rejected: ${message}`);
  process.exit(1);
}

let raw: string;
try {
  raw = readFileSync(join(BOT_DIR, 'POSTS.json'), 'utf8');
} catch (err) {
  fail(`could not be read from ${BOT_DIR}: ${(err as Error).message}`);
}

let parsed: unknown;
try {
  parsed = JSON.parse(raw as string);
} catch (err) {
  fail(`is not valid JSON: ${(err as Error).message}`);
}

const posts = (parsed as { posts?: unknown }).posts;
if (!Array.isArray(posts)) {
  fail('must hold a "posts" array');
}
if (posts.length < 1 || posts.length > 4) {
  fail(`holds ${posts.length} posts, expected 1 to 4`);
}

const handles = new Set<string>();
const seen = new Set<string>();
for (const [index, entry] of posts.entries()) {
  if (typeof entry !== 'string') {
    fail(`post ${index + 1} is not a string`);
  }
  const match = POST_RE.exec(entry);
  if (match === null) {
    fail(`post ${index + 1} is not an x.com status link: ${entry}`);
  }
  const handle = match[1] as string;
  if (handle.toLowerCase() === 'makefunai') {
    fail(`post ${index + 1} is by @makefunai itself, which cannot enter`);
  }
  if (seen.has(entry)) {
    fail(`post ${index + 1} repeats an earlier address: ${entry}`);
  }
  seen.add(entry);
  handles.add(handle);
}
if (handles.size !== 1) {
  fail(`posts come from ${handles.size} accounts, expected one`);
}

mkdirSync(OUTPUT_DIR, { recursive: true });
writeFileSync(
  join(OUTPUT_DIR, 'POSTS.json'),
  JSON.stringify({ posts }, null, 2) + '\n',
  'utf8',
);
console.log(`OK: ${posts.length} posts from @${[...handles][0]}, written to ${join(OUTPUT_DIR, 'POSTS.json')}`);
