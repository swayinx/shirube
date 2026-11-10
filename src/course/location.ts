import curriculumIndex from '../generated/curriculum-index.json';
import { didacticUnits, lessons, type DidacticUnit, type Lesson } from './catalog';

export interface EditorialSubtopic {
  code: string;
  title: string;
  summary: string;
  status: string;
  linkedLesson?: Lesson;
  linkedUnit?: DidacticUnit;
}

export interface EditorialChapter {
  id: string;
  stage: string;
  title: string;
  subtopics: EditorialSubtopic[];
  linkedLessons: Lesson[];
}

export interface EditorialStageSummary {
  stage: string;
  chaptersCount: number;
  subtopicsCount: number;
  interactiveLinkedCount: number;
  chapters: EditorialChapter[];
}

export function buildEditorialSyllabus(): {
  generatedAt: string;
  totals: { chapters: number; subtopics: number; interactiveLessons: number };
  stages: EditorialStageSummary[];
} {
  const stageMap = new Map<string, EditorialChapter[]>();

  for (const rawChapter of curriculumIndex.chapters) {
    const stageName = rawChapter.band || 'Fundamentos';
    const subtopics: EditorialSubtopic[] = rawChapter.subtopics.map((sub) => {
      const linkedLesson = lessons.find((l) => l.editorialRefs.includes(sub.id));
      const linkedUnit = didacticUnits.find((u) => u.editorialRefs.includes(sub.id));
      return {
        code: sub.id,
        title: sub.title,
        summary: sub.summary,
        status: linkedLesson ? 'En práctica interactiva' : 'Documentado en temario',
        linkedLesson,
        linkedUnit
      };
    });

    const linkedLessons = Array.from(
      new Map(
        subtopics
          .map((s) => s.linkedLesson)
          .filter((l): l is Lesson => Boolean(l))
          .map((l) => [l.id, l])
      ).values()
    );

    const chapter: EditorialChapter = {
      id: rawChapter.id,
      stage: stageName,
      title: rawChapter.title,
      subtopics,
      linkedLessons
    };

    const list = stageMap.get(stageName) ?? [];
    list.push(chapter);
    stageMap.set(stageName, list);
  }

  const orderedStages = Array.from(stageMap.keys());
  const stages: EditorialStageSummary[] = orderedStages.map((stageName) => {
    const chapters = stageMap.get(stageName) ?? [];
    const subtopicsCount = chapters.reduce((acc, ch) => acc + ch.subtopics.length, 0);
    const interactiveLinkedCount = chapters.reduce(
      (acc, ch) => acc + ch.subtopics.filter((s) => Boolean(s.linkedLesson)).length,
      0
    );
    return {
      stage: stageName,
      chaptersCount: chapters.length,
      subtopicsCount,
      interactiveLinkedCount,
      chapters
    };
  });

  return {
    generatedAt: curriculumIndex.version,
    totals: {
      chapters: curriculumIndex.chapterCount,
      subtopics: curriculumIndex.subtopicCount,
      interactiveLessons: lessons.length
    },
    stages
  };
}
