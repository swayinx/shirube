import policy from './practice-policy.json' with { type: 'json' };

/** Presentation windows over the immutable task order; Session.round keeps its historical meaning. */
export function practiceRound(taskIndex: number, taskCount: number, reference: string) {
  if (!Number.isSafeInteger(taskIndex) || !Number.isSafeInteger(taskCount) || taskCount < 1 || taskIndex < 0 || taskIndex >= taskCount)
    throw new RangeError('Pregunta fuera del banco de práctica.');
  const limit = Object.entries(policy.maxTasksPerRoundByBand).find(([level]) => reference === level || reference.startsWith(`${level}.`))?.[1] ?? policy.defaultMaxTasksPerRound;
  const startIndex = Math.floor(taskIndex / limit) * limit;
  const endIndex = Math.min(startIndex + limit, taskCount);
  return {
    number: Math.floor(taskIndex / limit) + 1,
    count: Math.ceil(taskCount / limit),
    position: taskIndex - startIndex + 1,
    size: endIndex - startIndex,
    endsRound: taskIndex + 1 === endIndex,
    endsLesson: taskIndex + 1 === taskCount,
  };
}
