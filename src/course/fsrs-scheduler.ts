import { fsrs, generatorParameters, type FSRS } from 'ts-fsrs';
import memoryPolicy from './memory-policy.json';

export interface ShirubeMemoryPolicy {
  recoveryRetention: number;
  backlogFreezeNewThreshold: number;
  backlogFreezeThresholdByBand?: Record<string, number>;
  siblingBuryWindowHours: number;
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

/** Crea un scheduler FSRS-6 unificado desde `src/course/memory-policy.json`. */
export function createShirubeScheduler(requestRetentionOverride?: number): FSRS {
  const params = MEMORY_POLICY.parameters;
  const retention =
    typeof requestRetentionOverride === 'number' &&
    requestRetentionOverride >= 0.7 &&
    requestRetentionOverride <= 0.99
      ? requestRetentionOverride
      : params.request_retention;

  return fsrs(
    generatorParameters({
      request_retention: retention,
      maximum_interval: params.maximum_interval,
      w: params.w,
      enable_fuzz: params.enable_fuzz,
      enable_short_term: params.enable_short_term,
      learning_steps: params.learning_steps as Array<`${number}${'m' | 'h' | 'd'}`>,
      relearning_steps: params.relearning_steps as Array<`${number}${'m' | 'h' | 'd'}`>
    })
  );
}
