import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const files = [
  'd09-forma-te.json',
  'd10-gustos-habilidades.json',
  'd11-invitaciones-planes-motivos.json',
  'd12-comparacion-lectura-integrada.json',
].map((name) => resolve(root, 'src/content/grammar', name));

const changedRevisions = new Map([
  ['drill.pat.n5.d12.yori.independent.1', 2],
  ['drill.pat.n5.d12.yori.independent.2', 2],
  ['drill.pat.n5.d12.hou-ga.independent.1', 2],
  ['drill.pat.n5.d12.hou-ga.independent.2', 2],
  ['drill.pat.n5.d12.dochira.independent.1', 3],
  ['drill.pat.n5.d12.dochira.independent.2', 2],
  ['drill.pat.n5.d12.ichiban.independent.1', 2],
  ['drill.pat.n5.d12.ichiban.independent.2', 2],
  ['drill.pat.n5.d12.same-different.independent.1', 2],
  ['drill.pat.n5.d12.same-different.independent.2', 2],
  ['drill.pat.n5.d12.integrated-reading-listening.independent.1', 2],
  ['drill.pat.n5.d12.integrated-reading-listening.independent.2', 2],
]);
const expectedCounts = new Map([
  ['d09-forma-te.json', { independent: 22, guided: 11 }],
  ['d10-gustos-habilidades.json', { independent: 12, guided: 6 }],
  ['d11-invitaciones-planes-motivos.json', { independent: 12, guided: 6 }],
  ['d12-comparacion-lectura-integrada.json', { independent: 12, guided: 6 }],
]);

function normalize(value) {
  return Array.from(value.normalize('NFKC').toLowerCase(), (char: string) => {
    const code = char.codePointAt(0) ?? 0;
    return code >= 0x30a1 && code <= 0x30f6 ? String.fromCodePoint(code - 0x60) : char;
  }).join('').replace(/[\p{P}\p{S}\s]/gu, '');
}

let independentCount = 0;
let guidedCount = 0;
for (const file of files) {
  const source = JSON.parse(readFileSync(file, 'utf8'));
  const found = new Set();
  let independentInFile = 0;
  let guidedInFile = 0;

  for (const pattern of source.patterns) {
    const guided = (pattern.drills ?? []).filter((drill) => drill.mode === 'guided');
    assert(guided.length > 0, `${pattern.id}: falta modelo guided`);
    for (const drill of guided) {
      assert(drill.stimulus?.trim(), `${drill.id}: guided sin estímulo`);
      assert(drill.acceptedAnswers?.length, `${drill.id}: guided sin modelo/respuesta`);
      guidedCount++;
      guidedInFile++;
    }

    for (const drill of pattern.drills ?? []) {
      if (drill.mode !== 'independent') continue;
      independentCount++;
      independentInFile++;
      const stimulus = normalize(drill.stimulus);
      const references = [
        ...(drill.acceptedAnswers ?? []),
        ...(pattern.examples ?? []).flatMap((example) => [example.ja, example.reading]),
      ];
      for (const reference of references) {
        const needle = normalize(reference);
        if (needle.length >= 4) {
          assert(!stimulus.includes(needle), `${drill.id}: estímulo contiene respuesta/ejemplo completo ${reference}`);
        }
      }

      if (changedRevisions.has(drill.id)) {
        found.add(drill.id);
        assert.equal(drill.evidenceRevision, changedRevisions.get(drill.id), `${drill.id}: evidenceRevision inesperada`);
      }
    }
  }
  const counts = expectedCounts.get(file.split('/').at(-1) ?? '');
  assert.deepEqual({ independent: independentInFile, guided: guidedInFile }, counts, `${file}: cambió el conteo de tareas`);
  console.log(`${file.split('/').at(-1)}: ${independentInFile} independientes, ${guidedInFile} modelos guided presentes`);
  for (const id of found as Set<string>) assert(changedRevisions.has(id), `${id}: cambio no inventariado`);
  for (const id of changedRevisions.keys()) {
    if (source.domainId === 'd12-comparacion-lectura-integrada') assert(found.has(id), `${id}: tarea cambiada no encontrada`);
  }
}

assert.equal(independentCount, 58);
assert.equal(guidedCount, 29);
console.log(`OK: ${independentCount} tareas independientes revisadas; ${guidedCount} modelos guided conservados.`);
console.log(`IDs cambiados (${changedRevisions.size}): ${[...changedRevisions.keys()].join(', ')}`);
