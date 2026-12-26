// Detecta inventario de caracteres japoneses; no segmenta léxico ni valida gramática por semántica.
const presentedScripts = /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u;

export function buildTextCharacterProviders(learningPathLessonIds, payloadByLesson) {
  const lessonPosition = new Map(learningPathLessonIds.map((id, index) => [id, index]));
  const firstTaught = new Map();
  for (const lessonId of learningPathLessonIds) {
    const payload = payloadByLesson.get(lessonId);
    if (!payload || payload.review || lessonId.startsWith('review.')) continue;
    const objectives = new Map<string, Record<string, any>>((payload.objectives ?? []).map(objective => [objective.id, objective]));
    const items = new Map<string, Record<string, any>>((payload.items ?? []).map(item => [item.id, item]));
    for (const step of payload.teachingPlan?.steps ?? []) {
      for (const objectiveId of step.introducedObjectiveIds ?? []) {
        const objective = objectives.get(objectiveId);
        if (objective?.modality !== 'reading' || !/^(kana|kanji|word)\./u.test(objective.itemId ?? '')) continue;
        const item = items.get(objective.itemId);
        if (!item) continue;
        const characters = [...[item.form, item.reading].filter(Boolean).join('')];
        for (const character of new Set(characters.filter(value => presentedScripts.test(value)))) {
          if (!firstTaught.has(character)) firstTaught.set(character, lessonPosition.get(lessonId));
        }
      }
    }
  }
  return { lessonPosition, firstTaught };
}

export function missingPresentedCharacters(passage, targetPosition, providers) {
  const authoredText = [passage.body, ...(passage.turns ?? []).map(turn => turn.transcript),
    ...(passage.tasks ?? []).flatMap(task => [task.modelAnswer, ...(task.acceptedAnswers ?? [])])].filter(Boolean).join('\n');
  return [...new Set([...authoredText].filter(character => presentedScripts.test(character)))].filter(character => {
    const firstTaught = providers.firstTaught.get(character);
    return !Number.isInteger(firstTaught) || firstTaught > targetPosition;
  });
}

export function textVoiceIssues(passages, voiceIds) {
  const knownVoices = new Set<string>(voiceIds);
  const voiceByAudioRef = new Map<string, string>();
  const issues: string[] = [];
  for (const passage of passages) for (const turn of passage.turns ?? []) {
    if (!knownVoices.has(turn.voiceId)) issues.push(`${passage.id}: voiceId ${turn.voiceId} no existe en audio-voice-catalog.json`);
    const previous = voiceByAudioRef.get(turn.audioRef);
    if (previous !== undefined && previous !== turn.voiceId) issues.push(`${passage.id}: ${turn.audioRef} declara voces ${previous} y ${turn.voiceId}`);
    else voiceByAudioRef.set(turn.audioRef, turn.voiceId);
  }
  return issues;
}
