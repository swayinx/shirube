import assert from 'node:assert/strict';
import test from 'node:test';
import {
  getStrokeViewBox,
  loadGlyphStrokes,
  resetStrokeCacheForTests,
  STROKE_VIEWBOX_V1,
  STROKE_VIEWBOX_V2,
  type KanjivgGlyph
} from './kanjivg-strokes';
import { matchStroke } from './stroke-matcher';

const originalFetch = globalThis.fetch;

test.afterEach(() => {
  resetStrokeCacheForTests();
  globalThis.fetch = originalFetch;
});

test('loadGlyphStrokes usa index.json v2 (viewBox 100, O(1) por nivel) y resuelve dakuten escalado', async () => {
  const requested: string[] = [];
  const fakeGlyph: KanjivgGlyph = {
    char: '一',
    codeHex: '04e00',
    strokes: [
      {
        index: 1,
        d: 'M10,50L90,50',
        startX: 10,
        startY: 50,
        median: [
          [10, 50],
          [50, 50],
          [90, 50]
        ]
      }
    ]
  };
  const fakeKa: KanjivgGlyph = {
    char: 'か',
    codeHex: '0304b',
    strokes: [
      {
        index: 1,
        d: 'M20,40L60,40',
        startX: 20,
        startY: 40,
        median: [
          [20, 40],
          [60, 40]
        ]
      }
    ]
  };

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    requested.push(url);
    if (url === '/strokes/index.json') {
      return new Response(
        JSON.stringify({
          schema: 'shirube.stroke-shards.v2',
          viewBox: 100,
          shards: {
            'kana.json': { count: 1, bytes: 100, sha256: 'a' },
            'strokes-f.json': { count: 1, bytes: 100, sha256: 'b' }
          },
          shardChars: {
            'kana.json': 'か',
            'strokes-f.json': '一'
          }
        }),
        { status: 200 }
      );
    }
    if (url === '/strokes/strokes-f.json') {
      return new Response(JSON.stringify({ 一: fakeGlyph }), { status: 200 });
    }
    if (url === '/strokes/kana.json') {
      return new Response(JSON.stringify({ か: fakeKa }), { status: 200 });
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  const glyph = await loadGlyphStrokes('一');
  assert.ok(glyph);
  assert.equal(getStrokeViewBox(glyph), STROKE_VIEWBOX_V2);
  assert.deepEqual(requested, ['/strokes/index.json', '/strokes/strokes-f.json']);

  const ga = await loadGlyphStrokes('が');
  assert.ok(ga);
  assert.equal(ga.strokes.length, 3);
  assert.equal(ga.viewBox, STROKE_VIEWBOX_V2);
  assert.ok(ga.strokes[1].startX < 85 && ga.strokes[2].startX < 90);

  // Compatibilidad con stroke-matcher en viewBox=100
  const modelPts = glyph.strokes[0].median!.map(([x, y]) => ({ x, y }));
  const okRes = matchStroke(
    [
      { x: 11, y: 52 },
      { x: 50, y: 49 },
      { x: 89, y: 51 }
    ],
    modelPts,
    { pointerType: 'mouse', viewBox: STROKE_VIEWBOX_V2 }
  );
  assert.equal(okRes.matched, true);

  const revRes = matchStroke([...modelPts].reverse(), modelPts, {
    pointerType: 'mouse',
    viewBox: STROKE_VIEWBOX_V2
  });
  assert.equal(revRes.matched, false);
  assert.equal(revRes.rejectionCause, 'wrong_direction');
});

test('loadGlyphStrokes hace fallback limpio a v1 (codePoint % 32, viewBox 109) si index.json falla', async () => {
  const requested: string[] = [];
  const cp = '一'.codePointAt(0)!;
  const expectedShard = `/strokes/kanji-${(cp % 32).toString(16).padStart(2, '0')}.json`;

  globalThis.fetch = (async (input: string | URL | Request) => {
    const url = String(input);
    requested.push(url);
    if (url === '/strokes/index.json') {
      return new Response('missing', { status: 404 });
    }
    if (url === expectedShard) {
      return new Response(
        JSON.stringify({
          一: {
            char: '一',
            codeHex: '04e00',
            strokes: [{ index: 1, d: 'M 10,54 L 99,54', startX: 10, startY: 54 }]
          }
        }),
        { status: 200 }
      );
    }
    return new Response('not found', { status: 404 });
  }) as typeof fetch;

  const glyph = await loadGlyphStrokes('一');
  assert.ok(glyph);
  assert.equal(getStrokeViewBox(glyph), STROKE_VIEWBOX_V1);
  assert.deepEqual(requested, ['/strokes/index.json', expectedShard]);
});
