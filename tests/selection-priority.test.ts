import {expect,it} from 'vitest';
import {compareSelectionPriority,lessonSelectionPriority} from '../src/course/selection-priority';
import type {Lesson,Objective} from '../src/course/catalog';
const objectives=new Map([['use',{id:'use',dimension:'written-form-production',prerequisites:[{relation:'independent-recall'}]}],['base',{id:'base',dimension:'kana-decoding',prerequisites:[]}]] as unknown as [string,Objective][]);
const lesson=(objectiveId:string,extra:Partial<Lesson>={})=>({id:'lesson',reference:'F.03.1',coverTone:'foundation',tasks:[{objectiveId,mode:'independent'}],...extra} as Lesson);
it('offers a real available application independently of cover tone',()=>{
 const use=lesson('use'),base=lesson('base',{coverTone:'application'});
 expect(compareSelectionPriority(lessonSelectionPriority(use,objectives),lessonSelectionPriority(base,objectives))).toBeLessThan(0);
 expect(lessonSelectionPriority({...use,coverTone:'review'},objectives)).toEqual(lessonSelectionPriority(use,objectives));
});
it('breaks equivalent uses by documented frequency and preserves stable equality without evidence',()=>{
 const frequency={source:'JMdict priority tags',lemmaCount:5,sampleSize:5,commonCount:5,newsRankMedian:4} as const;
 const common=lesson('use',{selectionFrequency:frequency}),lessCommon=lesson('use',{selectionFrequency:{...frequency,commonCount:2}});
 expect(compareSelectionPriority(lessonSelectionPriority(common,objectives),lessonSelectionPriority(lessCommon,objectives))).toBeLessThan(0);
 expect(compareSelectionPriority(lessonSelectionPriority(common,objectives),lessonSelectionPriority(lesson('use',{selectionFrequency:{...frequency,newsRankMedian:20}}),objectives))).toBeLessThan(0);
 expect(compareSelectionPriority(lessonSelectionPriority(lesson('base'),objectives),lessonSelectionPriority(lesson('base'),objectives))).toBe(0);
});
