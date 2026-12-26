#!/usr/bin/env node
/**
 * scripts/check-content.ts
 *
 * Puerta de publicación del contenido de Shirube (Parte 2: 2.1, 2.2 y 2.3).
 * Falla con código != 0 si alguna lección marcada `ready` incumple:
 * - Cada ítem debe tener lectura en kana, significado en español, respuestas aceptadas,
 *   procedencia registrada (glossOrigin, sentenceOrigin, audioOrigin) y al menos un ejercicio
 *   de recuperación viable (P1 solo basta únicamente para kana y partículas).
 * - Cero IDs duplicados, cero pistas ambiguas con respuestas incompatibles, cero violaciones
 *   anticopia, prerrequisitos alcanzables sin ciclos y tamaño de lección entre 4 y 8 ítems.
 */

import {
  allCatalogLessons,
  ensureAllCatalogStagesLoaded,
  itemFor,
  items,
  lessonFor,
  lessons
} from '../src/course/catalog.ts';
import { validatePrerequisiteDag } from '../src/course/prerequisite-graph.ts';
import {
  buildAcceptedAnswers,
  buildExerciseForItem,
  buildSpanishMeaningCue,
  classifyPieceType,
  doesCueContainAnswer,
  ensureAllAcceptedMeaningsLoaded,
  isAudioAvailableForItem,
  normalizeForCopyCheck,
  type ExerciseType
} from '../src/learning/exercise-engine.ts';

await Promise.all([ensureAllCatalogStagesLoaded(), ensureAllAcceptedMeaningsLoaded()]);

function isParticleOrKana(item) {
  const pieceType = classifyPieceType(item);
  if (pieceType === 'kana') return true;
  if (
    item.id.endsWith('-particle') ||
    item.id === 'desu-copula' ||
    ['node', 'tekara', 'okagede', 'nikanshite', 'nichigainai', 'zaruwoenai'].includes(
      item.id
    )
  ) {
    return true;
  }
  return false;
}

function getViableExercisesForCheck(item): ExerciseType[] {
  const pieceType = classifyPieceType(item);
  const audioOk = isAudioAvailableForItem(item);
  const hasKanji = Boolean(
    item.kind === 'kanji' ||
      item.kanjiExposure?.char ||
      /[\u4e00-\u9faf\u3400-\u4dbf]/.test(item.jp)
  );
  const hasSentence = Boolean(
    item.contextSentence &&
      item.contextSentence.trim().length > 0 &&
      item.sentenceOrigin !== 'ninguna'
  );

  if (pieceType === 'kana') {
    return audioOk ? ['P4', 'P2', 'P1'] : ['P4', 'P1'];
  }
  if (pieceType === 'kanji' && item.kind === 'kanji') {
    return ['P3', 'P6', 'P1'];
  }
  const list: ExerciseType[] = ['P6', 'P1'];
  if (audioOk) list.push('P2');
  if (hasKanji) list.push('P3');
  if (hasSentence) list.push('P5');
  return list;
}

function main() {
  const errors: string[] = [];

  const nonReadyScheduled = lessons.filter((l) => l.ready === false);
  if (nonReadyScheduled.length > 0) {
    errors.push(
      `Se programaron ${nonReadyScheduled.length} lecciones con ready=false: ${nonReadyScheduled.map((l) => l.id).join(', ')}`
    );
  }

  const seenItems = new Set();
  for (const item of items) {
    if (seenItems.has(item.id)) {
      errors.push(`ID de ítem duplicado: ${item.id}`);
    }
    seenItems.add(item.id);
  }

  const seenLessons = new Set();
  for (const lesson of allCatalogLessons) {
    if (seenLessons.has(lesson.id)) {
      errors.push(`ID de lección duplicado: ${lesson.id}`);
    }
    seenLessons.add(lesson.id);
  }

  for (const lesson of lessons) {
    if (lesson.itemIds.length < 4 || lesson.itemIds.length > 8) {
      errors.push(
        `Lección ready ${lesson.id} tiene ${lesson.itemIds.length} ítems (debe tener entre 4 y 8).`
      );
    }

    for (const prereqId of lesson.prerequisiteLessonIds) {
      const prereq = lessonFor(prereqId);
      if (!prereq) {
        errors.push(
          `Lección ready ${lesson.id} referencia prerrequisito inexistente: ${prereqId}`
        );
      } else if (prereq.ready === false) {
        errors.push(
          `Lección ready ${lesson.id} depende de una lección no ready: ${prereqId}`
        );
      }
    }

    for (const itemId of lesson.itemIds) {
      const item = itemFor(itemId);
      if (!item) {
        errors.push(
          `Lección ready ${lesson.id} referencia ítem inexistente: ${itemId}`
        );
        continue;
      }

      if (!item.reading || !item.reading.trim()) {
        errors.push(`Ítem ${item.id} (${lesson.id}) carece de lectura en kana.`);
      }

      const cueEs = buildSpanishMeaningCue(item);
      if (!cueEs || !cueEs.trim()) {
        errors.push(
          `Ítem ${item.id} (${lesson.id}) carece de significado en español.`
        );
      }

      if (!item.glossOrigin || !item.sentenceOrigin || !item.audioOrigin) {
        errors.push(
          `Ítem ${item.id} (${lesson.id}) carece de campos de procedencia (glossOrigin/sentenceOrigin/audioOrigin).`
        );
      }

      const viable = getViableExercisesForCheck(item);
      if (viable.length === 0) {
        errors.push(
          `Ítem ${item.id} (${lesson.id}) no tiene ningún ejercicio de recuperación viable.`
        );
      } else if (
        viable.length === 1 &&
        viable[0] === 'P1' &&
        !isParticleOrKana(item)
      ) {
        errors.push(
          `Ítem ${item.id} (${lesson.id}) solo dispone de P1 pero no es ni kana ni partícula (Parte 2.1).`
        );
      }

      for (const exType of viable) {
        const ex = buildExerciseForItem(item, 1, { forceExerciseType: exType });
        if (ex.acceptedAnswers.length === 0) {
          errors.push(
            `Ítem ${item.id} (${exType}) no tiene respuestas aceptadas.`
          );
        }
        const copyViolation = doesCueContainAnswer(
          [ex.cuePrimaryText, ex.cueSecondaryText],
          ex.acceptedAnswers
        );
        if (copyViolation.violates) {
          errors.push(
            `Violación anticopia en ${item.id} (${exType}): la pista "${copyViolation.offendingCue}" contiene "${copyViolation.offendingAnswer}".`
          );
        }
      }
    }
  }

  const cueMap = new Map();
  for (const lesson of lessons) {
    for (const itemId of lesson.itemIds) {
      const item = itemFor(itemId);
      if (!item) continue;
      const cue = normalizeForCopyCheck(buildSpanishMeaningCue(item));
      const { acceptedAnswers } = buildAcceptedAnswers(item, 'P1', 'kana');
      const set = new Set(acceptedAnswers.map((a) => normalizeForCopyCheck(a)));
      if (!cueMap.has(cue)) cueMap.set(cue, []);
      cueMap.get(cue).push({ id: item.id, accepted: set });
    }
  }

  for (const [cue, list] of cueMap.entries()) {
    if (list.length <= 1) continue;
    const first = list[0];
    const incompatible = list.some((other) => {
      for (const ans of other.accepted) {
        if (first.accepted.has(ans)) return false;
      }
      return true;
    });
    if (incompatible) {
      errors.push(
        `Pista ambigua "${cue}" con respuestas incompatibles entre: ${list.map((x) => x.id).join(', ')}`
      );
    }
  }

  const dagReport = validatePrerequisiteDag();
  for (const miss of dagReport.missingPrerequisites) {
    errors.push(
      `[DAG] Prerrequisito inexistente en ${miss.lessonId}: ${miss.missingPrerequisiteId}`
    );
  }
  for (const cycle of dagReport.cycles) {
    errors.push(`[DAG] Ciclo detectado: ${cycle.join(' -> ')}`);
  }
  for (const edge of dagReport.forwardEdges) {
    errors.push(
      `[DAG] Arista hacia adelante: ${edge.lessonId} (idx ${edge.lessonIndex}) -> ${edge.prerequisiteId} (idx ${edge.prerequisiteIndex})`
    );
  }

  if (errors.length > 0) {
    console.error(`[check:content] FALLÓ con ${errors.length} errores:`);
    for (const err of errors.slice(0, 25)) {
      console.error(`  - ${err}`);
    }
    process.exit(1);
  }

  console.log(
    `[check:content] OK — ${lessons.length} lecciones ready (${items.length} ítems) verificadas sin errores (Parte 2.1–2.3).`
  );
}

main();
