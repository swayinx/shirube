import generated from './texts-runtime.generated.json';

export type TextTurn = { audioRef: string; voiceId: string };
export type CourseTextPassage = {
  id: string;
  kind: 'reading'|'listening';
  level: string;
  domainId: string;
  lessonId: string;
  itemId: string;
  editorialIds: string[];
  turns?: TextTurn[];
};

const index = generated as { schema: string; passages: CourseTextPassage[]; taskRefs: Record<string, string> };
if (index.schema !== 'shirube.texts.v1') throw new TypeError('Invalid course texts runtime schema.');
const passages = new Map(index.passages.map(passage => [passage.id, passage]));

export function textForRef(id: string | undefined): CourseTextPassage | undefined {
  return id ? passages.get(id) : undefined;
}

export function textAudioRefsFor(id: string | undefined): string[] {
  return textForRef(id)?.turns?.map(turn => turn.audioRef) ?? [];
}

export function textRefForTask(id: string | undefined): string | undefined {
  return id ? index.taskRefs[id] : undefined;
}

export const courseTextPassages = [...passages.values()];
