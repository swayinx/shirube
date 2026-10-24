import { beforeEach, describe, expect, it } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { createProfile, readProfileState, saveProfileState } from '../src/learning/profile-store';
import { bindProfile, pendingEvents, readSyncBinding } from '../src/learning/profile-sync-store';
import { synchronizeProfile } from '../src/learning/sync-client';
import { canonicalJson, limits, parseEventBatch, type LearningEvent } from '../worker/protocol';
import type { ReceivedEvent } from '../src/learning/sync-events';
import { lessons } from '../src/course/catalog-runtime';
import type { Attempt } from '../src/course/session';
import { reviewOverview } from '../src/course/reviews';

const identity = {ownerId:'a'.repeat(64),email:'qa@example.invalid'};
const at='2026-10-24T06:00:00.000Z';
const lesson=lessons.find(value=>value.id==='demo.vowels')!;
const task=lesson.tasks.find(value=>value.mode==='independent')!;
const attempt=(id:string,extra:Partial<Attempt>={}):Attempt=>({id,at,lessonId:lesson.id,taskId:task.id,itemId:task.itemId,
  objectiveId:task.objectiveId,kind:task.kind,mode:task.mode,answer:'a',outcome:'wrong',assisted:false,correction:false,round:0,opportunityId:id,...extra});
beforeEach(()=>{globalThis.indexedDB=new IDBFactory();globalThis.IDBKeyRange=IDBKeyRange;});

function remote() {
  const rows:ReceivedEvent[]=[],bodies:string[]=[],calls:string[]=[];
  let offline=false,losePost=false,invalidAck=false,ownerId=identity.ownerId,changeAfterMe=false;
  const fetcher:typeof fetch=async(input,init)=>{
    if(offline)throw new TypeError('offline');
    const request=new Request(new URL(String(input),'https://qa.invalid'),init);
    const url=new URL(request.url);calls.push(`${request.method} ${url.pathname}${url.search}`);
    if(url.pathname==='/api/v1/me'){
      const current=ownerId;if(changeAfterMe)ownerId='b'.repeat(64);
      return Response.json({version:1,...identity,ownerId:current});
    }
    if(request.headers.get(limits.ownerHeader)!==ownerId)return Response.json({error:'IDENTITY_CHANGED'},{status:403});
    if(request.method==='POST'){
      const body=await request.text();bodies.push(body);
      const events=parseEventBatch(JSON.parse(body));
      if(new TextEncoder().encode(body).byteLength>limits.maxBodyBytes)return Response.json({error:'BODY_TOO_LARGE'},{status:413});
      for(const event of events){const old=rows.find(row=>row.id===event.id);if(old&&canonicalJson({id:old.id,type:old.type,occurredAt:old.occurredAt,payload:old.payload})!==canonicalJson(event))return Response.json({error:'EVENT_ID_CONFLICT'},{status:409});}
      for(const event of events)if(!rows.some(row=>row.id===event.id))rows.push({...event,cursor:rows.length+1,receivedAt:at});
      if(losePost){losePost=false;throw new TypeError('response lost after commit');}
      return Response.json({version:1,acknowledgedIds:invalidAck?[]:events.map(event=>event.id)});
    }
    const after=Number(url.searchParams.get('after'));
    const remaining=rows.filter(row=>row.cursor>after),events=remaining.slice(0,limits.pageSize);
    return Response.json({version:1,events,nextCursor:events.at(-1)?.cursor??after,hasMore:remaining.length>limits.pageSize});
  };
  return {rows,bodies,calls,fetcher,setOffline:(value:boolean)=>{offline=value;},loseNextPost:()=>{losePost=true;},badAck:()=>{invalidAck=true;},setOwner:(id:string)=>{ownerId=id;},changeAccountAfterLookup:()=>{changeAfterMe=true;}};
}
async function local(events:Attempt[]) {
  const database=new IDBFactory();globalThis.indexedDB=database;
  const profile=await createProfile('QA');const initial=await bindProfile(profile.id,identity,{importExisting:false});
  const state=await saveProfileState({...initial,session:{...initial.session,attempts:events,completed:[lesson.id],answer:'kept draft'}},initial.revision);
  return {database,profile,state,select:()=>{globalThis.indexedDB=database;}};
}

describe('bounded authenticated delta synchronization',()=>{
  it('converges two independent offline clients without changing either raw prefix',async()=>{
    const server=remote(),a=await local([attempt('a')]),b=await local([attempt('b',{outcome:'correct'})]);
    a.select();await synchronizeProfile(a.profile.id,{fetcher:server.fetcher});
    b.select();await synchronizeProfile(b.profile.id,{fetcher:server.fetcher});
    a.select();const first=await synchronizeProfile(a.profile.id,{fetcher:server.fetcher});
    b.select();const second=await readProfileState(b.profile.id);
    expect(first.session.attempts.map(value=>value.id)).toEqual(['a','b']);
    expect(second.session.attempts.map(value=>value.id)).toEqual(['b','a']);
    expect(first.session.syncAttemptOrder).toEqual(second.session.syncAttemptOrder);
    expect(reviewOverview(first.session,{access:'preview',now:at})).toEqual(reviewOverview(second.session,{access:'preview',now:at}));
    expect(first.session.answer).toBe('kept draft');expect(second.session.answer).toBe('kept draft');
    expect(server.rows.filter(value=>value.type==='attempt')).toHaveLength(2);
  });

  it('keeps pending events on offline/lost response and confirms committed data on retry',async()=>{
    const server=remote(),client=await local([attempt('lost')]);
    server.setOffline(true);await expect(synchronizeProfile(client.profile.id,{fetcher:server.fetcher})).rejects.toThrow('offline');
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(2);
    server.setOffline(false);server.loseNextPost();
    await expect(synchronizeProfile(client.profile.id,{fetcher:server.fetcher})).rejects.toThrow('response lost');
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(2);
    expect((await readProfileState(client.profile.id)).session.attempts).toEqual(client.state.session.attempts);
    await synchronizeProfile(client.profile.id,{fetcher:server.fetcher});
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(0);
    expect(server.bodies).toHaveLength(1);
  });

  it('enforces both batch count and actual UTF8 body size while consuming paginated receipts',async()=>{
    const server=remote(),client=await local(Array.from({length:103},(_,index)=>attempt(`event-${index}`,{answer:'日'.repeat(12000)})));
    await synchronizeProfile(client.profile.id,{fetcher:server.fetcher});
    expect(server.bodies.length).toBeGreaterThanOrEqual(3);
    for(const body of server.bodies){expect(new TextEncoder().encode(body).byteLength).toBeLessThanOrEqual(limits.maxBodyBytes);expect((JSON.parse(body).events as LearningEvent[]).length).toBeLessThanOrEqual(limits.maxBatchEvents);}
    expect(Math.max(...server.bodies.map(body=>JSON.parse(body).events.length))).toBeLessThan(limits.maxBatchEvents);
    expect((await readProfileState(client.profile.id)).session.attempts).toHaveLength(103);
    expect((await readSyncBinding(client.profile.id))?.cursor).toBe(104);
    expect(server.calls.filter(value=>value.startsWith('GET /api/v1/events?after=100'))).toHaveLength(1);
  });

  it('does not accept missing acknowledgements or an account change mid-run',async()=>{
    const server=remote(),client=await local([attempt('unacknowledged')]);
    server.badAck();await expect(synchronizeProfile(client.profile.id,{fetcher:server.fetcher})).rejects.toThrow('acknowledgement');
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(2);
    const changed=remote();changed.changeAccountAfterLookup();
    await expect(synchronizeProfile(client.profile.id,{fetcher:changed.fetcher})).rejects.toMatchObject({status:403});
    expect(changed.rows).toHaveLength(0);
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(2);
  });
});
