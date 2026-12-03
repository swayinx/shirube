import { MEMORY_POLICY } from './fsrs-scheduler';

export type FireModality = 'reading' | 'listening' | 'typing' | 'writing';

export interface FireEdge {
  fromId: string;
  toId: string;
  readingKey?: string;
  senseKey?: string;
  modality: FireModality;
  weight: number;
  opaqueCompound?: boolean;
  irregular?: boolean;
}

export interface FireAttemptSignal {
  itemId: string;
  modality: FireModality;
  readingKey?: string;
  senseKey?: string;
  correct: boolean;
  assisted: boolean;
  correction: boolean;
}

export interface FireAncestorState {
  directIndependentReps: number;
  retrievability: number;
}

export interface FirePolicyConfig {
  decayDepth1: number;
  decayDepth2: number;
  minRetrievability: number;
  maxRetrievability: number;
  maxDepth: number;
}

const DEFAULT_FIRE_POLICY: FirePolicyConfig = MEMORY_POLICY.fire;

/**
 * Propaga crédito implícito fraccional (FIRe) sobre aristas tipadas del DAG.
 * - Aíslado por modalidad (nunca filtra reading -> writing/listening).
 * - Excluye compuestos opacos (ateji) e irregulares y valida coincidencia de lectura.
 * - Nunca muta `directIndependentReps`; retorna proyección separada de crédito acotado.
 */
export function computeFireImplicitCredits(
  event: FireAttemptSignal,
  edges: FireEdge[],
  ancestorStates: Record<string, FireAncestorState>,
  policy: FirePolicyConfig = DEFAULT_FIRE_POLICY
): Record<string, number> {
  if (!event.correct || event.assisted || event.correction) {
    return {};
  }

  const adj = new Map<string, FireEdge[]>();
  for (const edge of edges) {
    if (edge.weight <= 0 || edge.opaqueCompound || edge.irregular) continue;
    if (edge.modality !== event.modality) continue;
    const list = adj.get(edge.fromId) ?? [];
    list.push(edge);
    adj.set(edge.fromId, list);
  }

  const credits: Record<string, number> = {};
  const queue: Array<{ nodeId: string; depth: number; factor: number; readingKey?: string; senseKey?: string }> = [
    {
      nodeId: event.itemId,
      depth: 0,
      factor: 1,
      readingKey: event.readingKey,
      senseKey: event.senseKey
    }
  ];

  const visited = new Set<string>([event.itemId]);

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current.depth >= policy.maxDepth) continue;

    const outgoing = adj.get(current.nodeId) ?? [];
    const depthDecay = current.depth === 0 ? policy.decayDepth1 : policy.decayDepth2;

    for (const edge of outgoing) {
      if (edge.readingKey && current.readingKey && edge.readingKey !== current.readingKey) {
        continue;
      }
      if (edge.senseKey && current.senseKey && edge.senseKey !== current.senseKey) {
        continue;
      }

      const nextFactor = current.factor * edge.weight * depthDecay;
      if (nextFactor <= 0) continue;

      const state = ancestorStates[edge.toId];
      if (
        state &&
        state.directIndependentReps >= 2 &&
        state.retrievability >= policy.minRetrievability &&
        state.retrievability <= policy.maxRetrievability
      ) {
        credits[edge.toId] = Number(
          Math.min(1, (credits[edge.toId] ?? 0) + nextFactor).toFixed(4)
        );
      }

      if (!visited.has(edge.toId)) {
        visited.add(edge.toId);
        queue.push({
          nodeId: edge.toId,
          depth: current.depth + 1,
          factor: current.factor * edge.weight,
          readingKey: edge.readingKey ?? current.readingKey,
          senseKey: edge.senseKey ?? current.senseKey
        });
      }
    }
  }

  return credits;
}

export interface RetrievabilityOrderable {
  itemId: string;
  retrievability: number;
  dueAtMs: number;
}

/**
 * Ordena una cola atrasada por Descending Retrievability (mayor R primero)
 * para rescatar tarjetas recuperables antes de que caigan en cascada de olvido.
 */
export function orderBacklogByDescendingRetrievability<T extends RetrievabilityOrderable>(
  cards: T[]
): T[] {
  return [...cards].sort((a, b) => {
    if (b.retrievability !== a.retrievability) {
      return b.retrievability - a.retrievability;
    }
    return a.dueAtMs - b.dueAtMs;
  });
}

export interface SiblingBuryCandidate {
  itemId: string;
  lemmaKey?: string;
}

/**
 * Aplica sibling burying diario: pospone tarjetas hermanas del mismo ítem/lema
 * ya estudiado dentro de la ventana configurada para evitar cue leakage.
 */
export function applySiblingBurying<T extends SiblingBuryCandidate>(
  cards: T[],
  studiedRecentlyByItem: Record<string, number>,
  nowMs: number,
  windowHours: number = MEMORY_POLICY.siblingBuryWindowHours
): { active: T[]; buried: T[] } {
  const windowMs = Math.max(0, windowHours) * 3600_000;
  const active: T[] = [];
  const buried: T[] = [];

  for (const card of cards) {
    const key = card.lemmaKey ?? card.itemId;
    const lastMs = studiedRecentlyByItem[key] ?? studiedRecentlyByItem[card.itemId];
    if (typeof lastMs === 'number' && nowMs - lastMs < windowMs) {
      buried.push(card);
    } else {
      active.push(card);
    }
  }

  return { active, buried };
}
