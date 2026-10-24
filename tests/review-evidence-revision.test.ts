import {expect,it} from 'vitest';
import {buildUnitReviews} from '../src/course/review-catalog';
import type {Item,Lesson,Objective} from '../src/course/catalog';
it('copies the selected source task revision to unit and global reviews without inventing a revision for legacy tasks',()=>{
 const item={id:'word.fixture',form:'形',reading:'かたち',review:{status:'draft',note:'fixture'}} as Item;
 const objective={id:'objective',itemId:item.id,unitId:'unit',modality:'reading',dimension:'kana-structure-retrieval',status:'draft',prerequisites:[],review:{status:'draft',note:'fixture'}} as Objective;
 const lesson={id:'lesson',introducedObjectiveIds:[objective.id],items:[item],tasks:[{id:'task',objectiveId:objective.id,itemId:item.id,kind:'short-answer',mode:'independent',responseSpec:{language:'es',system:'free-text',input:'keyboard'},acceptedAnswers:['forma'],evidenceRevision:2}]} as Lesson;
 const create=()=>buildUnitReviews([{id:'unit',title:'Unidad'}],[lesson],[objective],[item]);
 for(const review of create())expect(review.tasks[0]).toMatchObject({evidenceRevision:2,acceptedAnswers:['forma']});
 delete lesson.tasks[0].evidenceRevision;
 for(const review of create())expect(Object.hasOwn(review.tasks[0],'evidenceRevision')).toBe(false);
});
