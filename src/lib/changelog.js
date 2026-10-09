const TYPES = new Set(['feat', 'fix', 'perf']);

/** Parse `git log --format=%H%x1f%ad%x1f%s` naar [{hash, date, type, text}], nieuwste eerst, alleen feat/fix/perf. */
export function parseLog(text) {
  const out = [];
  for (const line of String(text).split('\n')) {
    const [hash, date, subject] = line.split('\x1f');
    if (!hash || !date || !subject) continue;
    const m = /^(\w+)(?:\([^)]*\))?!?:\s*(.*\S)\s*$/.exec(subject);
    if (!m || !TYPES.has(m[1])) continue;
    out.push({ hash, date, type: m[1], text: m[2] });
  }
  // stabiele sortering: Array.prototype.sort is stabiel, dus volgorde binnen een dag blijft
  return out.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
}

export function groupByDate(entries) {
  const days = [];
  for (const e of entries) {
    const last = days[days.length - 1];
    if (last && last.date === e.date) last.entries.push(e);
    else days.push({ date: e.date, entries: [e] });
  }
  return days;
}

/** De nieuwste n regels over dagen heen (days is nieuwste eerst). */
export function latestEntries(days, n = 5) {
  return (days ?? []).flatMap((d) => d.entries).slice(0, n);
}
