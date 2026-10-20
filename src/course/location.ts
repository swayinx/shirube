import {didacticUnits,objectives} from './catalog-runtime';
import {activeLesson,type Session} from './session';

/** La ubicación pertenece a la actividad real, también cuando la pregunta está en un banco mixto. */
export function courseLocation(session:Session){
  const lesson=activeLesson(session);
  const task=lesson.tasks[session.taskIndex];
  const objective=objectives.find(objective=>objective.id===task.objectiveId);
  const unit=didacticUnits.find(unit=>unit.lessons.includes(lesson.id))??didacticUnits.find(unit=>unit.id===objective?.unitId);
  const editorialId=unit?.editorialIds[0];
  return{lesson,unit,band:editorialId?.split('.')[0],review:!!lesson.review};
}
