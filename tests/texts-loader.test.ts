import { beforeEach, describe, expect, it } from 'vitest';
import {
  clearTextLoaderCache,
  computeLexicalCoverage,
  createClosedTextAttemptInput,
  createOpenResponseTextAttemptInput,
  evaluateClosedTextTask,
  getTextBandSummaries,
  isClosedTextTask,
  isOpenResponseTextTask,
  listTextDomains,
  loadTextPassageById,
  loadTextPassages,
  type ClosedTextTask,
  type CoverageCatalogItem,
  type OpenResponseTextTask,
  type TextPracticeAttemptInput
} from '../src/course/texts-loader';

describe('texts-loader', () => {
  beforeEach(() => {
    clearTextLoaderCache();
  });

  it('reports real passage counts per JLPT band including initial N2 and N1 reading corpora', () => {
    const summaries = getTextBandSummaries();
    const byLevel = new Map(summaries.map((s) => [s.level, s]));

    expect(byLevel.get('N5')).toMatchObject({ readingCount: 24, listeningCount: 1, passageCount: 25 });
    expect(byLevel.get('N4')).toMatchObject({ readingCount: 24, listeningCount: 9, passageCount: 33 });
    expect(byLevel.get('N3')).toMatchObject({ readingCount: 12, listeningCount: 4, passageCount: 16 });
    expect(byLevel.get('N2')).toMatchObject({ readingCount: 4, listeningCount: 0, passageCount: 4, domainCount: 1 });
    expect(byLevel.get('N1')).toMatchObject({ readingCount: 4, listeningCount: 0, passageCount: 4, domainCount: 1 });

    const totalReading = summaries.reduce((acc, s) => acc + s.readingCount, 0);
    const totalListening = summaries.reduce((acc, s) => acc + s.listeningCount, 0);
    expect(totalReading).toBe(68);
    expect(totalListening).toBe(14);
  });

  it('loads real N5, N4, N3, N2 and N1 passages lazily', async () => {
    const n5 = await loadTextPassages({ level: 'N5' });
    const n4 = await loadTextPassages({ level: 'N4' });
    const n3 = await loadTextPassages({ level: 'N3' });
    const n2 = await loadTextPassages({ level: 'N2' });
    const n1 = await loadTextPassages({ level: 'N1' });

    expect(n5).toHaveLength(25);
    expect(n4).toHaveLength(33);
    expect(n3).toHaveLength(16);
    expect(n2).toHaveLength(4);
    expect(n1).toHaveLength(4);

    expect(n5.every((p) => p.level === 'N5')).toBe(true);
    expect(n4.every((p) => p.level === 'N4')).toBe(true);
    expect(n3.every((p) => p.level === 'N3')).toBe(true);
    expect(n2.every((p) => p.level === 'N2')).toBe(true);
    expect(n1.every((p) => p.level === 'N1')).toBe(true);
  });

  it('filters by domainId and kind accurately and loads a single passage by id', async () => {
    const n5Domains = listTextDomains('N5');
    expect(n5Domains.length).toBe(12);

    const domainPassages = await loadTextPassages({ domainId: 'd01-katakana-usos' });
    expect(domainPassages.length).toBe(2);
    expect(domainPassages.every((p) => p.domainId === 'd01-katakana-usos')).toBe(true);

    const n3Listening = await loadTextPassages({ level: 'N3', kind: 'listening' });
    expect(n3Listening).toHaveLength(4);
    expect(n3Listening.every((p) => p.kind === 'listening' && Array.isArray(p.turns))).toBe(true);

    const single = await loadTextPassageById('text.n3.d01.invitation-dialogue');
    expect(single?.id).toBe('text.n3.d01.invitation-dialogue');
    expect(single?.turns).toHaveLength(4);
    // Real multivoice audio synthesized by Frente A (all 4 turns present in src/audio/manifest.json)
    expect(single?.hasAudio).toBe(true);
    expect(single?.availableAudioRefs).toHaveLength(4);
    expect(single?.missingAudioRefs).toHaveLength(0);

    const nonexistent = await loadTextPassages({ domainId: 'domain-does-not-exist' });
    expect(nonexistent).toEqual([]);
  });

  it('computes honest lexical coverage without inventing floors', async () => {
    const passage = await loadTextPassageById('text.n5.d01.reading.01');
    expect(passage).toBeDefined();

    // No exposed items -> strictly 0%
    const emptyCoverage = computeLexicalCoverage(passage!, {});
    expect(emptyCoverage.coveragePercent).toBe(0);
    expect(emptyCoverage.coveredChars).toBe(0);
    expect(emptyCoverage.hasAnalyzableText).toBe(true);
    expect(emptyCoverage.readiness).toBe('unexposed');
    expect(emptyCoverage.targetItemExposed).toBe(false);

    // Controlled catalog coverage test
    const syntheticCatalog: CoverageCatalogItem[] = [
      { id: 'word.milk', jp: 'ミルク', form: 'ミルク', reading: 'ミルク' },
      { id: 'word.ice', jp: 'アイス', form: 'アイス', reading: 'アイス' },
      { id: 'word.tree', jp: '木', form: '木', reading: 'き' }
    ];
    const syntheticPassage = {
      kind: 'reading' as const,
      itemId: 'word.milk',
      body: 'これはミルクです。きます。'
    };

    // Single-char kanji reading 'き' must NOT inflate coverage of 'きます'
    const partial = computeLexicalCoverage(
      syntheticPassage,
      { 'word.milk': true, 'word.tree': true, 'word.ice': false },
      syntheticCatalog
    );
    expect(partial.matchedSurfaces).toEqual(['ミルク']);
    expect(partial.matchedItemIds).toEqual(['word.milk']);
    expect(partial.targetItemExposed).toBe(true);
    expect(partial.coveredChars).toBe(3);
    expect(partial.totalContentChars).toBe(11);
    expect(partial.coveragePercent).toBe(Math.round((3 / 11) * 100));
    expect(partial.readiness).toBe('stretch');

    // Set input works identically
    const fromSet = computeLexicalCoverage(
      syntheticPassage,
      new Set(['word.milk']),
      syntheticCatalog
    );
    expect(fromSet.coveragePercent).toBe(partial.coveragePercent);

    // Empty text returns 0 and readiness 'empty'
    const blank = computeLexicalCoverage(
      { kind: 'reading', itemId: 'word.milk', body: '   。！？  ' },
      { 'word.milk': true },
      syntheticCatalog
    );
    expect(blank.hasAnalyzableText).toBe(false);
    expect(blank.coveragePercent).toBe(0);
    expect(blank.readiness).toBe('empty');
  });

  it('strictly separates closed short-answer attempts from open-response self-assessment attempts', async () => {
    const all = await loadTextPassages();
    expect(all).toHaveLength(82);

    let closedCount = 0;
    let openCount = 0;
    let sampleClosedPassage = all[0]!;
    let sampleClosedTask: ClosedTextTask | undefined;
    let sampleOpenPassage = all[0]!;
    let sampleOpenTask: OpenResponseTextTask | undefined;

    for (const passage of all) {
      for (const task of passage.tasks) {
        if (isClosedTextTask(task)) {
          closedCount += 1;
          if (!sampleClosedTask) {
            sampleClosedPassage = passage;
            sampleClosedTask = task;
          }
        } else if (isOpenResponseTextTask(task)) {
          openCount += 1;
          if (!sampleOpenTask) {
            sampleOpenPassage = passage;
            sampleOpenTask = task;
          }
        } else {
          throw new Error(`Unexpected task kind in ${passage.id}`);
        }
      }
    }

    expect(closedCount).toBe(60);
    expect(openCount).toBe(124);
    expect(sampleClosedTask).toBeDefined();
    expect(sampleOpenTask).toBeDefined();

    // Closed task evaluation normalizes Spanish diacritics and punctuation
    const rightAnswer = sampleClosedTask!.acceptedAnswers[0]!;
    const evalOk = evaluateClosedTextTask(sampleClosedTask!, `  ${rightAnswer.toUpperCase()}!  `);
    expect(evalOk.correct).toBe(true);
    expect(evalOk.matchedAnswer).toBe(rightAnswer);

    const evalWrong = evaluateClosedTextTask(sampleClosedTask!, 'respuesta totalmente incorrecta');
    expect(evalWrong.correct).toBe(false);

    const closedAttempt: TextPracticeAttemptInput = createClosedTextAttemptInput({
      passage: sampleClosedPassage,
      task: sampleClosedTask!,
      userAnswer: rightAnswer,
      submittedAt: '2026-12-18T00:00:00.000Z'
    });
    expect(closedAttempt.responseType).toBe('closed');
    if (closedAttempt.responseType === 'closed') {
      expect(closedAttempt.correct).toBe(true);
    }

    // Open-response task NEVER produces auto-scoring or boolean correct
    const openAttempt: TextPracticeAttemptInput = createOpenResponseTextAttemptInput({
      passage: sampleOpenPassage,
      task: sampleOpenTask!,
      userAnswer: sampleOpenTask!.modelAnswer,
      selfCheckCheckedCount: 99,
      selfAssessment: 'achieved',
      submittedAt: '2026-12-18T00:00:00.000Z'
    });
    expect(openAttempt.responseType).toBe('open-response');
    if (openAttempt.responseType === 'open-response') {
      expect(openAttempt.autoScored).toBe(false);
      expect('correct' in openAttempt).toBe(false);
      expect('score' in openAttempt).toBe(false);
      expect(openAttempt.selfCheckCheckedCount).toBe(sampleOpenTask!.selfCheckCriteria.length);
      expect(openAttempt.selfCheckTotalCount).toBe(sampleOpenTask!.selfCheckCriteria.length);
      expect(openAttempt.selfAssessment).toBe('achieved');
    }
  });
});
