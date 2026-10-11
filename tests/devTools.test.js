import { describe, it, expect } from 'vitest';
import { resumeDate, resumeState, loadResume, saveResume, wantsResume, spawnUrl, RESUME_KEY, RESUME_MAX_AGE } from '../src/lib/devResume.js';
import { noteLine, addToInbox, INBOX_HEADING } from '../src/lib/devNotes.js';

const mem = () => { const m = new Map(); return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) }; };

describe('devResume', () => {
  it('bewaart en leest de stand terug', () => {
    const s = mem();
    saveResume(s, resumeState({ x: 12.345, z: -40.06, heading: 1.5708, foot: true, hours: 21.5 }, 1000));
    expect(loadResume(s, 2000)).toEqual({ x: 12.3, z: -40.1, h: 1.57, foot: true, hours: 21.5, date: null, t: 1000 });
  });
  it('negeert te oude, kapotte of ontbrekende stand', () => {
    const s = mem();
    expect(loadResume(s)).toBeNull();
    s.setItem(RESUME_KEY, '{kapot');
    expect(loadResume(s)).toBeNull();
    saveResume(s, resumeState({ x: 1, z: 2, heading: 0, hours: 12 }, 0));
    expect(loadResume(s, RESUME_MAX_AGE + 1)).toBeNull();
    s.setItem(RESUME_KEY, JSON.stringify({ x: 1, z: NaN, h: 0, hours: 1, t: 0 }));
    expect(loadResume(s, 0)).toBeNull();
  });
  it('alleen zonder expliciete spawn, cam of fresh', () => {
    const q = (s) => new URLSearchParams(s);
    expect(wantsResume(q(''))).toBe(true);
    expect(wantsResume(q('?time=night'))).toBe(true);
    expect(wantsResume(q('?x=1&z=2'))).toBe(false);
    expect(wantsResume(q('?cam=museum'))).toBe(false);
    expect(wantsResume(q('?fresh=1'))).toBe(false);
  });
  it('spawn-URL met tijd', () => {
    expect(spawnUrl('http://localhost:5173', { x: 1.5, z: -2, h: 0.5, hours: 21.75 }))
      .toBe('http://localhost:5173/?x=1.5&z=-2&h=0.5&time=21%3A45');
  });
});

describe('devNotes', () => {
  const md = '# Backlog\n\nIntro.\n\n## Lopend\n- [ ] iets\n';
  it('maakt de Inbox aan vóór de eerste sectie', () => {
    const out = addToInbox(md, '- [ ] a');
    expect(out).toBe(`# Backlog\n\nIntro.\n\n${INBOX_HEADING}\n- [ ] a\n\n## Lopend\n- [ ] iets\n`);
  });
  it('voegt onderaan de bestaande Inbox toe', () => {
    const out = addToInbox(addToInbox(md, '- [ ] a'), '- [ ] b');
    expect(out).toContain(`${INBOX_HEADING}\n- [ ] a\n- [ ] b\n\n## Lopend`);
  });
  it('regel met [G], url en context', () => {
    expect(noteLine({ text: '  rode\nklinkers ', url: 'http://x/?x=1', at: '2026-10-10 14:03', photo: '.superpowers/notes/a.png', foot: true }))
      .toBe('- [ ] **[G]** rode klinkers — http://x/?x=1 (te voet, 2026-10-10 14:03, foto .superpowers/notes/a.png)');
  });
});

describe('devResume datum', () => {
  it('bewaart de speldatum en kiest ?date= boven de sessie boven vandaag', () => {
    const st = resumeState({ x: 1, z: 2, heading: 0, foot: false, hours: 12, date: '2026-12-21' }, 5);
    expect(st.date).toBe('2026-12-21');
    expect(resumeDate(new URLSearchParams('date=2026-06-21'), st)).toBe('2026-06-21');
    expect(resumeDate(new URLSearchParams(''), st)).toBe('2026-12-21');
    expect(resumeDate(new URLSearchParams(''), null)).toBeNull();
    expect(resumeDate(new URLSearchParams(''), { date: 'rommel' })).toBeNull();
    expect(spawnUrl('http://x', st)).toContain('date=2026-12-21');
  });
});
