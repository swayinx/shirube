import { afterEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import rawContrastsCatalog from '../src/content/grammar-contrasts.json';
import f12ParticlesBatch from '../src/course/f12-particles-batch.json';
import { extractStrokeChars } from '../src/learning/kanjivg-strokes';
import {
  deriveInitialWritingPhase,
  isIndependentWritingPhase,
  resolveNextCharProgress
} from '../src/learning/stroke-matcher';
import {
  clearAllStudyEvents,
  loadAllStudyEvents,
  STUDY_LOG_SCHEMA_VERSION
} from '../src/learning/study-event-log';
import { resolveTheme, themes } from '../src/theme';
import themeContract from '../src/theme-contract.json';
import sumiOscuro from '../src/themes/sumi-oscuro.json';
import washiClaro from '../src/themes/washi-claro.json';
import {
  findGuidedContrastForGrammarItem,
  type GrammarContrastCatalog
} from '../src/ui/GrammarContrastCard';
import {
  deriveInitialWritingPhase as canvasDeriveInitialWritingPhase,
  isIndependentWritingPhase as canvasIsIndependentWritingPhase,
  resolveNextCharProgress as canvasResolveNextCharProgress
} from '../src/ui/ManualWritingCanvas';

const IDB_NAME = 'shirube_event_log_db_v1';
const IDB_STORE = 'events';
const contrastsCatalog = rawContrastsCatalog as GrammarContrastCatalog;

function seedLegacyDbV2(factory: IDBFactory): Promise<void> {
  return new Promise((resolve, reject) => {
    const req = factory.open(IDB_NAME, 2);
    req.onupgradeneeded = () => {
      const db = req.result;
      const store = db.objectStoreNames.contains(IDB_STORE)
        ? req.transaction!.objectStore(IDB_STORE)
        : db.createObjectStore(IDB_STORE, { keyPath: 'id' });
      if (!store.indexNames.contains('by_at')) {
        store.createIndex('by_at', 'at', { unique: false });
      }
      // Esquema legacy v2: sin índice by_profileId
    };
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);

      store.put({
        id: 'legacy-no-profile',
        kind: 'exposure',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        itemId: 'a',
        pieceType: 'kana',
        lessonId: 'lesson-f01-vocales',
        phase: 'teaching',
        at: '2026-10-01T09:00:00.000Z'
      });
      store.put({
        id: 'legacy-empty-profile',
        kind: 'exposure',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: '',
        itemId: 'i',
        pieceType: 'kana',
        lessonId: 'lesson-f01-vocales',
        phase: 'teaching',
        at: '2026-10-01T09:01:00.000Z'
      });
      store.put({
        id: 'legacy-whitespace-profile',
        kind: 'exposure',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: '   ',
        itemId: 'u',
        pieceType: 'kana',
        lessonId: 'lesson-f01-vocales',
        phase: 'teaching',
        at: '2026-10-01T09:02:00.000Z'
      });
      store.put({
        id: 'other-profile-event',
        kind: 'exposure',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: 'perfil-otro',
        itemId: 'e',
        pieceType: 'kana',
        lessonId: 'lesson-f01-vocales',
        phase: 'teaching',
        at: '2026-10-01T09:03:00.000Z'
      });

      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error ?? new Error('No se pudo sembrar la base v2'));
      };
    };
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir la base v2'));
  });
}

function readRawByProfileIndex(
  factory: IDBFactory,
  profileKey: string
): Promise<Array<{ id: string; profileId?: string }>> {
  return new Promise((resolve, reject) => {
    const req = factory.open(IDB_NAME, 3);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const index = store.index('by_profileId');
      const getReq = index.getAll(IDBKeyRange.only(profileKey));
      getReq.onsuccess = () => {
        const rows = (getReq.result as Array<{ id: string; profileId?: string }>) ?? [];
        db.close();
        resolve(rows);
      };
      getReq.onerror = () => {
        db.close();
        reject(getReq.error ?? new Error('No se pudo leer el índice by_profileId'));
      };
    };
    req.onerror = () => reject(req.error ?? new Error('No se pudo abrir la base v3'));
  });
}

afterEach(async () => {
  await clearAllStudyEvents();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('QA regresiones 2026-12', () => {
  describe('1. Migración de IndexedDB v3', () => {
    it('asigna profileId "default" a registros legacy sin profileId o vacío sin tocar otros perfiles', async () => {
      const factory = new IDBFactory();
      vi.stubGlobal('indexedDB', factory);
      vi.stubGlobal('IDBKeyRange', IDBKeyRange);

      await seedLegacyDbV2(factory);

      // Dispara apertura v3 y migración en onupgradeneeded; recupera los legacy bajo el perfil principal
      const events = await loadAllStudyEvents('perfil-principal');
      const eventIds = events.map((ev) => ev.id);

      expect(eventIds).toEqual([
        'legacy-no-profile',
        'legacy-empty-profile',
        'legacy-whitespace-profile'
      ]);

      // Verifica el estado persistido directamente en el índice by_profileId bajo 'default'
      const defaultRows = await readRawByProfileIndex(factory, 'default');
      expect(defaultRows.map((row) => row.id).sort()).toEqual([
        'legacy-empty-profile',
        'legacy-no-profile',
        'legacy-whitespace-profile'
      ]);
      for (const row of defaultRows) {
        expect(row.profileId).toBe('default');
      }

      // El registro perteneciente a otro perfil permanece intacto
      const otherRows = await readRawByProfileIndex(factory, 'perfil-otro');
      expect(otherRows).toHaveLength(1);
      expect(otherRows[0]?.id).toBe('other-profile-event');
      expect(otherRows[0]?.profileId).toBe('perfil-otro');

      const otherLoaded = await loadAllStudyEvents('perfil-otro');
      expect(otherLoaded.map((ev) => ev.id)).toEqual(['other-profile-event']);
    });
  });

  describe('2. Resolución de contrastes por stage exacto', () => {
    it('resuelve pattern.f12.particle-wa, particle-e y particle-o a sus contrastes f12 y nunca a n5-wo-vs-ni', () => {
      const cases = [
        { itemId: 'pattern.f12.particle-wa', expectedContrastId: 'f12-wa-topic', expectedOption: 'は' },
        { itemId: 'pattern.f12.particle-e', expectedContrastId: 'f12-e-direction', expectedOption: 'へ' },
        { itemId: 'pattern.f12.particle-o', expectedContrastId: 'f12-o-object', expectedOption: 'を' }
      ] as const;

      for (const { itemId, expectedContrastId, expectedOption } of cases) {
        const batchItem = f12ParticlesBatch.items.find((entry) => entry.id === itemId);
        expect(batchItem, `Falta el ítem ${itemId} en f12-particles-batch.json`).toBeDefined();
        expect(batchItem!.type).toBe('pattern');
        expect(batchItem!.form).toBe(expectedOption);

        const resolved = findGuidedContrastForGrammarItem(
          { kind: 'grammar', jp: batchItem!.form, stage: 'Fundamentos' },
          contrastsCatalog.contrasts
        );
        expect(resolved, `No se resolvió contraste para ${itemId}`).not.toBeNull();
        expect(resolved!.id).toBe(expectedContrastId);
        expect(resolved!.id).not.toBe('n5-wo-vs-ni');
        expect(resolved!.stage).toBe('Fundamentos');
        expect(resolved!.items).toHaveLength(1);
        expect(resolved!.items[0]?.correctOption).toBe(expectedOption);
      }
    });

    it('mantiene la prioridad por stage en N5 sin cruzar con Fundamentos', () => {
      const resolvedN5 = findGuidedContrastForGrammarItem(
        { kind: 'grammar', jp: 'を', stage: 'N5' },
        contrastsCatalog.contrasts
      );
      expect(resolvedN5).not.toBeNull();
      expect(resolvedN5!.id).not.toBe('f12-o-object');
      expect(resolvedN5!.stage ?? resolvedN5!.level).toBe('N5');
    });
  });

  describe('3. Escritura progresiva y dígrafos', () => {
    it('reexporta las utilidades puras desde ManualWritingCanvas sin divergencia', () => {
      expect(canvasDeriveInitialWritingPhase).toBe(deriveInitialWritingPhase);
      expect(canvasIsIndependentWritingPhase).toBe(isIndependentWritingPhase);
      expect(canvasResolveNextCharProgress).toBe(resolveNextCharProgress);
    });

    it('deriveInitialWritingPhase mapea 0 -> demo, 1 -> ghost y >= 2 -> free', () => {
      expect(deriveInitialWritingPhase(-1)).toBe('demo');
      expect(deriveInitialWritingPhase(0)).toBe('demo');
      expect(deriveInitialWritingPhase(1)).toBe('ghost');
      expect(deriveInitialWritingPhase(2)).toBe('free');
      expect(deriveInitialWritingPhase(5)).toBe('free');
    });

    it('isIndependentWritingPhase devuelve false en demo/guided y true en ghost/free', () => {
      expect(isIndependentWritingPhase('demo')).toBe(false);
      expect(isIndependentWritingPhase('guided')).toBe(false);
      expect(isIndependentWritingPhase('ghost')).toBe(true);
      expect(isIndependentWritingPhase('free')).toBe(true);
    });

    it('avanza carácter a carácter en dígrafos multi-kana y cierra la secuencia en el último', () => {
      for (const digraph of ['きゃ', 'しゅ', 'ちょ']) {
        const chars = extractStrokeChars(digraph);
        expect(chars).toHaveLength(2);

        const step1 = resolveNextCharProgress(chars, 0);
        expect(step1).toEqual({ nextIndex: 1, completedSequence: false });

        const step2 = resolveNextCharProgress(chars, step1.nextIndex);
        expect(step2).toEqual({ nextIndex: 1, completedSequence: true });
      }

      const triple = extractStrokeChars('しょう');
      expect(triple).toEqual(['し', 'ょ', 'う']);
      expect(resolveNextCharProgress(triple, 0)).toEqual({ nextIndex: 1, completedSequence: false });
      expect(resolveNextCharProgress(triple, 1)).toEqual({ nextIndex: 2, completedSequence: false });
      expect(resolveNextCharProgress(triple, 2)).toEqual({ nextIndex: 2, completedSequence: true });

      expect(resolveNextCharProgress(['あ'], 0)).toEqual({ nextIndex: 0, completedSequence: true });
      expect(resolveNextCharProgress([], 0)).toEqual({ nextIndex: 0, completedSequence: true });
    });
  });

  describe('4. Contrato de temas', () => {
    it('washi-claro y sumi-oscuro cumplen el contrato y mantienen danger !== warning', () => {
      expect(washiClaro.id).toBe('washi-claro');
      expect(washiClaro.scheme).toBe('light');
      expect(sumiOscuro.id).toBe('sumi-oscuro');
      expect(sumiOscuro.scheme).toBe('dark');

      for (const theme of [washiClaro, sumiOscuro]) {
        const discovered = themes.find((t) => t.id === theme.id);
        expect(discovered).toBeDefined();
        expect(discovered!.scheme).toBe(theme.scheme);

        for (const key of themeContract.colorKeys) {
          expect(theme.colors[key as keyof typeof theme.colors]).toBeTruthy();
        }

        expect(theme.colors.danger.toLowerCase()).not.toBe(theme.colors.warning.toLowerCase());
        expect(theme.colors.dangerSoft.toLowerCase()).not.toBe(
          theme.colors.warningSoft.toLowerCase()
        );
      }
    });

    it('resolveTheme() respeta prefers-color-scheme: dark sin mutar localStorage', () => {
      const storageSpy = {
        getItem: vi.fn<(key: string) => string | null>(() => null),
        setItem: vi.fn<(key: string, value: string) => void>(),
        removeItem: vi.fn<(key: string) => void>(),
        clear: vi.fn<() => void>()
      };
      const matchMediaMock = vi.fn((query: string) => ({
        matches: query === '(prefers-color-scheme: dark)',
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(() => false)
      }));

      vi.stubGlobal('window', {
        localStorage: storageSpy,
        matchMedia: matchMediaMock
      });

      const resolvedDark = resolveTheme();
      expect(resolvedDark.id).toBe('sumi-oscuro');
      expect(resolvedDark.scheme).toBe('dark');
      expect(matchMediaMock).toHaveBeenCalledWith('(prefers-color-scheme: dark)');
      expect(storageSpy.getItem).toHaveBeenCalledTimes(1);
      expect(storageSpy.setItem).not.toHaveBeenCalled();
      expect(storageSpy.removeItem).not.toHaveBeenCalled();
      expect(storageSpy.clear).not.toHaveBeenCalled();

      // Cuando el usuario sí tiene un tema guardado, la preferencia almacenada prevalece sin mutar
      storageSpy.getItem.mockReturnValue('washi-claro');
      const resolvedStored = resolveTheme();
      expect(resolvedStored.id).toBe('washi-claro');
      expect(storageSpy.setItem).not.toHaveBeenCalled();

      // Sin preferencia guardada y sin modo oscuro del sistema, vuelve al tema por defecto
      storageSpy.getItem.mockReturnValue(null);
      matchMediaMock.mockImplementation((query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: vi.fn(),
        removeListener: vi.fn(),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
        dispatchEvent: vi.fn(() => false)
      }));
      const resolvedLight = resolveTheme();
      expect(resolvedLight.id).toBe(themeContract.defaultThemeId);
      expect(storageSpy.setItem).not.toHaveBeenCalled();
    });
  });
});
