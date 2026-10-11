import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

class FakeWorker {
  static mode = 'silent'; // 'silent' | 'error' | 'ok' | 'throw'
  static last = null;
  constructor() {
    if (FakeWorker.mode === 'throw') throw new Error('geen worker');
    this.terminated = false; FakeWorker.last = this;
  }
  postMessage(msg) {
    if (FakeWorker.mode === 'error') setTimeout(() => this.onerror?.(new Error('boem')), 0);
    if (FakeWorker.mode === 'ok') setTimeout(() => this.onmessage?.({ data: { id: msg.id, bitmap: { fake: 'bitmap' } } }), 0);
  }
  terminate() { this.terminated = true; }
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.resetModules();
  vi.spyOn(console, 'warn').mockImplementation(() => {});
  globalThis.Worker = FakeWorker;
  globalThis.OffscreenCanvas = class {};
  globalThis.createImageBitmap = () => {};
  FakeWorker.mode = 'silent'; FakeWorker.last = null;
});
afterEach(() => {
  vi.useRealTimers(); vi.restoreAllMocks();
  delete globalThis.Worker; delete globalThis.OffscreenCanvas; delete globalThis.createImageBitmap;
});

describe('startGraffitiAtlas', () => {
  it('geeft null (hoofdthread tekent zelf) na de time-out als de worker nooit antwoordt', async () => {
    const { startGraffitiAtlas } = await import('../src/graffiti.js');
    const p = startGraffitiAtlas(1000);
    let out = 'nog niet';
    p.then((v) => { out = v; });
    await vi.advanceTimersByTimeAsync(999);
    expect(out).toBe('nog niet');
    await vi.advanceTimersByTimeAsync(2);
    expect(out).toBeNull();
    expect(FakeWorker.last.terminated).toBe(true);
  });
  it('geeft null bij een worker-fout en de bitmap bij succes', async () => {
    const { startGraffitiAtlas } = await import('../src/graffiti.js');
    FakeWorker.mode = 'error';
    const p1 = startGraffitiAtlas(1000);
    FakeWorker.last.onerror(new Error('x'));
    expect(await p1).toBeNull();
    FakeWorker.mode = 'ok';
    const p2 = startGraffitiAtlas(1000);
    FakeWorker.last.onmessage({ data: { bitmap: 'bmp' } });
    expect(await p2).toBe('bmp');
  });
  it('geeft null als de Worker niet te maken is of ontbreekt', async () => {
    const { startGraffitiAtlas } = await import('../src/graffiti.js');
    FakeWorker.mode = 'throw';
    expect(await startGraffitiAtlas(1000)).toBeNull();
    delete globalThis.Worker;
    expect(await startGraffitiAtlas(1000)).toBeNull();
  });
});

describe('drawInWorker (sign-atlas-worker)', () => {
  it('geeft null na de time-out als de worker niet antwoordt', async () => {
    const { drawInWorker } = await import('../src/atlasClient.js');
    const p = drawInWorker('signs', {}, 500);
    let out = 'nog niet';
    p.then((v) => { out = v; });
    await vi.advanceTimersByTimeAsync(499);
    expect(out).toBe('nog niet');
    await vi.advanceTimersByTimeAsync(2);
    expect(out).toBeNull();
  });
  it('geeft de bitmap bij een antwoord en wist de time-out', async () => {
    FakeWorker.mode = 'ok';
    const { drawInWorker } = await import('../src/atlasClient.js');
    const p = drawInWorker('signs', {}, 500);
    await vi.advanceTimersByTimeAsync(10);
    expect(await p).toEqual({ fake: 'bitmap' });
    expect(vi.getTimerCount()).toBe(0);
  });
  it('geeft alle wachtende aanroepen null bij een worker-fout, daarna blijft het null', async () => {
    const { drawInWorker } = await import('../src/atlasClient.js');
    const p1 = drawInWorker('signs', {}, 500), p2 = drawInWorker('borden', {}, 500);
    FakeWorker.last.onerror(new Error('x'));
    expect(await p1).toBeNull(); expect(await p2).toBeNull();
    expect(await drawInWorker('signs', {}, 500)).toBeNull();
  });
  it('geeft null zonder Worker', async () => {
    delete globalThis.Worker;
    const { drawInWorker } = await import('../src/atlasClient.js');
    expect(await drawInWorker('signs', {})).toBeNull();
  });
});
