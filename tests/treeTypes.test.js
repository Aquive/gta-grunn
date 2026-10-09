import { it, expect } from 'vitest';
import { treeTypeOf } from '../src/lib/treeTypes.js';

it('negeert prototype-sleutels als genus (constructor, __proto__, toString)', () => {
  for (const genus of ['constructor', '__proto__', 'toString']) expect(typeof treeTypeOf({ x: 1, z: 2, genus })).toBe('string');
});
