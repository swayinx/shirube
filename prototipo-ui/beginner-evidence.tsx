import type {Attempt,Lesson} from './beginner-course';
import {evidenceForLesson} from './learning-evidence';
import EvidenceSummary from './evidence-summary';

export default function BeginnerEvidence({lesson,attempts}:{lesson:Lesson;attempts:Attempt[]}){
  return <EvidenceSummary rows={evidenceForLesson(lesson,{attempts})} label={`Evidencia observada: ${lesson.title}`}/>;
}
