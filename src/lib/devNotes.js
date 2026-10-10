// Dev-meldtoets (F8): melding uit het spel → regel in de Inbox van docs/backlog.md (vite-plugin in vite.config.js).
// Pure helpers, ook door de Node-kant (plugin) gebruikt.
export const INBOX_HEADING = '## Inbox (meldtoets F8, nog indelen)';

/** Eén backlogregel: [G], tekst, spawn-URL, tijdstip en (optioneel) het foto-pad. */
export function noteLine({ text, url, at, photo, foot }) {
  const clean = String(text ?? '').replace(/\s+/g, ' ').trim() || '(geen tekst)';
  const extra = [foot ? 'te voet' : 'in auto', at, photo ? `foto ${photo}` : null].filter(Boolean).join(', ');
  return `- [ ] **[G]** ${clean} — ${url} (${extra})`;
}

/** Zet een regel onderaan de Inbox-sectie; maakt die sectie aan (vóór de eerste ## na de intro) als die ontbreekt. */
export function addToInbox(md, line) {
  const lines = md.split('\n');
  let i = lines.indexOf(INBOX_HEADING);
  if (i < 0) {
    const first = lines.findIndex((l) => l.startsWith('## '));
    const at = first < 0 ? lines.length : first;
    lines.splice(at, 0, INBOX_HEADING, '');
    i = at;
  }
  let end = i + 1;
  while (end < lines.length && !lines[end].startsWith('## ')) end++;
  let insert = end;
  while (insert > i + 1 && lines[insert - 1].trim() === '') insert--;
  lines.splice(insert, 0, line);
  return lines.join('\n');
}
