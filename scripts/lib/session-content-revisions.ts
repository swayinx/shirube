import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
export const contentDigest = record => createHash('sha256').update(JSON.stringify(record)).digest('hex');
export const contentRevisionKey = (kind, id, lessonId = '') => `${kind}:${lessonId}:${id}`;

/** Exact transitions from the frozen baseline, never a blanket exemption for an ID. */
export function assertHistoricalContent({ kind, id, lessonId, baselineHash, current, changes, consumed }) {
  if (contentDigest(current) === baselineHash) return;
  const key = contentRevisionKey(kind, id, lessonId);
  const revision = changes.find(change => contentRevisionKey(change.kind, change.id, change.lessonId) === key);
  assert.ok(revision, `Cambio histórico sin revisión documentada: ${key}`);
  assert.equal(contentDigest(revision.before), baselineHash, `La revisión no conserva el baseline: ${key}`);
  assert.equal(contentDigest(current), revision.afterSha256, `Revisión obsoleta o cambio no revisado: ${key}`);
  assert.ok(revision.reason?.trim() && revision.evidence?.trim(), `Falta motivo/evidencia: ${key}`);
  const stable = kind === 'task' ? ['id', 'itemId', 'kind', 'mode', 'objectiveId', 'responseSpec']
    : kind === 'objective' ? ['id', 'itemId', 'unitId', 'modality', 'dimension'] : ['id'];
  for (const field of stable) assert.deepEqual(current[field], revision.before[field], `Identidad histórica alterada (${field}): ${key}`);
  if (kind === 'task') assert.ok((current.evidenceRevision ?? 1) > (revision.before.evidenceRevision ?? 1), `La tarea corregida requiere otra revisión de evidencia: ${key}`);
  consumed?.add(key);
}
