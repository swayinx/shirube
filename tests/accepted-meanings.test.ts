import { describe, expect, it } from 'vitest';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

interface AcceptedMeaningEntry {
  acceptedMeanings: string[];
  origin: string[];
  reviewStatus: 'revisado-fuente' | 'sin revisar';
}

interface AcceptedMeaningsArtifact {
  schema: string;
  itemCount: number;
  entries: Record<string, AcceptedMeaningEntry>;
}

const ROOT = process.cwd();
const GENERATED_PATH = path.join(ROOT, 'src/content/accepted-meanings.generated.json');
const SCRIPT_PATH = path.join(ROOT, 'scripts/enrich-accepted-meanings.mjs');

function normalizeForSpanishCheck(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[¡!¿?.,;:«»"'()[\]/]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function loadArtifact(): AcceptedMeaningsArtifact {
  const raw = fs.readFileSync(GENERATED_PATH, 'utf8');
  return JSON.parse(raw) as AcceptedMeaningsArtifact;
}

describe('accepted-meanings.generated.json y enrich-accepted-meanings.mjs', () => {
  it('cumple el esquema, no está vacío y mantiene itemCount consistente', () => {
    expect(fs.existsSync(GENERATED_PATH)).toBe(true);
    const data = loadArtifact();

    expect(data.schema).toBe('shirube-accepted-meanings-v1');
    expect(typeof data.itemCount).toBe('number');
    expect(data.itemCount).toBeGreaterThan(0);
    expect(data.entries && typeof data.entries).toBe('object');

    const keys = Object.keys(data.entries);
    expect(keys.length).toBe(data.itemCount);
    // Sin timestamp dinámico que rompa determinismo
    expect('generatedAt' in data).toBe(false);
  });

  it('no contiene cadenas vacías, marcas crudas «» o / ni duplicados normalizados', () => {
    const data = loadArtifact();
    const violations: string[] = [];

    for (const [itemId, entry] of Object.entries(data.entries)) {
      if (!Array.isArray(entry.acceptedMeanings) || entry.acceptedMeanings.length === 0) {
        violations.push(`${itemId}: acceptedMeanings vacío`);
        continue;
      }
      if (!Array.isArray(entry.origin) || entry.origin.length === 0) {
        violations.push(`${itemId}: origin vacío`);
      }
      if (entry.reviewStatus !== 'revisado-fuente' && entry.reviewStatus !== 'sin revisar') {
        violations.push(`${itemId}: reviewStatus inválido (${String(entry.reviewStatus)})`);
      }

      const seenNorm = new Set<string>();
      for (const meaning of entry.acceptedMeanings) {
        if (typeof meaning !== 'string' || meaning.trim().length === 0) {
          violations.push(`${itemId}: significado vacío`);
          continue;
        }
        if (/[«»/]/.test(meaning)) {
          violations.push(`${itemId}: marca cruda detectada en "${meaning}"`);
        }
        const norm = normalizeForSpanishCheck(meaning);
        if (!norm) {
          violations.push(`${itemId}: significado vacío tras normalizar "${meaning}"`);
          continue;
        }
        if (seenNorm.has(norm)) {
          violations.push(`${itemId}: duplicado normalizado "${meaning}" (${norm})`);
        }
        seenNorm.add(norm);
      }
    }

    expect(violations).toEqual([]);
  });

  it('conserva estado honesto: orígenes borrador de lexicon no se marcan revisado-fuente', () => {
    const data = loadArtifact();
    const draftPromoted: string[] = [];

    for (const [itemId, entry] of Object.entries(data.entries)) {
      const onlyLexicon = entry.origin.every((o) => o.startsWith('lexicon:'));
      if (onlyLexicon && entry.reviewStatus === 'revisado-fuente') {
        draftPromoted.push(itemId);
      }
    }

    expect(draftPromoted).toEqual([]);
    // Comprobar además que existe enriquecimiento cruzado real lexicon -> completeness-batches
    const enrichedWords = Object.entries(data.entries).filter(
      ([id, e]) =>
        id.startsWith('word-') &&
        e.origin.some((o) => o.startsWith('completeness-batches:')) &&
        e.origin.some((o) => o.startsWith('lexicon:'))
    );
    expect(enrichedWords.length).toBeGreaterThan(0);
  });

  it('es idempotente y pasa --check sin escribir', () => {
    const stdout = execFileSync(process.execPath, [SCRIPT_PATH, '--check'], {
      cwd: ROOT,
      encoding: 'utf8'
    });
    expect(stdout).toContain('OK --check');
  });

  it('falla de forma explícita si --jmdict apunta a un archivo inexistente', () => {
    expect(() =>
      execFileSync(
        process.execPath,
        [SCRIPT_PATH, '--jmdict', 'archivo-que-no-existe.xml', '--check'],
        { cwd: ROOT, encoding: 'utf8', stdio: 'pipe' }
      )
    ).toThrow();
  });
});
