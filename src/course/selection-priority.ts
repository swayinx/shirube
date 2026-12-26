import policy from './selection-policy.json';
import type {Lesson,Objective} from './catalog';

interface SelectionPolicyExtended {
  preferredObjectiveDimensions?: string[];
  preferredNextStepRequiresIndependentRecall?: boolean;
  levelTieBreakOrder?: string[];
}

const DEFAULT_LEVEL_TIE_BREAK = ['F', 'N5', 'N4', 'N3', 'N2', 'N1'];
const extendedPolicy = policy as SelectionPolicyExtended;

type Priority=readonly [application:number,level:number,commonRatio:number,newsRank:number];
/** Pedagogical priority reads tasks/objectives and source frequency, never cover presentation. */
export function lessonSelectionPriority(lesson:Lesson,objectives:ReadonlyMap<string,Objective>):Priority {
  const preferredDims = extendedPolicy.preferredObjectiveDimensions ?? [];
  const requiresRecall = extendedPolicy.preferredNextStepRequiresIndependentRecall ?? true;
  const levelOrder = extendedPolicy.levelTieBreakOrder ?? DEFAULT_LEVEL_TIE_BREAK;
  const independent=lesson.tasks.filter(task=>task.mode==='independent');
  const hasUse=independent.some(task=>preferredDims.includes(objectives.get(task.objectiveId)?.dimension??''));
  const hasBases=lesson.tasks.some(task=>objectives.get(task.objectiveId)?.prerequisites.some(edge=>edge.relation==='independent-recall'));
  const application=!lesson.review&&hasUse&&(!requiresRecall||hasBases);
  const level=lesson.reference.match(/^(F|N[1-5])(?:\.|\s|$)/u)?.[1];
  const levelIndex=level===undefined?-1:levelOrder.indexOf(level);
  const frequency=lesson.selectionFrequency;
  return [application?0:1,levelIndex<0?levelOrder.length:levelIndex,
    frequency&&frequency.sampleSize>0?-frequency.commonCount/frequency.sampleSize:0,
    frequency?.newsRankMedian??Infinity];
}
export function compareSelectionPriority(a:Priority,b:Priority):number {
  for(let i=0;i<a.length;i++)if(a[i]!==b[i])return a[i]<b[i]?-1:1;
  return 0;
}
