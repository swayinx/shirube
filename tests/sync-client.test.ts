import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IDBFactory, IDBKeyRange } from 'fake-indexeddb';
import { createProfile, readProfileState, saveProfileState } from '../src/learning/profile-store';
import { bindProfile, pendingEvents, readSyncBinding } from '../src/learning/profile-sync-store';
import { SyncNetworkError, synchronizeProfile, verifiedSyncIdentity } from '../src/learning/sync-client';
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
afterEach(()=>vi.useRealTimers());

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

  it('keeps pending events offline and reconciles a POST committed before its response was lost',async()=>{
    const server=remote(),client=await local([attempt('lost')]);
    server.setOffline(true);await expect(synchronizeProfile(client.profile.id,{fetcher:server.fetcher})).rejects.toThrow('offline');
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(2);
    server.setOffline(false);server.loseNextPost();
    await synchronizeProfile(client.profile.id,{fetcher:server.fetcher});
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(0);
    expect(server.bodies).toHaveLength(2);
    expect(server.rows).toHaveLength(2);
    expect((await readProfileState(client.profile.id)).session.attempts).toEqual(client.state.session.attempts);
  });

  it('waits between transient retries and stops at the configured retry limit',async()=>{
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    const client=await local([]);let calls=0;
    let start!:()=>void;
    const started=new Promise<void>(resolve=>{start=resolve;});
    const fetcher:typeof fetch=async(input)=>{
      if(String(input).includes('/me'))return Response.json({version:1,...identity});
      calls++;start();
      return new Response('{}',{status:503,headers:{'Content-Type':'application/json'}});
    };
    const run=synchronizeProfile(client.profile.id,{fetcher});
    const rejected=expect(run).rejects.toMatchObject({status:503});
    await started;
    await vi.advanceTimersByTimeAsync(0);expect(calls).toBe(1);
    await vi.advanceTimersByTimeAsync(249);expect(calls).toBe(1);
    await vi.advanceTimersByTimeAsync(1);expect(calls).toBe(2);
    await vi.advanceTimersByTimeAsync(749);expect(calls).toBe(2);
    await vi.advanceTimersByTimeAsync(1);expect(calls).toBe(3);
    await rejected;
  });

  it('times out a stuck sync request as a recognizable network failure',async()=>{
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});const client=await local([]);let signal:AbortSignal|undefined;
    let start!:()=>void;
    const started=new Promise<void>(resolve=>{start=resolve;});
    const fetcher:typeof fetch=async(input,init)=>{
      if(String(input).includes('/me'))return Response.json({version:1,...identity});
      signal=init?.signal as AbortSignal;start();
      return new Promise<Response>((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError'))));
    };
    const run=synchronizeProfile(client.profile.id,{fetcher});
    const rejected=expect(run).rejects.toBeInstanceOf(SyncNetworkError);
    await started;
    await vi.advanceTimersByTimeAsync(0);
    for(const elapsed of [12000,250,12000,750,12000])await vi.advanceTimersByTimeAsync(elapsed);
    await rejected;
    expect(signal?.aborted).toBe(true);
  });

  it('aborts without retrying and never retries auth or conflict responses',async()=>{
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});const client=await local([]);let calls=0;
    let start!:()=>void;
    const started=new Promise<void>(resolve=>{start=resolve;});
    const fetcher:typeof fetch=async(input,init)=>{
      if(String(input).includes('/me'))return Response.json({version:1,...identity});
      calls++;start();return new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError'))));
    };
    const controller=new AbortController(),run=synchronizeProfile(client.profile.id,{fetcher,signal:controller.signal});
    await started;
    await vi.advanceTimersByTimeAsync(0);controller.abort();
    await expect(run).rejects.toMatchObject({name:'AbortError'});expect(calls).toBe(1);
    for(const scenario of ['401','403','409','413','invalid-json','wrong-version'] as const){
      calls=0;
      const responseFetcher:typeof fetch=async(input)=>{
        if(String(input).includes('/me'))return Response.json({version:1,...identity});
        calls++;
        if(scenario==='invalid-json')return new Response('{',{headers:{'Content-Type':'application/json'}});
        if(scenario==='wrong-version')return Response.json({version:99,events:[],nextCursor:0,hasMore:false});
        return Response.json({error:'expected'},{status:Number(scenario)});
      };
      await expect(synchronizeProfile(client.profile.id,{fetcher:responseFetcher})).rejects.toThrow();
      expect(calls).toBe(1);
    }
  });

  it('bounds identity lookup before touching the outbox and accepts cancellation during backoff',async()=>{
    vi.useFakeTimers({toFake:['setTimeout','clearTimeout']});
    const client=await local([attempt('identity-pending')]);let calls=0;
    const fetcher:typeof fetch=async(_input,init)=>{
      calls++;
      return new Promise((_resolve,reject)=>init?.signal?.addEventListener('abort',()=>reject(new DOMException('Aborted','AbortError'))));
    };
    const run=synchronizeProfile(client.profile.id,{fetcher});
    const rejected=expect(run).rejects.toBeInstanceOf(SyncNetworkError);
    for(const elapsed of [12000,250,12000,750,12000])await vi.advanceTimersByTimeAsync(elapsed);
    await rejected;expect(calls).toBe(3);
    expect((await pendingEvents(client.profile.id,identity.ownerId)).count).toBe(2);
    expect((await readSyncBinding(client.profile.id))?.cursor).toBe(0);

    const controller=new AbortController();calls=0;
    const retrying=verifiedSyncIdentity(async()=>{calls++;throw new TypeError('offline');},controller.signal);
    const cancelled=expect(retrying).rejects.toMatchObject({name:'AbortError'});
    await vi.advanceTimersByTimeAsync(0);expect(calls).toBe(1);
    controller.abort();await cancelled;
    await vi.advanceTimersByTimeAsync(12000);expect(calls).toBe(1);
    expect(vi.getTimerCount()).toBe(0);
    await expect(verifiedSyncIdentity(fetcher,controller.signal)).rejects.toMatchObject({name:'AbortError'});
    expect(calls).toBe(1);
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
