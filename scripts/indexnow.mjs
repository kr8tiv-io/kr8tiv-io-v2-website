#!/usr/bin/env node
// IndexNow ping for kr8tiv.io (Bing, Yandex, Seznam, Naver and others share submissions).
// Usage:
//   node scripts/indexnow.mjs https://kr8tiv.io/blog/some-post/ ...   ping these URLs
//   node scripts/indexnow.mjs --git HEAD^1..HEAD                       ping pages whose source changed in that range
//   add --dry-run to print the payload without sending it
// The key file lives at public/<KEY>.txt and is served at https://kr8tiv.io/<KEY>.txt.
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const HOST = 'kr8tiv.io';
const KEY = 'cfac5b79dccb96f77ca5589b361e5152';
const KEY_FILE = `public/${KEY}.txt`;
const ENDPOINT = 'https://api.indexnow.org/indexnow';

const args = process.argv.slice(2);
const dry = args.includes('--dry-run');
const gi = args.indexOf('--git');
const range = gi >= 0 ? args[gi + 1] : null;
const explicit = args.filter((a, i) => a.startsWith('https://') && i !== gi + 1);

if (!existsSync(KEY_FILE) || readFileSync(KEY_FILE, 'utf8').trim() !== KEY) {
  console.error(`IndexNow: ${KEY_FILE} is missing or does not contain the key.`);
  process.exit(1);
}

function routeFor(file) {
  let m = file.match(/^src\/data\/blog\/([a-z0-9-]+)\.mdx?$/);
  if (m) return [`/blog/${m[1]}/`, '/blog/'];
  m = file.match(/^src\/pages\/(.+)\.(astro|md|mdx)$/);
  if (m && !m[1].includes('[')) {
    const p = m[1].replace(/(^|\/)index$/, '');
    return [p ? `/${p}/` : '/'];
  }
  if (file === 'src/data/blog' || file.startsWith('src/components/') || file.startsWith('src/layouts/')) return [];
  return [];
}

let urls = [...explicit];
if (range) {
  const files = execSync(`git diff --name-only --diff-filter=AMR ${range}`, { encoding: 'utf8' })
    .split('\n').filter(Boolean);
  for (const f of files) for (const r of routeFor(f)) urls.push(`https://${HOST}${r}`);
}
urls = [...new Set(urls)].filter((u) => new URL(u).host === HOST);

if (!urls.length) { console.log('IndexNow: no changed public URLs, nothing to send.'); process.exit(0); }

const body = { host: HOST, key: KEY, keyLocation: `https://${HOST}/${KEY}.txt`, urlList: urls.slice(0, 10000) };
console.log(`IndexNow: ${urls.length} URL(s)\n  ${urls.join('\n  ')}`);
if (dry) { console.log(JSON.stringify(body, null, 2)); process.exit(0); }

const res = await fetch(ENDPOINT, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify(body),
});
console.log(`IndexNow: HTTP ${res.status} ${res.statusText}`);
// 200 and 202 are success. 403 means the key file is not reachable yet, 422 means a URL does not match the host.
if (![200, 202].includes(res.status)) process.exitCode = 1;
