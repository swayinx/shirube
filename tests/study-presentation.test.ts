import { describe, expect, it } from 'vitest';
import type { Attempt } from '../src/learning/engine';
import { units } from '../src/learning/content';
import { POLICY } from '../src/learning/engine';
import { guidedExampleFor, progressForUnit, studyPresentations } from '../src/learning/study-presentation';

describe('presentación inicial y progreso por unidad',()=>{
  it('muestra cinco vocales y dos palabras sin alterar las muestras',()=>{
    expect(studyPresentations['p1.kana'].cards.map(card=>card.form)).toEqual(['あ','い','う','え','お']);
    expect(studyPresentations['p1.kana-palabras'].cards.map(card=>[card.form,card.meaning])).toEqual([['いえ','casa'],['あお','azul']]);
  });

  it('asocia un solo ejemplo guiado con el objetivo explícito de cada palabra',()=>{
    expect(guidedExampleFor('p1.kana-palabras','produccion.palabra.ie')).toMatchObject({form:'いえ',meaning:'casa'});
    expect(guidedExampleFor('p1.kana-palabras','produccion.palabra.ao')).toMatchObject({form:'あお',meaning:'azul'});
    expect(guidedExampleFor('p1.kana-palabras','desconocido')).toBeUndefined();
    expect(guidedExampleFor('p1.pedido','produccion.pedido.te')).toBeUndefined();
  });

  it('cuenta objetivos únicos y solo aciertos independientes sin ayuda',()=>{
    const unit=units.find(candidate=>candidate.id==='p1.kana')!;
    const objectives=[...new Set(unit.questions.map(question=>question.objective))];
    const attempt=(n:number,flags:Partial<Attempt>):Attempt=>{
      const question=unit.questions.find(candidate=>candidate.objective===objectives[n])!;
      return {
        id:`fixture-${n}-${flags.id??'one'}`,questionId:question.id,contentRevision:1,objective:question.objective,
        modality:unit.modality,at:'2026-10-10T12:00:00.000Z',response:question.answers[0],outcome:'correct',
        independent:false,assisted:false,correction:false,mode:'study',evaluator:'exact-pilot-v1',policy:POLICY,lab:true,
        ...flags,
      };
    };
    const events=[
      attempt(0,{assisted:true}),attempt(0,{assisted:true,id:'duplicate'}),
      attempt(1,{correction:true}),attempt(2,{clockDoubt:true}),
      attempt(3,{outcome:'pending',response:''}),attempt(4,{independent:true}),
      attempt(0,{independent:true,id:'other-modality',modality:'escucha'}),
    ];
    expect(progressForUnit('p1.kana',events,new Date('2026-10-13T12:00:00.000Z'))).toEqual({
      objectiveCount:5,practiced:5,independentCorrect:1,due:1,
    });
    expect(progressForUnit('p1.kana',[],new Date('2026-10-13T12:00:00.000Z'))).toEqual({
      objectiveCount:5,practiced:0,independentCorrect:0,due:0,
    });
  });
});
