import { describe, expect, it } from 'vitest';
import { execFileSync, spawnSync } from 'node:child_process';
import path from 'node:path';
import {
  GRAMMAR_TARGETS_BY_BAND,
  loadGrammarSchemasByBand,
  type GrammarBand,
  type GrammarSchema
} from '../src/content/grammar-schemas';

const ROOT = process.cwd();
const SCRIPT_PATH = path.join(ROOT, 'scripts/check-n3-n1-readiness.mjs');

interface ReadinessReport {
  schema: string;
  overallStatus: 'planned' | 'ready';
  overallReady: boolean;
  targets: Record<
    'N3' | 'N2' | 'N1',
    { grammarPatterns: number; readingPassages: number; listeningPassages: number }
  >;
  totals: {
    kanjiTotal: number;
    kanjiAnchoredGe2: number;
    wordsTotal: number;
    wordsComplete: number;
    grammarActual: number;
    grammarTarget: number;
    readingActual: number;
    readingTarget: number;
    listeningActual: number;
    listeningTarget: number;
  };
  levels: Record<
    'N3' | 'N2' | 'N1',
    {
      level: 'N3' | 'N2' | 'N1';
      status: 'planned' | 'ready';
      ready: boolean;
      gates: {
        kanjiAnchors: {
          passed: boolean;
          totalKanji: number;
          anchoredGe2: number;
          anchoredEq1: number;
          anchoredEq0: number;
        };
        wordContextAndMeanings: {
          passed: boolean;
          totalWords: number;
          completeWords: number;
          withContextSentence: number;
          withContextTranslation: number;
          withAcceptedMeanings: number;
        };
        grammarAndPassages: {
          passed: boolean;
          grammar: { actual: number; target: number; gap: number; passed: boolean };
          readingPassages: { actual: number; target: number; gap: number; passed: boolean };
          listeningPassages: { actual: number; target: number; gap: number; passed: boolean };
        };
      };
    }
  >;
}

describe('check-n3-n1-readiness.mjs', () => {
  it('ejecuta en modo --json saliendo con 0 y devuelve métricas honestas para N3, N2 y N1', () => {
    const raw = execFileSync(process.execPath, [SCRIPT_PATH, '--json'], {
      cwd: ROOT,
      encoding: 'utf8'
    });
    const report = JSON.parse(raw) as ReadinessReport;

    expect(report.schema).toBe('shirube-n3-n1-readiness-v1');
    expect(report.overallReady).toBe(false);
    expect(report.overallStatus).toBe('planned');

    expect(report.targets).toEqual({
      N3: { grammarPatterns: 130, readingPassages: 45, listeningPassages: 90 },
      N2: { grammarPatterns: 140, readingPassages: 54, listeningPassages: 108 },
      N1: { grammarPatterns: 140, readingPassages: 75, listeningPassages: 150 }
    });

    for (const lv of ['N3', 'N2', 'N1'] as const) {
      const entry = report.levels[lv];
      expect(entry.level).toBe(lv);
      expect(entry.status).toBe('planned');
      expect(entry.ready).toBe(false);

      const gA = entry.gates.kanjiAnchors;
      expect(gA.totalKanji).toBeGreaterThan(0);
      expect(gA.anchoredGe2 + gA.anchoredEq1 + gA.anchoredEq0).toBe(gA.totalKanji);

      const gB = entry.gates.wordContextAndMeanings;
      expect(gB.totalWords).toBeGreaterThan(0);
      expect(gB.completeWords).toBeLessThanOrEqual(gB.totalWords);

      const gC = entry.gates.grammarAndPassages;
      expect(gC.grammar.actual).toBeGreaterThan(0);
      expect(gC.grammar.actual).toBeLessThan(gC.grammar.target);
      expect(gC.grammar.gap).toBe(gC.grammar.target - gC.grammar.actual);
      expect(gC.readingPassages.gap).toBeGreaterThan(0);
      expect(gC.listeningPassages.gap).toBeGreaterThan(0);
    }

    expect(report.totals.grammarTarget).toBe(410);
    expect(report.totals.readingTarget).toBe(174);
    expect(report.totals.listeningTarget).toBe(348);
  });

  it('en modo --strict sale con exit 1 cuando hay brechas reales', () => {
    const result = spawnSync(process.execPath, [SCRIPT_PATH, '--strict', '--json'], {
      cwd: ROOT,
      encoding: 'utf8'
    });
    expect(result.status).toBe(1);
    const report = JSON.parse(result.stdout) as ReadinessReport;
    expect(report.overallReady).toBe(false);
  });
});

describe('src/content/grammar-schemas modularización', () => {
  it('expone objetivos exactos por banda', () => {
    expect(GRAMMAR_TARGETS_BY_BAND).toEqual({
      N4: 110,
      N3: 130,
      N2: 140,
      N1: 140
    });
  });

  it('carga de forma perezosa todas las bandas sin IDs duplicados ni entradas vacías', async () => {
    const bands: GrammarBand[] = ['F-N5', 'N4', 'N3', 'N2', 'N1'];
    const seenIds = new Set<string>();
    const counts: Record<GrammarBand, number> = {
      'F-N5': 0,
      N4: 0,
      N3: 0,
      N2: 0,
      N1: 0
    };

    for (const band of bands) {
      const schemas: Readonly<Record<string, GrammarSchema>> =
        await loadGrammarSchemasByBand(band);
      const entries = Object.entries(schemas);
      expect(entries.length).toBeGreaterThan(0);
      counts[band] = entries.length;

      for (const [key, schema] of entries) {
        expect(schema.itemId).toBe(key);
        expect(seenIds.has(key)).toBe(false);
        seenIds.add(key);
        expect(schema.oneLineCoreEs.trim().length).toBeGreaterThan(0);
        expect(schema.formulaSegments.length).toBeGreaterThan(0);
        expect(schema.examples.length).toBeGreaterThan(0);
      }
    }

    // 15 entradas base de src/course/grammar-schemas.ts + 40 entradas de n2-n1-grammar.json
    expect(counts['F-N5']).toBe(5);
    expect(counts.N4).toBe(4);
    expect(counts.N3).toBe(2);
    expect(counts.N2).toBe(22);
    expect(counts.N1).toBe(22);
    expect(seenIds.size).toBe(55);
  });
});
