import {useEffect,useState} from 'react';
import {didacticUnits,loadUnitRequirements} from '../src/course/catalog-runtime';
import {evidenceForUnit} from '../src/course/evidence';
import {modalityLabels} from '../src/course/labels';
import type {Session} from '../src/course/session';
import EvidenceSummary from './evidence-summary';

export function UnitEvidence({unitId,session}:{unitId:string;session:Session}){
  const unit=didacticUnits.find(unit=>unit.id===unitId);
  if(!unit)throw new RangeError(`Unknown didactic unit: ${unitId}`);
  const [requirements,setRequirements]=useState<Awaited<ReturnType<typeof loadUnitRequirements>>|null>(null);
  const [error,setError]=useState(false);
  useEffect(()=>{let active=true;setRequirements(null);setError(false);void loadUnitRequirements(unitId).then(value=>{if(active)setRequirements(value);}).catch(()=>{if(active)setError(true);});return()=>{active=false;};},[unitId]);
  if(error)return <p role="alert">No se pudo cargar el detalle de modalidades de esta unidad.</p>;
  if(!requirements)return <p role="status">Cargando modalidades de la unidad…</p>;
  const evidence=evidenceForUnit(unitId,session,requirements);
  return <><EvidenceSummary rows={evidence.rows} label={`Evidencia observada: ${unit.title}`}/><details className="evidence-method"><summary>Modalidades aún no evaluadas en esta unidad</summary><ul>{evidence.notEvaluated.map(({modality,basis},index)=><li key={`${modality}:${index}`}><strong>{modalityLabels[modality]}:</strong> {basis}</li>)}</ul></details></>;
}
export default UnitEvidence;
