import assert from 'node:assert/strict';
import test from 'node:test';
import {
  deriveInitialWritingPhase,
  isIndependentWritingPhase,
  leniencyForPointer,
  matchStroke,
  resolveNextCharProgress,
  type StrokePoint
} from './stroke-matcher';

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

test('deriveInitialWritingPhase progresa de demo a ghost a free según aciertos limpios HW', () => {
  assert.equal(deriveInitialWritingPhase(0), 'demo');
  assert.equal(deriveInitialWritingPhase(-1), 'demo');
  assert.equal(deriveInitialWritingPhase(1), 'ghost');
  assert.equal(deriveInitialWritingPhase(2), 'free');
  assert.equal(deriveInitialWritingPhase(5), 'free');
});

test('isIndependentWritingPhase excluye demo y guided y acepta ghost y free', () => {
  assert.equal(isIndependentWritingPhase('demo'), false);
  assert.equal(isIndependentWritingPhase('guided'), false);
  assert.equal(isIndependentWritingPhase('ghost'), true);
  assert.equal(isIndependentWritingPhase('free'), true);
});

test('resolveNextCharProgress avanza correctamente en dígrafos multi-carácter', () => {
  assert.deepEqual(resolveNextCharProgress(['き', 'ゃ'], 0), {
    nextIndex: 1,
    completedSequence: false
  });
  assert.deepEqual(resolveNextCharProgress(['き', 'ゃ'], 1), {
    nextIndex: 1,
    completedSequence: true
  });
  assert.deepEqual(resolveNextCharProgress(['あ'], 0), {
    nextIndex: 0,
    completedSequence: true
  });
});
