import { questionFor, units } from './content';
import { dueReviews, type Attempt } from './engine';

export type StudyPresentation = {
  chapterId: 'F.03';
  location: string;
  objective: string;
  introduction: string;
  cards: Array<{ form: string; reading: string; meaning?: string; parts?: Array<{form:string;reading:string}> }>;
  provenance: string;
  guidedExamples?: Record<string,string>;
};

const vowelQuestionIds = ['kana.0.0','kana.0.1','kana.0.2','kana.0.3','kana.0.4'];
const vowels = vowelQuestionIds.map(id => {
  const question = questionFor(id);
  if (!question?.stimulus || question.answers.length !== 1) throw new Error(`Presentación sin pregunta fuente: ${id}`);
  return {form:question.stimulus,reading:question.answers[0]};
});

export const studyPresentations: Record<string, StudyPresentation> = {
  'p1.kana': {
    chapterId:'F.03', location:'Fundamentos',
    objective:'Reconocer las cinco formas y relacionarlas con su transcripción latina.',
    introduction:'Las cinco vocales del hiragana y su lectura en letras latinas.',
    cards:vowels,
    provenance:'F.02.1 y F.03.1 de temario-01-fundamentos.md; formas y transcripciones tomadas de kana.0.*.',
  },
  'p1.kana-palabras': {
    chapterId:'F.03', location:'Fundamentos',
    objective:'Reconocer las formas y escribir dos palabras en hiragana.',
    introduction:'Combina las vocales que ya viste. En cada ficha puedes revisar la palabra, su significado y las vocales que la forman antes de practicar.',
    cards:[
      {form:'いえ',reading:'ie',meaning:'casa',parts:[{form:'い',reading:'i'},{form:'え',reading:'e'}]},
      {form:'あお',reading:'ao',meaning:'azul',parts:[{form:'あ',reading:'a'},{form:'お',reading:'o'}]},
    ],
    guidedExamples:{'produccion.palabra.ie':'いえ','produccion.palabra.ao':'あお'},
    provenance:'Fuentes editoriales: lex.F.01/caso.F.01 y docs/metodo-adaptativo-frecuencia-kanji-y-despliegue.md; referencia de color, sin afirmación de frecuencia medida.',
  },
};

export const curriculumPracticeUnits: Record<string, string[]> = {
  'F.03':['p1.kana','p1.kana-palabras'],
};

export function progressForUnit(unitId:string, events:Attempt[], now=new Date()) {
  const unit=units.find(candidate=>candidate.id===unitId);
  if(!unit)throw new Error(`Unidad desconocida: ${unitId}`);
  const objectives=new Set(unit.questions.map(question=>question.objective));
  const questionIds=new Set(unit.questions.map(question=>question.id));
  const attempts=events.filter(event=>questionIds.has(event.questionId)&&event.modality===unit.modality&&objectives.has(event.objective));
  const practiced=new Set(attempts.map(event=>event.objective));
  const independentCorrect=new Set(attempts.filter(event=>
    event.outcome==='correct'&&event.independent&&!event.assisted&&!event.correction&&!event.clockDoubt,
  ).map(event=>event.objective));
  const unitAttempts=events.filter(event=>questionIds.has(event.questionId)&&event.modality===unit.modality&&objectives.has(event.objective));
  const due=new Set(dueReviews(unitAttempts,now).filter(memory=>questionIds.has(memory.questionId)&&objectives.has(memory.objective)).map(memory=>memory.objective));
  return {objectiveCount:objectives.size,practiced:practiced.size,independentCorrect:independentCorrect.size,due:due.size};
}

export const studyPresentationFor = (unitId:string) => studyPresentations[unitId];
export function guidedExampleFor(unitId:string,objective:string) {
  const presentation=studyPresentations[unitId],form=presentation?.guidedExamples?.[objective];
  return form?presentation.cards.find(card=>card.form===form):undefined;
}
