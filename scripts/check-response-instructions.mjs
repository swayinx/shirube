import assert from 'node:assert/strict';
import { createServer } from './lib/check-server.mjs';
const server = await createServer({ configFile: false, logLevel: 'silent', appType: 'custom', server: { middlewareMode: true } });
try {
  const { responseInstruction } = await server.ssrLoadModule('/src/course/response-contract.ts');
  const { lessons } = await server.ssrLoadModule('/src/course/catalog-runtime.ts');
  const recovery = lessons.flatMap(lesson => lesson.tasks).filter(task => task.kind === 'reading' && !task.prompt);
  assert(recovery.length > 0);
  for (const task of recovery) {
    const instruction = responseInstruction(task);
    assert.equal(instruction, 'Escribe la lectura con letras latinas.');
    assert(!/[\p{Script=Hiragana}\p{Script=Katakana}→]/u.test(instruction));
  }
  const task = recovery[0];
  assert.equal(responseInstruction({ ...task, prompt: 'Consigna editorial explícita.' }), 'Consigna editorial explícita.');
  assert.throws(() => responseInstruction({ ...task, kind: 'open-response' }), /consigna editorial/);
  console.log(`OK: ${recovery.length} consignas de lectura sin modelo resuelto; prioridad editorial y tareas abiertas explícitas.`);
} finally { await server.close(); }
