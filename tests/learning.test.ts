import { describe, it, expect, beforeEach, vi } from 'vitest';
import 'fake-indexeddb/auto';
import { IDBFactory } from 'fake-indexeddb';
import { allQuestions, units, media } from '../src/learning/content';
import { appendAttempt, assess, decodeSnapshot, dueReviews, freshSnapshot, makeAttempt, memoryFrom, mergeBackup, validateUnits } from '../src/learning/engine';
import { load, save, readRaw } from '../src/learning/store';
import { exportBackup, importBackup } from '../src/learning/backup';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
const now=new Date('2026-10-11T12:00:00Z');
function independent() {const s=freshSnapshot();s.session.phase='independent';return s;}
describe('evaluación y evidencia',()=>{
  it('acepta variantes sin perder cantidad, bebida o partículas',()=>{
    expect(assess('pedido.te.1',' お茶を二つください。 ')).toBe('correct');
    expect(assess('pedido.te.1','お茶を一つください')).toBe('incorrect');
    expect(assess('pedido.te.1','水を二つください')).toBe('incorrect');
    expect(assess('pedido.te.1','お茶を二杯いただけますか')).toBe('pending');
    expect(assess('pedido.te.1','お茶を二つくださいません')).toBe('pending');
    expect(assess('aviso.sintesis.1','hasta el viernes')).toBe('pending');
    expect(()=>assess('kana.0.2',' ')).toThrow();
    expect(assess('lex.lectura.1','みす')).toBe('incorrect');
    expect(assess('lex.lectura.1','みず')).toBe('correct');
  });
  it('excluye guía, ayuda, corrección inmediata y ambigüedad de memoria',()=>{
    const s=independent();s.session.helped=true;
    const helped=makeAttempt(s,'kana.0.2','u',false,now);
    expect(helped.independent).toBe(false);expect(memoryFrom([helped])).toEqual([]);
    s.session.helped=false;s.session.phase='guided';expect(makeAttempt(s,'kana.0.2','u',false,now).assisted).toBe(true);
    s.session.phase='independent';const first=makeAttempt(s,'kana.0.2','x',false,now);s.events.push(first);
    const correction=makeAttempt(s,'kana.0.2','u',false,now);expect(correction.correction).toBe(true);
    const pending=makeAttempt(s,'pedido.te.1','自由な答え',false,now);
    expect(memoryFrom([pending])).toEqual([]);
    expect(dueReviews([first],now)).toHaveLength(1);
    s.events.push(makeAttempt(s,'lex.sentido.1','agua',false,now));
    expect(makeAttempt(s,'kana.0.2','u',false,now).independent).toBe(true);
  });
  it('programa con fechas reales, no duplica eventos ni llama repaso a adquisición',()=>{
    const s=independent(), e=makeAttempt(s,'kana.0.2','u',false,now);
    expect(memoryFrom([e,e])).toHaveLength(1);
    expect(memoryFrom([e])[0].due).toBe('2026-10-12T12:00:00.000Z');
    s.events=[e];const later=new Date('2026-10-12T12:00:00Z');
    const acquisition=makeAttempt(s,'kana.1.2','u',false,later);expect(memoryFrom([e,acquisition])[0].due).toBe('2026-10-12T12:00:00.000Z');
    s.session.reviewQuestionId='kana.1.2';const review=makeAttempt(s,'kana.1.2','u',false,later);
    expect(memoryFrom([e,review])[0].due).toBe('2026-10-15T12:00:00.000Z');
    expect(makeAttempt(s,'kana.0.2','u',false,new Date('2026-10-10')).independent).toBe(false);
  });
  it('conserva intentos con reloj dudoso, sin actualizar memoria ni perder compatibilidad',async()=>{
    const s=independent();
    const first=makeAttempt(s,'kana.0.2','u',false,now);s.events=[first];
    const before=memoryFrom(s.events);
    const doubtful=makeAttempt(s,'lex.sentido.1','agua',false,new Date('2026-10-10T12:00:00Z'));
    expect(doubtful.clockDoubt).toBe(true);expect(doubtful.independent).toBe(false);
    const recorded=appendAttempt(s,doubtful);
    expect(recorded.events).toHaveLength(2);expect(recorded.session.feedback?.text).toContain('hora dudosa');
    expect(memoryFrom(recorded.events)).toEqual(before);
    const stillDoubtful=makeAttempt(recorded,'lex.lectura.1','みず',false,new Date('2026-10-10T15:00:00Z'));
    expect(stillDoubtful.clockDoubt).toBe(true);
    expect(makeAttempt(recorded,'lex.lectura.1','みず',false,new Date('2026-10-12T12:00:00Z')).clockDoubt).toBeUndefined();
    expect(await importBackup(await exportBackup(recorded))).toEqual(recorded);
    expect(decodeSnapshot(s)).toEqual(s); // v1 anterior no necesita nuevo campo.
    expect(()=>decodeSnapshot({...recorded,events:[first,{...doubtful,independent:true}]})).toThrow();
    expect(()=>makeAttempt(s,'kana.0.2','u',false,new Date('invalid'))).toThrow();
  });
  it('el mismo repaso funciona para todas las familias cerradas; la síntesis sigue pendiente',()=>{
    for(const q of [allQuestions[0],...['lex.lectura.1','pedido.agua.1','escucha.a.1','aviso.fecha.1','aviso.sintesis.1'].map(id=>allQuestions.find(q=>q.id===id)!)]){
      const s=independent();s.session.played=true;const first=makeAttempt(s,q.id,q.answers[0],false,now);s.events=[first];s.session.reviewQuestionId=q.id;
      const reviewed=makeAttempt(s,q.id,q.answers[0],false,new Date('2026-10-12T12:00:00Z'));
      const memories=memoryFrom([first,reviewed]);
      if(q.id.includes('sintesis'))expect(memories).toEqual([]);else expect(memories[0].due).toBe('2026-10-15T12:00:00.000Z');
    }
  });
  it('un fallo reinicia los intervalos y un repaso posterior empieza en un día',()=>{
    const s=independent();const failure=makeAttempt(s,'kana.0.2','x',false,now);s.events=[failure];s.session.reviewQuestionId='kana.1.2';
    const review=makeAttempt(s,'kana.1.2','u',false,new Date('2026-10-12T12:00:00Z'));
    expect(memoryFrom([failure,review])[0].due).toBe('2026-10-13T12:00:00.000Z');
  });
  it('exige audio reproducido y no confunde desconocimiento con acierto',()=>{
    const s=independent();expect(()=>makeAttempt(s,'escucha.a.1','dos tés')).toThrow('Reproduce');
    expect(()=>makeAttempt(s,'escucha.a.1','',true,now)).toThrow('Reproduce');
    s.session.played=true;const unknown=makeAttempt(s,'escucha.a.1','',true,now);
    expect(unknown.outcome).toBe('unknown');
    // Política v1: desconocimiento sin ayuda es fallo de recuperación, no acierto.
    expect(memoryFrom([unknown])[0]).toMatchObject({step:-1,due:now.toISOString()});
    s.session.helped=true;expect(memoryFrom([makeAttempt(s,'escucha.a.1','',true,now)])).toEqual([]);s.session.helped=false;
    s.session.played=true;expect(makeAttempt(s,'escucha.a.1','dos tés',false,now).outcome).toBe('correct');
  });
  it('valida referencias, ciclos, IDs y estado de revisión',()=>{
    validateUnits();const ids=new Set<string>();
    for(const filename of readdirSync('src/generated/chapters')){const c=JSON.parse(readFileSync(`src/generated/chapters/${filename}`,'utf8'));ids.add(c.id);c.subtopics.forEach((id:string)=>ids.add(id));}
    for(const u of units){expect(u.provenance).toBeTruthy();expect(u.license).toBeTruthy();for(const id of u.references)expect(ids.has(id),id).toBe(true);}
    expect(new Set(allQuestions.map(q=>q.id)).size).toBe(allQuestions.length);
    expect(()=>validateUnits([...units,units[0]])).toThrow();
    const cycle=structuredClone(units);cycle[0].requirements=[cycle[1].questions[0].objective];cycle[1].requirements=[cycle[0].questions[0].objective];expect(()=>validateUnits(cycle)).toThrow('Ciclo');
    for(const m of media){const b=readFileSync(`public${m.url}`);expect(createHash('sha256').update(b).digest('hex')).toBe(m.sha256);expect(b.subarray(0,4).toString()).toBe('RIFF');expect(m.review).toBeNull();expect(m.license).toBeTruthy();}
  });
});
describe('persistencia y respaldos',()=>{
  beforeEach(()=>{vi.stubGlobal('indexedDB',new IDBFactory());});
  it('guarda cursor, respuesta, ayuda e intento en una transacción; detecta conflicto',async()=>{
    let s=await save(independent(),0);s.session.response='u';s.session.helped=true;
    s=appendAttempt(s,makeAttempt(s,'kana.0.2','u',false,now));
    const committed=await save(s,s.revision);expect(await load()).toEqual(committed);
    await expect(save(s,s.revision)).rejects.toThrow('Otra pestaña');expect(await load()).toEqual(committed);
  });
  it('un fallo al escribir conserva el último estado confirmado',async()=>{
    const saved=await save(independent(),0);
    const spy=vi.spyOn(IDBObjectStore.prototype,'put').mockImplementation(()=>{throw new DOMException('Sin espacio','QuotaExceededError');});
    await expect(save({...saved,theme:'tinta'},saved.revision)).rejects.toThrow('Sin espacio');spy.mockRestore();expect(await load()).toEqual(saved);
  });
  it('no sobrescribe datos corruptos, permite rescate y rechaza referencias huérfanas',async()=>{
    await save(independent(),0);
    const db=await new Promise<IDBDatabase>(resolve=>{const r=indexedDB.open('shirube-local-p1',1);r.onsuccess=()=>resolve(r.result);});
    await new Promise<void>(resolve=>{const t=db.transaction('state','readwrite');t.objectStore('state').put({broken:true},'pilot');t.oncomplete=()=>resolve();});db.close();
    await expect(load()).rejects.toThrow();await expect(save(independent(),0)).rejects.toThrow();expect(await readRaw()).toEqual({broken:true});
    const s=independent();s.events=[makeAttempt(s,'kana.0.2','u',false,now)];s.events[0].questionId='huérfano';expect(()=>decodeSnapshot(s)).toThrow();
  });
  it('exporta con hashes; restaura dos veces sin duplicar ni mezclar personas',async()=>{
    let s=independent();s=appendAttempt(s,makeAttempt(s,'kana.0.2','u',false,now));
    const b=await exportBackup(s), imported=await importBackup(JSON.parse(JSON.stringify(b)));
    expect(()=>mergeBackup(freshSnapshot(),imported)).toThrow('otro perfil');
    const merged=mergeBackup(mergeBackup(freshSnapshot(),imported,true),imported);expect(merged.events).toEqual(s.events);
    expect(()=>mergeBackup({...s,profileId:'otra-persona'},imported)).toThrow('otro perfil');
    b.payload.snapshot.theme='tinta';await expect(importBackup(b)).rejects.toThrow('hash');
  });
  it('conserva el orden local en timestamps iguales y rechaza ramas divergentes',()=>{
    const s=independent();
    const first=makeAttempt(s,'kana.0.2','u',false,now,'ffffffff-0000-0000-0000-000000000001');s.events=[first];
    const second=makeAttempt(s,'lex.sentido.1','agua',false,now,'00000000-0000-0000-0000-000000000002');
    const longer={...s,events:[first,second]};
    expect(mergeBackup(s,longer).events).toEqual([first,second]);
    expect(mergeBackup(longer,s).events).toEqual([first,second]);
    const acquisition=first;
    const reviewState={...s,events:[acquisition,second],session:{...s.session,reviewQuestionId:'kana.1.2'}};
    const recovered=makeAttempt(reviewState,'kana.1.2','u',false,now,'00000000-0000-0000-0000-000000000004');
    expect(memoryFrom([...reviewState.events,recovered]).find(m=>m.objective===first.objective)?.due).toBe('2026-10-14T12:00:00.000Z');
    const branch=makeAttempt(s,'lex.lectura.1','みず',false,now,'11111111-0000-0000-0000-000000000003');
    expect(()=>mergeBackup(longer,{...s,events:[first,branch]})).toThrow('divergen');
  });
});
