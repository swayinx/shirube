import extension from './kana-extension.runtime.json';
import { mediaResources } from './media';
import { adaptCourseBatch, type BatchSource } from './course-batch-adapter';
import type { Item, Lesson, Objective } from './catalog';

const adapted = adaptCourseBatch({ items: extension.items, objectives: extension.objectives, lessons: extension.lessons, units: extension.units, learningPathLessonIds: extension.learningPathLessonIds } as BatchSource, mediaResources, 'kana extension');
export const kanaExtensionItems: Item[] = adapted.items;
export const kanaExtensionObjectives: Objective[] = adapted.objectives;
export const kanaExtensionLessons: Lesson[] = adapted.lessons;
export const kanaExtensionUnits = adapted.units;
export const kanaExtensionLearningPathLessonIds = adapted.learningPathLessonIds;
export const kanaExtensionSource = extension;
