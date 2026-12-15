import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const pct = (n, total) => total ? Math.round((1000 * n) / total) / 10 : 0;

export function writeResult(slug, result) {
  const out = path.join(ROOT, '.cache/spikes');
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(path.join(out, `${slug}.json`), JSON.stringify(result, null, 2));
  console.log(JSON.stringify(result, null, 2));
  return result;
}

export async function fetchChecked(url, opts = {}) {
  const res = await fetch(url, { ...opts, headers: { 'User-Agent': 'gta-grun-data-spike/0.1', Accept: 'application/json,text/plain,*/*', ...(opts.headers ?? {}) }, signal: AbortSignal.timeout(opts.timeoutMs ?? 30000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} voor ${url}`);
  return res;
}

export async function fetchJson(url, opts = {}) {
  return (await fetchChecked(url, opts)).json();
}

export const runMain = (metaUrl, main) => {
  if (process.argv[1] === fileURLToPath(metaUrl)) main().catch((e) => { console.error(e.message); process.exit(1); });
};
