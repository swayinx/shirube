import { describe,expect,it } from 'vitest';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { allQuestions,units } from '../src/learning/content';
import { decodeSnapshot,freshSession,freshSnapshot,validateUnits } from '../src/learning/engine';
import { convertTypedEdit,finalizeJapaneseInput,type PendingLatinBuffer } from '../src/learning/input-conversion';
import { inputModeFor,responseRows,responseSpecs,introducedStudyRoutes } from '../src/learning/study-contract';
import { exportBackup,importBackup } from '../src/learning/backup';

function typeRoman(text:string,mode:'hiragana'|'katakana') {
  let value='',pending:PendingLatinBuffer|undefined;
  for(const letter of text){
    const next=`${value}${letter}`;
    const result=convertTypedEdit(value,next,next.length,next.length,mode,'insertText',false,pending);
    value=result.value;pending=result.pendingLatin;
  }
  return {value,pending,final:finalizeJapaneseInput(value,mode,pending)};
}
const rehash=(payload:unknown)=>createHash('sha256').update(JSON.stringify(payload)).digest('hex');

describe('entrada de estudio',()=>{
  it('tiene contrato explícito para cada pregunta y ruta introducida fuera de requisitos de dominio',()=>{
    expect(Object.keys(responseSpecs).sort()).toEqual(allQuestions.map(q=>q.id).sort());
    expect(inputModeFor(freshSession(),'kana.0.0')).toBe('latin');
    expect(inputModeFor(freshSession(),'lex.lectura.1')).toBe('hiragana');
    expect(responseRows['kana-palabras.ie.1']??1).toBe(1);
    expect(responseRows['pedido.te.1']).toBe(3);
    expect(responseRows['aviso.sintesis.1']).toBe(3);
    expect(units[units.length-1]?.id).toBe('p1.kana-palabras');
    expect(units[units.length-1]?.family).toBe('Léxico en contexto');
    expect(units[units.length-1]?.requirements).toEqual([]);
    expect(introducedStudyRoutes).toEqual([{afterUnitId:'p1.kana',nextUnitId:'p1.kana-palabras'}]);
    expect(()=>validateUnits()).not.toThrow();
  });

  it('conserva el manifiesto y los datos del respaldo v2 anterior al metadato visual',async()=>{
    const prior=JSON.parse(readFileSync('output/playwright/learning-route-before-switch.json','utf8'));
    const imported=await importBackup(prior);
    expect(imported.events).toEqual(prior.payload.snapshot.events);
    expect(imported.session).toEqual(prior.payload.snapshot.session);
    expect(imported.resume).toEqual(prior.payload.snapshot.resume);
    const exported=await exportBackup(imported);
    expect(exported.payload.manifest).toEqual(prior.payload.manifest);
    expect(exported.payload.manifest.inputContract).toEqual(prior.payload.manifest.inputContract);
  });

  it('convierte secuencias romaji completas y finaliza solo el buffer pendiente',()=>{
    expect(typeRoman('mizu','hiragana').final).toBe('みず');
    expect(typeRoman('mizu','katakana').final).toBe('ミズ');
    expect(typeRoman('nihon','hiragana')).toMatchObject({value:'にほn',pending:{start:2,text:'n'},final:'にほん'});
    expect(typeRoman('nn','hiragana').final).toBe('ん');
    expect(typeRoman("n'",'hiragana').final).toBe('ん');
    expect(typeRoman('gakkou','hiragana').final).toBe('がっこう');
    expect(typeRoman('kya','hiragana').final).toBe('きゃ');
    const kata=typeRoman('nihon','katakana');
    const spaced=convertTypedEdit(kata.value,`${kata.value} `,kata.value.length+1,kata.value.length+1,'katakana','insertText',false,kata.pending);
    expect(spaced.value).toBe('ニホン ');
  });

  it('no reescribe texto previo al cambiar de modo; conserva edición, japonés pegado y pegados mixtos',()=>{
    const romanAfterModeChange=convertTypedEdit('mizu','mizua',5,5,'hiragana','insertText',false);
    expect(romanAfterModeChange.value).toBe('mizuあ');
    const japanesePaste=convertTypedEdit('','水ミズ',2,2,'hiragana','insertFromPaste',false);
    expect(japanesePaste.value).toBe('水ミズ');
    const mixedPaste=convertTypedEdit('','水mizu',6,6,'hiragana','insertFromPaste',false);
    expect(mixedPaste.value).toBe('水mizu');
    const romajiPaste=convertTypedEdit('','mizu',4,4,'hiragana','insertFromPaste',false);
    expect(romajiPaste.value).toBe('みず');
    const composed=convertTypedEdit('','水',1,1,'hiragana','insertText',true);
    expect(composed.value).toBe('水');
    const pending=typeRoman('nihon','hiragana').pending!;
    const moved=convertTypedEdit('にほn', 'aにほn', 1,1,'hiragana','insertText',false,pending);
    expect(moved).toMatchObject({value:'あにほn',pendingLatin:{start:3,text:'n'}});
    const followed=convertTypedEdit(moved.value,'あにほna',5,5,'hiragana','insertText',false,moved.pendingLatin);
    expect(followed.value).toBe('あにほな');
    const pastedBefore=convertTypedEdit('にほn','mizuにほn',4,4,'hiragana','insertFromPaste',false,pending);
    expect(pastedBefore).toMatchObject({value:'みずにほn',pendingLatin:{start:4,text:'n'}});
    const firstBefore=convertTypedEdit('にほn','mにほn',1,1,'hiragana','insertText',false,pending);
    expect(firstBefore).toMatchObject({value:'mにほん',pendingLatin:{start:0,text:'m'}});
    const secondBefore=convertTypedEdit(firstBefore.value,'miにほん',2,2,'hiragana','insertText',false,firstBefore.pendingLatin);
    expect(secondBefore.value).toBe('みにほん');
    const shiBefore=convertTypedEdit('にほn','shiにほn',3,3,'hiragana','insertText',false,pending);
    expect(shiBefore).toMatchObject({value:'しにほn',pendingLatin:{start:3,text:'n'}});
    const pendingKy=typeRoman('ky','hiragana');
    expect(pendingKy).toMatchObject({value:'ky',pending:{start:0,text:'ky'}});
    const backspace=convertTypedEdit('ky','k',1,1,'hiragana','deleteContentBackward',false,pendingKy.pending);
    expect(backspace.pendingLatin).toEqual({start:0,text:'k'});
    const completed=convertTypedEdit('k','ka',2,2,'hiragana','insertText',false,backspace.pendingLatin);
    expect(completed.value).toBe('か');
    const selected=convertTypedEdit('ky','my',1,1,'hiragana','insertText',false,pendingKy.pending);
    const selectedComplete=convertTypedEdit('my','mya',3,3,'hiragana','insertText',false,selected.pendingLatin);
    expect(selectedComplete.value).toBe('みゃ');
    const deleted=convertTypedEdit('xにほn','にほn',0,0,'hiragana','deleteContentBackward',false,{start:3,text:'n'});
    expect(deleted.pendingLatin).toEqual({start:2,text:'n'});
  });

  it('mantiene legacy v1 conocido al exportar y restaurar v2 sin perder sesión ni eventos',async()=>{
    const legacy=JSON.parse(readFileSync('output/playwright/repaso-pausado-fixture.json','utf8'));
    const migrated=await importBackup(legacy);
    expect(migrated.events).toHaveLength(7);
    expect(migrated.session).toMatchObject({unitId:'p1.kana',reviewQuestionId:'kana.1.2',response:'repaso sin enviar',inputMode:'latin'});
    expect(migrated.resume).toMatchObject({unitId:'p1.pedido',index:1,response:'水を二つお願いします。\ntexto aún sin enviar',helped:true,inputMode:'hiragana'});
    const exported=await exportBackup(migrated);
    expect(exported.version).toBe(2);
    expect(exported.payload.manifest.content).toHaveLength(6);
    expect(exported.payload.manifest.inputContract.version).toBe(1);
    expect(exported.payload.manifest.studyRoutes.version).toBe(1);
    const restored=await importBackup(JSON.parse(JSON.stringify(exported)));
    expect(restored.session).toEqual(migrated.session);
    expect(restored.resume).toEqual(migrated.resume);
    expect(restored.events).toEqual(migrated.events);

    for(const mode of ['hiragana','katakana'] as const){
      const response=mode==='hiragana'?'にほn':'ニホn';
      const pendingSnapshot={...migrated,session:{...migrated.session,unitId:'p1.kana-palabras',phase:'independent' as const,index:0,response,reviewQuestionId:null,inputMode:mode,pendingLatin:{start:2,text:'n'}}};
      const pendingBackup=await exportBackup(pendingSnapshot);
      const pendingRestored=await importBackup(JSON.parse(JSON.stringify(pendingBackup)));
      expect(pendingRestored.session).toEqual(pendingSnapshot.session);
    }

    const tampered=structuredClone(legacy);
    tampered.payload.snapshot.session.inputMode='latin';
    tampered.sha256=rehash(tampered.payload);
    await expect(importBackup(tampered)).rejects.toThrow('campos de entrada');
  });

  it('rechaza buffers de sesión inválidos incluso con hash de respaldo recalculado',async()=>{
    const snapshot=freshSnapshot();
    snapshot.session={...snapshot.session,unitId:'p1.kana-palabras',phase:'independent',response:'n',inputMode:'hiragana',pendingLatin:{start:9,text:'n'}};
    expect(()=>decodeSnapshot(snapshot)).toThrow('Buffer romaji pendiente inválido');
    const legacy=JSON.parse(readFileSync('output/playwright/repaso-pausado-fixture.json','utf8'));
    const valid=await importBackup(legacy),backup=await exportBackup(valid);
    backup.payload.snapshot.session={...backup.payload.snapshot.session,unitId:'p1.kana-palabras',phase:'independent',index:0,response:'n',reviewQuestionId:null,inputMode:'hiragana',pendingLatin:{start:9,text:'n'}};
    backup.sha256=rehash(backup.payload);
    await expect(importBackup(backup)).rejects.toThrow('Buffer romaji pendiente inválido');
  });

  it('restaura el buffer tras una recarga y combina la siguiente tecla sin finalizarlo por separado',()=>{
    const snapshot=freshSnapshot();
    snapshot.session={...snapshot.session,unitId:'p1.kana-palabras',phase:'independent',response:'にほn',inputMode:'hiragana',pendingLatin:{start:2,text:'n'}};
    const restored=decodeSnapshot(JSON.parse(JSON.stringify(snapshot))).session;
    expect(restored).toMatchObject({response:'にほn',inputMode:'hiragana',pendingLatin:{start:2,text:'n'}});
    const next=convertTypedEdit(restored.response,'にほna',5,5,'hiragana','insertText',false,restored.pendingLatin);
    expect(next).toMatchObject({value:'にほな',selectionStart:3,pendingLatin:undefined});
  });
});
