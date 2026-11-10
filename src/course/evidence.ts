import {
  didacticUnits,
  itemFor,
  objectiveFor,
  type DidacticUnit,
  type Modality
} from './catalog';
import { independent, type Session } from './session';

export interface ModalityEvidenceSummary {
  modality: Modality;
  label: string;
  independentHits: number;
  assistedHits: number;
  errors: number;
  distinctItemsVerified: number;
  totalItemsTarget: number;
}

export interface UnitEvidenceBreakdown {
  unit: DidacticUnit;
  modalities: ModalityEvidenceSummary[];
  totalIndependentHits: number;
  totalAssistedHits: number;
  totalErrors: number;
  verifiedItemLabels: string[];
  pendingItemLabels: string[];
}

const MODALITY_LABELS: Record<Modality, string> = {
  reading: 'Lectura comprensiva',
  listening: 'Escucha y discriminación',
  keyboard: 'Entrada por teclado (kana)',
  handwriting: 'Trazo y escritura manual',
  production: 'Producción escrita en contexto',
  speaking: 'Pronunciación y habla'
};

export function buildUnitEvidence(session: Session, unitId: string): UnitEvidenceBreakdown | undefined {
  const unit = didacticUnits.find((u) => u.id === unitId);
  if (!unit) return undefined;

  const allItemIds = Array.from(new Set(unit.parts.flatMap((p) => p.itemIds)));
  const unitObjectiveIds = Array.from(new Set(unit.parts.flatMap((p) => p.objectiveIds)));

  const unitAttempts = session.attempts.filter(
    (a) => allItemIds.includes(a.itemId) || unitObjectiveIds.includes(a.objectiveId)
  );

  const activeModalities: Modality[] = ['reading', 'listening', 'keyboard', 'production'];
  const modalities: ModalityEvidenceSummary[] = activeModalities.map((modality) => {
    const modAttempts = unitAttempts.filter((a) => a.modality === modality);
    const indHits = modAttempts.filter(independent);
    const assistedHits = modAttempts.filter((a) => a.correct && (a.assisted || a.correction));
    const errors = modAttempts.filter((a) => !a.correct);
    const distinctVerified = new Set(indHits.map((a) => a.itemId)).size;

    const targetItemsForMod = unitObjectiveIds
      .map((id) => objectiveFor(id))
      .filter((o) => o && o.modality === modality)
      .flatMap((o) => o?.itemIds ?? []);

    const targetCount = targetItemsForMod.length > 0 ? new Set(targetItemsForMod).size : allItemIds.length;

    return {
      modality,
      label: MODALITY_LABELS[modality],
      independentHits: indHits.length,
      assistedHits: assistedHits.length,
      errors: errors.length,
      distinctItemsVerified: distinctVerified,
      totalItemsTarget: targetCount
    };
  });

  const verifiedItemLabels: string[] = [];
  const pendingItemLabels: string[] = [];

  for (const id of allItemIds) {
    const item = itemFor(id);
    const label = item ? (item.meaning ? `${item.jp} (${item.meaning})` : `${item.jp} (${item.romaji})`) : id;
    const hasIndependent = unitAttempts.some((a) => a.itemId === id && independent(a));
    if (hasIndependent) {
      verifiedItemLabels.push(label);
    } else {
      pendingItemLabels.push(label);
    }
  }

  return {
    unit,
    modalities,
    totalIndependentHits: unitAttempts.filter(independent).length,
    totalAssistedHits: unitAttempts.filter((a) => a.correct && (a.assisted || a.correction)).length,
    totalErrors: unitAttempts.filter((a) => !a.correct).length,
    verifiedItemLabels,
    pendingItemLabels
  };
}
