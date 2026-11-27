import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

import { chart, color, radius, size, space, touch } from './theme.ts';

test('el tema coincide con design/tokens.json', () => {
  const t = JSON.parse(readFileSync(new URL('../../../design/tokens.json', import.meta.url), 'utf8'));
  assert.deepEqual(color, t.color);
  assert.deepEqual(chart, t.chart);
  assert.deepEqual(size, t.fontSize);
  assert.deepEqual(space, t.space);
  assert.deepEqual(radius, t.radius);
  assert.deepEqual(touch, t.touchTarget);
});
