export function preserveContentTaskPrefix(currentArtifact, nextArtifact) {
  const currentLessons = currentArtifact.lessons ?? [];
  const nextById = new Map<string, Record<string, any>>(nextArtifact.lessons.map(lesson => [lesson.id, lesson]));
  if (nextById.size !== nextArtifact.lessons.length) throw new Error('la proyección contiene IDs de lección duplicados.');
  const currentIds = new Set<string>();
  const ordered: Array<Record<string, any>> = [];
  for (const previous of currentLessons) {
    if (currentIds.has(previous.id)) throw new Error(`lección previa duplicada en el artefacto: ${previous.id}`);
    currentIds.add(previous.id);
    const next = nextById.get(previous.id);
    if (!next) throw new Error(`la proyección elimina o cambia la identidad de la lección previa ${previous.id}; requiere migración explícita.`);
    const nextTasks = new Map<string, Record<string, any>>(next.tasks.map(task => [task.id, task]));
    if (nextTasks.size !== next.tasks.length) throw new Error(`${next.id}: tareas duplicadas en la proyección.`);
    const previousTaskIds = new Set<string>();
    for (const task of previous.tasks) {
      if (previousTaskIds.has(task.id)) throw new Error(`${previous.id}: tarea previa duplicada ${task.id}.`);
      previousTaskIds.add(task.id);
      if (!nextTasks.has(task.id)) throw new Error(`${previous.id}: la proyección elimina o cambia la identidad de la tarea previa ${task.id}; requiere migración explícita.`);
      const nextTask = nextTasks.get(task.id);
      if (!nextTask) throw new Error(`${previous.id}: tarea ausente ${task.id}`);
      for (const field of ['itemId', 'kind', 'mode', 'objectiveId']) if (nextTask[field] !== task[field])
        throw new Error(`${previous.id}: cambia ${field} de la tarea previa ${task.id}; requiere migración explícita.`);
    }
    next.tasks = [
      ...previous.tasks.map(task => nextTasks.get(task.id)),
      ...next.tasks.filter(task => !previousTaskIds.has(task.id)),
    ];
    ordered.push(next);
    nextById.delete(previous.id);
  }
  nextArtifact.lessons = [...ordered, ...nextById.values()];
  return nextArtifact;
}
