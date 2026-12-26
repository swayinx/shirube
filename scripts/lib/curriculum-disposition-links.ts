export function dispositionLinkIssues(rows, units, lessons) {
  const issues: string[] = [];
  const byId = new Map<string, Record<string, any>>(rows.map(row => [row.id, row]));
  const unitsById = new Map<string, Record<string, any>>(units.map(unit => [unit.id, unit]));
  const lessonsById = new Map<string, Record<string, any>>(lessons.map(lesson => [lesson.id, lesson]));
  const active = (row: Record<string, any> | undefined) => ['partial-in-demo', 'implemented-in-demo'].includes(row?.disposition);
  for (const row of rows) {
    const parts: Array<Record<string, any>> = [];
    for (const unitId of row.unitIds) {
      const unit = unitsById.get(unitId);
      const matching = unit?.parts.filter(part => part.editorialId === row.id) ?? [];
      if (!matching.length) issues.push(`${row.id}: ${unitId} no contiene la parte editorial enlazada`);
      parts.push(...matching);
    }
    if (active(row) && !parts.some(part => part.lessonIds?.length)) issues.push(`${row.id}: disposición activa sin lección de una parte enlazada`);
    if (row.disposition === 'implemented-in-demo' && !parts.some(part => part.status === 'implemented'))
      issues.push(`${row.id}: implemented-in-demo sin parte implementada enlazada`);
  }
  for (const unit of units) for (const part of unit.parts) {
    if (!['partial', 'implemented'].includes(part.status) || !part.lessonIds?.length) continue;
    const row = byId.get(part.editorialId);
    if (!row || !active(row) || !row.unitIds.includes(unit.id)) issues.push(`${part.editorialId}: parte activa ${unit.id} sin disposición activa y enlace recíproco`);
    let independent = 0;
    for (const id of part.lessonIds) {
      const lesson = lessonsById.get(id);
      if (!lesson || !unit.lessons.includes(id)) issues.push(`${part.editorialId}: lección ${id} ajena o inexistente en ${unit.id}`);
      independent += lesson?.tasks.filter(task => task.mode === 'independent').length ?? 0;
    }
    if (part.status === 'implemented' && independent < 2) issues.push(`${part.editorialId}: parte implementada ${unit.id} sin dos oportunidades independientes`);
  }
  return issues;
}

/** Reconcile links to demonstrated selections only; never infer complete editorial coverage. */
export function reconcileDispositionLinks(disposition, artifact) {
  const rows: Array<Record<string, any>> = structuredClone(disposition.rows);
  const byId = new Map<string, Record<string, any>>(rows.map(row => [row.id, row]));
  const lessons = new Map<string, Record<string, any>>(artifact.lessons.map(lesson => [lesson.id, lesson]));
  const changes: Array<Record<string, unknown>> = [];
  for (const unit of artifact.units) for (const part of unit.parts) {
    if (!['partial', 'implemented'].includes(part.status) || !part.lessonIds?.length) continue;
    if (!part.lessonIds.some(id => lessons.get(id)?.tasks.length)) continue;
    const row = byId.get(part.editorialId);
    if (!row) throw new Error(`Parte sin ID editorial conocido: ${part.editorialId}`);
    if (row.disposition === 'deferred') throw new Error(`${row.id}: contenido activo contradice aplazamiento explícito`);
    const before = JSON.stringify(row);
    if (row.disposition === 'planned') {
      row.disposition = 'partial-in-demo';
      row.note = `${row.note ? row.note + ' ' : ''}C02: selección con enseñanza/tareas enlazadas; no acredita cobertura completa del apartado ni revisión humana.`;
    }
    if (!row.unitIds.includes(unit.id)) row.unitIds.push(unit.id);
    if (before !== JSON.stringify(row)) changes.push({ id: row.id, unitId: unit.id, disposition: row.disposition, lessonIds: part.lessonIds });
  }
  return { disposition: { ...disposition, rows }, changes };
}
