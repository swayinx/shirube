import { fsrs, generatorParameters, State, type FSRS } from 'ts-fsrs';
import {
  checkFSRS6Parameters,
  clipFSRS6Parameters,
  FSRS6Model
} from 'ts-fsrs/models/fsrs-6';
import memoryPolicy from './memory-policy.json';

export type FsrsModalityKey =
  | 'production'
  | 'listening'
  | 'kanji-reading'
  | 'kana-reading'
  | 'grammar-cloze'
  | 'reading-meaning'
  | 'handwriting';

export interface LeechPolicyConfig {
  lapsesThresholdByModality: Record<FsrsModalityKey, number>;
  minDifficultyForLeech: number;
  recentLapsesWindowDays: number;
  recentLapsesTrigger: number;
}

export interface SiblingDispersionConfig {
  minIntervalDays: number;
  productivePriorityOrder: FsrsModalityKey[];
}

export interface ShirubeMemoryPolicy {
  modelVersion: string;
  recoveryRetention: number;
  backlogFreezeNewThreshold: number;
  backlogFreezeThresholdByBand?: Record<string, number>;
  siblingBuryWindowHours: number;
  retentionByModality: Record<FsrsModalityKey, number>;
  leechPolicy: LeechPolicyConfig;
  modalityUnlockMinStabilityDays: Record<FsrsModalityKey, number>;
  modalityUnlockMinStabilityDaysByBand?: Record<
    string,
    Partial<Record<FsrsModalityKey, number>>
  >;
  siblingDispersion: SiblingDispersionConfig;
  fire: {
    decayDepth1: number;
    decayDepth2: number;
    minRetrievability: number;
    maxRetrievability: number;
    maxDepth: number;
  };
  parameters: {
    request_retention: number;
    maximum_interval: number;
    w: number[];
    enable_fuzz: boolean;
    enable_short_term: boolean;
    learning_steps: string[];
    relearning_steps: string[];
  };
}

export const MEMORY_POLICY = memoryPolicy as ShirubeMemoryPolicy;
export const ACTIVE_FSRS_MODEL_VERSION = FSRS6Model.name;
export const FSRS6_EXPECTED_WEIGHT_COUNT = 21;

const MS_PER_DAY = 86_400_000;
const EMPTY_LAPSE_TIMESTAMPS: readonly string[] = Object.freeze([]);

function assertAndNormalizeFsrs6Weights(): number[] {
  const params = MEMORY_POLICY.parameters;
  if (MEMORY_POLICY.modelVersion !== 'FSRS-6') {
    throw new Error(
      `Se esperaba modelVersion="FSRS-6" en memory-policy.json, recibido "${MEMORY_POLICY.modelVersion}".`
    );
  }
  if (FSRS6Model.name !== 'fsrs-6') {
    throw new Error(`Modelo inesperado de ts-fsrs: "${FSRS6Model.name}".`);
  }
  if (!Array.isArray(params.w) || params.w.length !== FSRS6_EXPECTED_WEIGHT_COUNT) {
    throw new Error(
      `FSRS-6 requiere exactamente ${FSRS6_EXPECTED_WEIGHT_COUNT} pesos w0..w20; recibidos ${params.w?.length ?? 0}.`
    );
  }
  const clipped = clipFSRS6Parameters(
    [...params.w],
    params.relearning_steps.length,
    params.enable_short_term
  );
  checkFSRS6Parameters(clipped, params.relearning_steps.length, params.enable_short_term);
  return clipped;
}

const VALIDATED_FSRS6_WEIGHTS = assertAndNormalizeFsrs6Weights();

const DEFAULT_PRIORITY_ORDER: readonly FsrsModalityKey[] = [
  'handwriting',
  'production',
  'grammar-cloze',
  'listening',
  'kanji-reading',
  'reading-meaning',
  'kana-reading'
];

const MODALITY_PRIORITY_MAP = new Map<string, number>();
(MEMORY_POLICY.siblingDispersion?.productivePriorityOrder ?? DEFAULT_PRIORITY_ORDER).forEach(
  (mod, idx) => {
    MODALITY_PRIORITY_MAP.set(mod, idx);
  }
);

function clampRetention(value: number): number {
  return value >= 0.7 && value <= 0.99 ? value : MEMORY_POLICY.parameters.request_retention;
}

/** Resuelve la retención objetivo para una modalidad respetando que recovery nunca la supere. */
export function resolveModalityRetention(
  modality: FsrsModalityKey,
  recoveryMode = false
): number {
  const baseRetention =
    MEMORY_POLICY.retentionByModality?.[modality] ?? MEMORY_POLICY.parameters.request_retention;
  const clampedBase = clampRetention(baseRetention);
  if (!recoveryMode) return clampedBase;
  return clampRetention(Math.min(clampedBase, MEMORY_POLICY.recoveryRetention));
}

/**
 * Crea un scheduler FSRS-6 explícito desde `src/course/memory-policy.json`
 * (21 pesos `w0..w20`, `enable_fuzz: false`, `enable_short_term: true`).
 * Usa `fsrs()` de `ts-fsrs@6.0.1` respaldado por `FSRS6Model` (nunca FSRS-7).
 */
export function createShirubeScheduler(requestRetentionOverride?: number): FSRS {
  const params = MEMORY_POLICY.parameters;
  const retention =
    typeof requestRetentionOverride === 'number' &&
    requestRetentionOverride >= 0.7 &&
    requestRetentionOverride <= 0.99
      ? requestRetentionOverride
      : params.request_retention;

  const scheduler = fsrs(
    generatorParameters({
      request_retention: retention,
      maximum_interval: params.maximum_interval,
      w: [...VALIDATED_FSRS6_WEIGHTS],
      enable_fuzz: false,
      enable_short_term: true,
      learning_steps: params.learning_steps as Array<`${number}${'m' | 'h' | 'd'}`>,
      relearning_steps: params.relearning_steps as Array<`${number}${'m' | 'h' | 'd'}`>
    })
  );

  // Verificación explícita de que el scheduler retiene exactamente los 21 pesos FSRS-6
  if (scheduler.parameters.w.length !== FSRS6_EXPECTED_WEIGHT_COUNT) {
    throw new Error(
      `Scheduler inicializado con ${scheduler.parameters.w.length} pesos en vez de ${FSRS6_EXPECTED_WEIGHT_COUNT} (FSRS-6).`
    );
  }
  return scheduler;
}

const schedulerByModalityCache = new Map<string, FSRS>();

const STANDARD_SCHEDULERS: Partial<Record<FsrsModalityKey, FSRS>> = {};
const RECOVERY_SCHEDULERS: Partial<Record<FsrsModalityKey, FSRS>> = {};

/** Lookup rápido sin asignación de objeto de opciones para bucles de replay. */
export function getCachedSchedulerForModality(
  modality: FsrsModalityKey,
  recoveryMode: boolean
): FSRS {
  const table = recoveryMode ? RECOVERY_SCHEDULERS : STANDARD_SCHEDULERS;
  let cached = table[modality];
  if (!cached) {
    cached = createShirubeScheduler(resolveModalityRetention(modality, recoveryMode));
    table[modality] = cached;
    schedulerByModalityCache.set(`${modality}:${recoveryMode ? 'rec' : 'std'}`, cached);
  }
  return cached;
}

/**
 * Obtiene (y cachea en memoria) el scheduler FSRS-6 configurado para `(modality, recoveryMode)`.
 */
export function getSchedulerForModality(
  modality: FsrsModalityKey,
  options?: { recoveryMode?: boolean; requestRetentionOverride?: number }
): FSRS {
  const recoveryMode = Boolean(options?.recoveryMode);
  const override = options?.requestRetentionOverride;
  if (typeof override === 'number' && override >= 0.7 && override <= 0.99) {
    const customRetention = recoveryMode
      ? Math.min(override, MEMORY_POLICY.recoveryRetention)
      : override;
    const key = `custom:${modality}:${customRetention}`;
    let cached = schedulerByModalityCache.get(key);
    if (!cached) {
      cached = createShirubeScheduler(customRetention);
      schedulerByModalityCache.set(key, cached);
    }
    return cached;
  }

  return getCachedSchedulerForModality(modality, recoveryMode);
}

export function getModalityPriorityRank(modality: string): number {
  const exact = MODALITY_PRIORITY_MAP.get(modality);
  if (exact !== undefined) return exact;
  if (modality === 'handwriting') return 0;
  if (modality === 'production' || modality === 'keyboard') return 1;
  if (modality === 'listening') return 3;
  if (modality === 'reading') return 5;
  return DEFAULT_PRIORITY_ORDER.length;
}

/**
 * Actualiza los timestamps de lapsos dentro de la ventana deslizante configurada (30 d por defecto).
 * Mantiene referencia compartida congelada cuando no hay lapsos para minimizar asignaciones en replay.
 */
export function updateRecentLapseTimestamps(
  prevTimestamps: readonly string[] | undefined,
  eventAtIso: string,
  eventMs: number,
  didLapse: boolean
): readonly string[] {
  const windowDays = MEMORY_POLICY.leechPolicy?.recentLapsesWindowDays ?? 30;
  const windowMs = Math.max(1, windowDays) * MS_PER_DAY;
  const hasPrev = Boolean(prevTimestamps && prevTimestamps.length > 0);
  if (!hasPrev && !didLapse) {
    return EMPTY_LAPSE_TIMESTAMPS;
  }

  const cutoffMs = eventMs - windowMs;
  const next: string[] = [];
  if (prevTimestamps) {
    for (let i = 0; i < prevTimestamps.length; i++) {
      const ts = prevTimestamps[i]!;
      const tsMs = Date.parse(ts);
      if (Number.isFinite(tsMs) && tsMs >= cutoffMs && tsMs <= eventMs) {
        next.push(ts);
      }
    }
  }
  if (didLapse) {
    next.push(eventAtIso);
  }
  if (next.length === 0) {
    return EMPTY_LAPSE_TIMESTAMPS;
  }
  return next;
}

/**
 * Determina si una tarjeta `${itemId}::${modality}` debe suspenderse como leech
 * (estrictamente por modalidad, nunca bloqueando otras modalidades del mismo ítem).
 */
export function evaluateLeechStatus(params: {
  modality: FsrsModalityKey;
  lapses: number;
  difficulty: number;
  recentLapsesInWindow: number;
}): boolean {
  const policy = MEMORY_POLICY.leechPolicy;
  if (!policy) return false;
  const threshold = policy.lapsesThresholdByModality[params.modality];
  if (typeof threshold !== 'number' || params.lapses < threshold) {
    return false;
  }
  return (
    params.difficulty >= policy.minDifficultyForLeech ||
    params.recentLapsesInWindow >= policy.recentLapsesTrigger
  );
}

export interface SiblingDispersionEntry {
  modKey: string;
  modality: FsrsModalityKey;
  state: State;
  dueMs: number;
  dueIso: string;
}

/**
 * Calcula `dueEffectiveAt` determinista para todas las modalidades de un único `itemId`,
 * separando hermanos en `State.Review` al menos `siblingDispersion.minIntervalDays` (2.5 d)
 * sin alterar nunca el `due` crudo del núcleo FSRS.
 * Prioriza modalidades productivas sobre receptivas cuando colisionan.
 */
export function computeSiblingDueEffectiveIsoMap(
  entries: readonly SiblingDispersionEntry[]
): Map<string, string> {
  const result = new Map<string, string>();
  if (entries.length === 0) return result;
  if (entries.length === 1) {
    const only = entries[0]!;
    result.set(only.modKey, only.dueIso);
    return result;
  }

  const minIntervalDays = MEMORY_POLICY.siblingDispersion?.minIntervalDays ?? 2.5;
  const minIntervalMs = Math.max(0, minIntervalDays) * MS_PER_DAY;
  if (minIntervalMs <= 0) {
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i]!;
      result.set(e.modKey, e.dueIso);
    }
    return result;
  }

  const reviewEntries: SiblingDispersionEntry[] = [];
  for (let i = 0; i < entries.length; i++) {
    const e = entries[i]!;
    if (e.state === State.Review) {
      reviewEntries.push(e);
    } else {
      result.set(e.modKey, e.dueIso);
    }
  }

  if (reviewEntries.length <= 1) {
    if (reviewEntries.length === 1) {
      const only = reviewEntries[0]!;
      result.set(only.modKey, only.dueIso);
    }
    return result;
  }

  reviewEntries.sort((a, b) => {
    const prioDiff = getModalityPriorityRank(a.modality) - getModalityPriorityRank(b.modality);
    if (prioDiff !== 0) return prioDiff;
    if (a.dueMs !== b.dueMs) return a.dueMs - b.dueMs;
    return a.modality.localeCompare(b.modality);
  });

  const occupiedMs: number[] = [];
  for (let i = 0; i < reviewEntries.length; i++) {
    const entry = reviewEntries[i]!;
    let effectiveMs = entry.dueMs;
    let shifted = true;
    while (shifted) {
      shifted = false;
      for (let j = 0; j < occupiedMs.length; j++) {
        const otherMs = occupiedMs[j]!;
        if (Math.abs(effectiveMs - otherMs) < minIntervalMs) {
          const candidate = otherMs + minIntervalMs;
          if (candidate > effectiveMs) {
            effectiveMs = candidate;
            shifted = true;
          }
        }
      }
    }
    occupiedMs.push(effectiveMs);
    result.set(entry.modKey, effectiveMs === entry.dueMs ? entry.dueIso : new Date(effectiveMs).toISOString());
  }

  return result;
}
