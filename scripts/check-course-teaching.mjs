import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createTemporarySsrServer } from './lib/teaching-source-server.mjs';

const contentBatchArtifact = JSON.parse(await readFile(new URL('../src/course/content-batches.generated.json', import.meta.url), 'utf8'));
const ssr = await createTemporarySsrServer(process.cwd(), 'check-course-teaching');
const { server } = ssr;
const hasDuplicateSentencePeriod = text => /(?<!\.)\.\.(?!\.)/u.test(text.replace(/https?:\/\/\S+/gu, ''));
try {
  const catalog = await server.ssrLoadModule('/src/course/catalog.ts');
  const teaching = await server.ssrLoadModule('/src/course/teaching.ts');
  const batchTeaching = await server.ssrLoadModule('/src/course/fundamentals-teaching.ts');
  const extensionTeaching = await server.ssrLoadModule('/src/course/kana-extension-teaching.ts');
  const yoonTeaching = await server.ssrLoadModule('/src/course/yoon-teaching.ts');
  const n5Teaching = await server.ssrLoadModule('/src/course/n5-nominal-teaching.ts');
  const f07Teaching = await server.ssrLoadModule('/src/course/f07-teaching.ts');
  const n5CommunicationTeaching = await server.ssrLoadModule('/src/course/n5-communication-teaching.ts');
  const n5VerbTeaching = await server.ssrLoadModule('/src/course/n5-verb-teaching.ts');
  const n5InflectionsRuntime = await server.ssrLoadModule('/src/course/n5-inflections-runtime.ts');
  const payloadContract = await server.ssrLoadModule('/src/course/lesson-payload-contract.ts');
  const verbBridge = await server.ssrLoadModule('/src/course/n5-verb-bridge-batch.json');
  const inflections = await server.ssrLoadModule('/src/course/n5-inflections-batch.json');
  const f12Teaching = await server.ssrLoadModule('/src/course/f12-particles-teaching.ts');
  const n4Teaching = await server.ssrLoadModule('/src/course/n4-short-forms-teaching.ts');
  const batch = await server.ssrLoadModule('/src/course/fundamentals-batch.ts');
  const yoon = await server.ssrLoadModule('/src/course/yoon-batch.ts');
  const kanaExtension = await server.ssrLoadModule('/src/course/kana-extension.ts');
  const n5 = await server.ssrLoadModule('/src/course/n5-nominal-batch.ts');
  const f07 = await server.ssrLoadModule('/src/course/f07-batch.ts');
  const n5Communication = await server.ssrLoadModule('/src/course/n5-communication-batch.ts');
  const n5InflectionsPlans = n5InflectionsRuntime.buildN5Inflections(catalog.items, catalog.objectives).teachingPlans;
  const allPlans = [...teaching.teachingPlans, ...f12Teaching.f12TeachingPlans, ...n5VerbTeaching.n5VerbTeachingPlans, ...n5InflectionsPlans, ...n4Teaching.n4ShortFormsTeachingPlans];
  const teachingParagraphs = plans => plans.flatMap(plan => plan.steps.flatMap(step => step.paragraphs));
  assert.ok(teachingParagraphs(allPlans).every(paragraph => !hasDuplicateSentencePeriod(paragraph)), 'La prosa de enseñanza no debe duplicar el punto de cierre.');
  const punctuationFixture = structuredClone(allPlans);
  punctuationFixture[0].steps[0].paragraphs[0] += ' Fin..';
  assert.ok(teachingParagraphs(punctuationFixture).some(hasDuplicateSentencePeriod), 'El guard detecta puntuación duplicada en el fixture mutado.');
  const report = teaching.validateTeaching(allPlans);
  assert.equal(report.valid, true, JSON.stringify(report.errors));
  assert.deepEqual(teaching.teachingPlans.filter(plan => plan.lessonId.startsWith('demo.')).map(plan => plan.lessonId), ['demo.vowels','demo.vowel-words','demo.k-row','demo.k-words'], 'Conserva los cuatro planes legacy y su orden.');
  assert.deepEqual(teaching.teachingPlans.filter(plan => plan.lessonId.startsWith('batch.')).map(plan => plan.lessonId), [...batchTeaching.batchTeachingPlans, ...extensionTeaching.kanaExtensionTeachingPlans, ...yoonTeaching.yoonTeachingPlans, ...n5Teaching.n5NominalTeachingPlans, ...f07Teaching.f07TeachingPlans, ...n5CommunicationTeaching.n5CommunicationTeachingPlans, ...contentBatchArtifact.teachingPlans].map(plan => plan.lessonId), 'El catálogo eager conserva planes no diferidos en orden curricular.');
  assert.deepEqual(allPlans.filter(plan => plan.lessonId.startsWith('batch.')).map(plan => plan.lessonId), [...batchTeaching.batchTeachingPlans, ...extensionTeaching.kanaExtensionTeachingPlans, ...yoonTeaching.yoonTeachingPlans, ...n5Teaching.n5NominalTeachingPlans, ...f07Teaching.f07TeachingPlans, ...n5CommunicationTeaching.n5CommunicationTeachingPlans, ...contentBatchArtifact.teachingPlans, ...f12Teaching.f12TeachingPlans, ...verbBridge.teachingPlans, ...inflections.teaching].map(plan => plan.lessonId));
  assert.equal(teaching.teachingPlans.length, 77 + contentBatchArtifact.teachingPlans.length);
  const koRecoveryPlan = teaching.teachingForLesson('curriculum.hiragana.ko-recovery');
  assert.deepEqual(koRecoveryPlan.steps.flatMap(step => step.introducedObjectiveIds), ['obj.kana.ko.kana-decoding']);
  const kRecoveryPlan = teaching.teachingForLesson('curriculum.hiragana.k-recovery');
  assert.deepEqual(kRecoveryPlan.steps.flatMap(step => step.introducedObjectiveIds), ['obj.kana.ka.kana-decoding','obj.kana.ki.kana-decoding','obj.kana.ku.kana-decoding','obj.kana.ke.kana-decoding']);
  assert.deepEqual(kRecoveryPlan.steps.flatMap(step => step.itemIds), ['kana.ka','kana.ki','kana.ku','kana.ke'], 'La presentación muestra una vez cada kana de la unidad.');
  assert.deepEqual(kRecoveryPlan.steps.flatMap(step => step.examples ?? []), [], 'No duplica los modelos de kana con paráfrasis de respuesta.');
  assert.deepEqual(f12Teaching.f12TeachingPlans.map(plan => plan.lessonId), ['batch.f12.f12-1','batch.f12.f12-2','batch.f12.f12-3']);
  assert.ok(allPlans.every(plan => plan.review.status === 'draft'));
  assert.ok(catalog.reviewLessonIds.every(id => teaching.teachingForLesson(id) === undefined));
  assert.ok(catalog.reviewLessonIds.every(id => teaching.teachingPublicationIssues(id).length === 0), 'Los repasos no necesitan publicar una explicación nueva.');
  assert.equal(teaching.teachingForLesson('not-a-lesson'), undefined);
  for (const plan of allPlans) {
    const lesson = catalog.lessons.find(entry => entry.id === plan.lessonId);
    const covered = new Set(plan.steps.flatMap(step => step.introducedObjectiveIds));
    assert.ok(lesson.introducedObjectiveIds.every(id => covered.has(id)), `Missing objective coverage in ${plan.lessonId}`);
    assert.ok(plan.steps.every(step => step.itemIds.every(id => lesson.items.some(item => item.id === id))));
    assert.ok(teaching.teachingPublicationIssues(plan.lessonId).some(issue => /borrador|revisión aprobada/u.test(issue)));
  }
  const n5PackageLessons = catalog.lessons.filter(lesson => /^batch\.n5\.(?:verb|inflection)\./u.test(lesson.id));
  assert.equal(n5PackageLessons.length, 9, 'N5.07/.08 se consumen en nueve lecciones.');
  assert.ok(n5PackageLessons.every(lesson => lesson.payloadLoading === 'deferred' && lesson.items.every(item => item.payloadLoading === 'deferred') && lesson.tasks.every(task => task.payloadLoading === 'deferred')));
  const n5Payloads = await Promise.all([...n5PackageLessons.map(lesson => payloadContract.loadLessonPayload(lesson.id)), payloadContract.loadLessonPayload('review.unit.ud.n5.verb-bridge')]);
  assert.ok(n5Payloads.slice(0, -1).every(payload => payload && payload.items.every(item => item.form && item.reading) && payload.tasks.every(task => task.prompt) && payload.teachingPlan?.steps.length), 'Los payloads curriculares recuperan ítems, consignas y enseñanza completos.');
  assert.ok(n5Payloads.at(-1).items.every(item => item.form && item.reading) && n5Payloads.at(-1).tasks.every(task => task.prompt), 'El repaso N5 obtiene su contenido sin modelos de enseñanza.');
  assert.ok(n5PackageLessons.every(lesson => teaching.teachingPublicationIssues(lesson.id).some(issue => /revisión aprobada/u.test(issue))), 'Las nueve lecciones draft siguen bloqueadas para publicación por su revisión pendiente.');
  const deferredF12 = catalog.lessons.filter(lesson => lesson.reference.startsWith('F.12.') && lesson.payloadLoading === 'deferred');
  const deferredLegacyN4 = catalog.lessons.filter(lesson => lesson.id.startsWith('lesson.n4sf.') && lesson.payloadLoading === 'deferred');
  assert.deepEqual(deferredLegacyN4.map(lesson => lesson.id), ['lesson.n4sf.nonpast','lesson.n4sf.past'], 'Se conservan los dos IDs estables del cargador N4 legacy.');
  assert.ok(deferredLegacyN4.every(lesson => teaching.teachingPublicationIssues(lesson.id).some(issue => /revisión aprobada/u.test(issue))), 'El índice ligero conserva el gate draft de las lecciones N4 legacy diferidas.');
  assert.equal(deferredF12.length, 3, 'F12 conserva su cargador diferido independiente.');
  assert.ok(deferredF12.every(lesson => teaching.teachingPublicationIssues(lesson.id).some(issue => /revisión aprobada/u.test(issue))), 'El índice ligero conserva el gate draft de las lecciones F12 diferidas.');
  const f12 = await server.ssrLoadModule('/src/course/f12-particles-batch.ts');
  const n4 = await server.ssrLoadModule('/src/course/n4-short-forms-batch.ts');
  for (const lesson of [...batch.batchLessons, ...kanaExtension.kanaExtensionLessons, ...yoon.yoonEditorialSource.lessons.map(record=>catalog.lessons.find(entry=>entry.id===record.id)), ...n5.n5NominalSource.lessons.map(record=>catalog.lessons.find(entry=>entry.id===record.id)), ...f07.f07EditorialSource.lessons.map(record=>catalog.lessons.find(entry=>entry.id===record.id)), ...n5Communication.n5CommunicationSource.lessons.map(record=>catalog.lessons.find(entry=>entry.id===record.id)), ...f12.f12EditorialSource.lessons.map(record=>catalog.lessons.find(entry=>entry.id===record.id)), ...n4.n4ShortFormsSource.lessons.map(record=>catalog.lessons.find(entry=>entry.id===record.id))]) {
    const plan = lesson.payloadLoading === 'deferred' ? (f12Teaching.f12TeachingPlans.find(value => value.lessonId === lesson.id) ?? n4Teaching.n4ShortFormsTeachingPlans.find(value => value.lessonId === lesson.id)) : teaching.teachingForLesson(lesson.id);
    assert.ok(plan, `Falta enseñanza para ${lesson.id}.`);
    assert.ok(plan.steps.every(step => step.introducedObjectiveIds.every(id => lesson.introducedObjectiveIds.includes(id))), `${lesson.id} no enseña objetivos fuera de su presentación declarada.`);
  }
  const vowelSequence = teaching.teachingForLesson('demo.vowel-words');
  assert.ok(vowelSequence.steps.some(step => step.paragraphs.some(text => /no enseña ni comprueba el conteo/u.test(text))));
  assert.ok(vowelSequence.steps.some(step => step.paragraphs.some(text => /あおい/u.test(text) && /愛/u.test(text))));
  const kPlan = teaching.teachingForLesson('demo.k-row');
  assert.ok(kPlan.steps.some(step => step.paragraphs.some(text => /no incluye さ行/iu.test(text))));
  assert.equal(kPlan.steps.length, 1, 'La fila K presenta sus cinco signos en una sola pantalla de explicación.');
  assert.equal(kPlan.steps[0].itemIds.length, 5, 'La fila K conserva los cinco signos en el mismo modelo.');
  assert.equal(kPlan.steps[0].examples?.length ?? 0, 0, 'La fila K no repite los mismos signos en tarjetas de ejemplo.');

  const lexicalPlan = teaching.teachingForLesson('demo.k-words');
  assert.equal(lexicalPlan.steps.length, 1, 'Las palabras con K presentan forma, lectura y significado juntas.');
  assert.equal(lexicalPlan.steps[0].itemIds.length, 3, 'Las tres palabras con K permanecen en el mismo modelo.');
  assert.equal(lexicalPlan.steps[0].examples?.length ?? 0, 0, 'Las palabras con K no repiten las mismas fichas como ejemplos.');
  for (const item of lexicalPlan.steps[0].itemIds) for (const dimension of ['kana-decoding','written-form-production','lexical-meaning-retrieval']) {
    assert.ok(lexicalPlan.steps[0].introducedObjectiveIds.includes(`obj.${item}.${dimension}`), `${item} conserva el objetivo ${dimension} en la explicación compacta.`);
  }
  const originalReview = lexicalPlan.review;
  lexicalPlan.review = { status: 'approved', reviewer: 'fixture-only', reviewedAt: '2026-10-15T12:00:00.000Z', scope: ['teaching','sources'] };
  assert.deepEqual(teaching.teachingPublicationIssues(lexicalPlan.lessonId), [], 'Una revisión completa permite pasar el gate futuro.');
  lexicalPlan.review = { status: 'approved', reviewer: 'fixture-only', reviewedAt: '2026-10-15T12:00:00.000Z', scope: ['teaching'] };
  assert.ok(teaching.teachingPublicationIssues(lexicalPlan.lessonId).some(issue => /alcances teaching y sources/u.test(issue)), 'La aprobación sin revisar fuentes queda bloqueada.');
  lexicalPlan.review = { ...originalReview };
  const firstStep = lexicalPlan.steps[0];
  const originalObjectives = firstStep.introducedObjectiveIds;
  firstStep.introducedObjectiveIds = ['obj.missing'];
  assert.equal(teaching.validateTeaching().valid, false, 'Se rechazan objetivos sin referencias reales.');
  assert.ok(teaching.teachingPublicationIssues(lexicalPlan.lessonId).length > 0);
  firstStep.introducedObjectiveIds = originalObjectives;

  // Un plan válido no debe quedar bloqueado por errores de un plan distinto.
  // Reemplazamos con fixtures clonados y restauramos las referencias originales.
  const originalVowelsPlan = teaching.teachingForLesson('demo.vowels');
  const originalKWordsPlan = teaching.teachingForLesson('demo.k-words');
  const savedVowelsPlan = structuredClone(originalVowelsPlan);
  const savedKWordsPlan = structuredClone(originalKWordsPlan);
  try {
    originalVowelsPlan.review = { status: 'approved', reviewer: 'fixture-only', reviewedAt: '2026-10-15T12:00:00.000Z', scope: ['teaching','sources'] };
    originalKWordsPlan.steps[0].itemIds = ['item.missing'];
    assert.equal(teaching.validateTeaching().valid, false, 'El validador global debe detectar el segundo plan inválido.');
    assert.deepEqual(teaching.teachingPublicationIssues('demo.vowels'), [], 'Un error en otro plan no bloquea la publicación local válida.');
  } finally {
    Object.assign(originalVowelsPlan, savedVowelsPlan);
    Object.assign(originalKWordsPlan, savedKWordsPlan);
  }

  const malformedPlans = structuredClone(allPlans);
  malformedPlans[0].review = null;
  assert.doesNotThrow(() => teaching.validateTeaching(malformedPlans), 'El validador debe aceptar unknowns malformados sin lanzar excepción.');
  assert.equal(teaching.validateTeaching(malformedPlans).valid, false, 'Una revisión null debe producir un reporte inválido.');

  const contexts = allPlans.flatMap(plan => plan.steps.flatMap(step => step.examples ?? [])).map(entry => entry.context);
  assert.ok(contexts.every(context => !/relaciona .*muestra|consulta .*conversación|localiza .*imagen/iu.test(context)), 'Los ejemplos de texto no deben depender de elementos visuales o conversación inexistentes.');

  const finalReport = teaching.validateTeaching(allPlans);
  assert.equal(finalReport.valid, true, JSON.stringify(finalReport.errors));
  assert.ok(allPlans.every(plan => plan.review.status === 'draft'), 'Las fixtures no deben aprobar los registros reales.');
  process.stdout.write(`${JSON.stringify({ ...finalReport, checks: [...finalReport.checks.map(check => check.id), 'duplicate-period-prose-guard', 'duplicate-period-mutated-fixture-rejected', 'four-legacy-plans-preserved', 'batch-plans-present', 'review-lessons-excluded', 'draft-publication-gate', 'review-scope-gate', 'broken-objective-rejected', 'local-publication-isolation', 'malformed-review-safe', 'self-contained-examples', 'mora-scope-limited'] }, null, 2)}\n`);
} finally {
  await ssr.close();
}
