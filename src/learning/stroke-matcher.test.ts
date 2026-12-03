import assert from 'node:assert/strict';
import test from 'node:test';
import { leniencyForPointer, matchStroke, type StrokePoint } from './stroke-matcher';

const HORIZONTAL: StrokePoint[] = [
  { x: 20, y: 54 },
  { x: 54, y: 54 },
  { x: 88, y: 54 }
];

const VERTICAL: StrokePoint[] = [
  { x: 54, y: 20 },
  { x: 54, y: 54 },
  { x: 54, y: 88 }
];

test('acepta trazo correcto y diferencia leniency por pointerType', () => {
  assert.ok(leniencyForPointer('mouse') > leniencyForPointer('touch'));
  assert.ok(leniencyForPointer('touch') > leniencyForPointer('pen'));

  const res = matchStroke(
    [
      { x: 22, y: 57 },
      { x: 55, y: 52 },
      { x: 85, y: 56 }
    ],
    HORIZONTAL,
    { pointerType: 'mouse' }
  );
  assert.equal(res.matched, true);
  assert.equal(res.reason, 'ok');
});

test('rechaza trazo invertido y no confunde horizontal con vertical pese a Procrustes', () => {
  const reversed = matchStroke([...HORIZONTAL].reverse(), HORIZONTAL, { pointerType: 'mouse' });
  assert.equal(reversed.matched, false);

  const rotated90 = matchStroke(VERTICAL, HORIZONTAL, { pointerType: 'mouse' });
  assert.equal(rotated90.matched, false);
});

test('valida posición relativa inter-trazo (distingue disposición horizontal vs vertical)', () => {
  const prevModel = [[{ x: 24, y: 25 }, { x: 34, y: 32 }]];
  const currModel: StrokePoint[] = [{ x: 20, y: 48 }, { x: 30, y: 55 }]; // debajo (シ)

  // Usuario dibuja el segundo trazo a la derecha en vez de abajo (como ツ)
  const wrongPos = matchStroke(
    [{ x: 55, y: 24 }, { x: 64, y: 31 }],
    currModel,
    {
      pointerType: 'mouse',
      previousModelStrokes: prevModel,
      previousUserStrokes: prevModel
    }
  );
  assert.equal(wrongPos.matched, false);
});
