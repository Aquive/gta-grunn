// Overgenomen uit leuven.site (MIT, Copyright (c) 2026 Living Boston contributors), web/src/engine/tile.worker.ts, aangepast voor GTA Grunn
/** Fetches and decodes tiles off the main thread. Groningen: buildings.bin (lib/tileCodec.js); typed arrays gaan overgedragen terug. */
import { decodeBuildingsFile, transferables } from './lib/tileCodec.js';

const post = postMessage;
onmessage = async (e) => {
  const { id, url } = e.data;
  try {
    const res = await decodeBuildingsFile(url);
    post({ id, ...res }, transferables(res));
  } catch (err) {
    post({ id, error: String(err?.message ?? err) });
  }
};
