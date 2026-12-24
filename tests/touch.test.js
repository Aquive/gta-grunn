// Regressie: src/touch.js gebruikte gas/brake/menuBtn/vBtn/eBtn zonder ze te maken (ReferenceError op touchapparaten).
import { it, expect } from 'vitest';

const el = () => {
  const e = { style: {}, children: [], textContent: '', listeners: {}, append(...c) { this.children.push(...c); }, appendChild(c) { this.children.push(c); return c; },
    addEventListener(t, f) { (this.listeners[t] ??= []).push(f); }, removeEventListener() {}, setPointerCapture() {}, releasePointerCapture() {},
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 100, height: 100 }), classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, querySelector: () => null };
  return e;
};

it('createTouch bouwt de overlay zonder ReferenceError en koppelt gas/rem aan de input', async () => {
  const body = el();
  globalThis.document = { createElement: el, body, getElementById: () => null };
  globalThis.window = globalThis; globalThis.innerWidth = 1000; globalThis.addEventListener = () => {};
  Object.defineProperty(globalThis, 'navigator', { value: { maxTouchPoints: 5 }, configurable: true });
  globalThis.KeyboardEvent ??= class { constructor(type, o) { Object.assign(this, { type, ...o }); } };
  const { createTouch } = await import('../src/touch.js');
  const sources = [];
  expect(() => createTouch({ addSource: (f) => sources.push(f) })).not.toThrow();
  expect(sources.length).toBeGreaterThan(0);
  const labels = JSON.stringify(body.children.map((c) => c.children.map((k) => k.textContent)));
  for (const t of ['GAS', 'REM', 'E', 'V', '☰', 'SPRING']) expect(labels).toContain(t);
});

it('heeft knoppen voor ansichtkaart (I) en fiets first person (Q)', async () => {
  const body = el();
  globalThis.document = { createElement: el, body, getElementById: () => null };
  const { createTouch } = await import('../src/touch.js');
  createTouch({ addSource() {} });
  const labels = JSON.stringify(body.children.map((c) => c.children.map((k) => k.textContent)));
  expect(labels).toContain('FP'); expect(labels).toContain('📷');
});
