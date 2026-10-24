import { limits, type LearningEvent } from '../../worker/protocol';
import { acknowledgeEvents, applyRemotePage, pendingEvents, readSyncBinding, type OutboxEntry, type SyncIdentity } from './profile-sync-store';
import { readProfileState, type ProfileState } from './profile-store';
import type { ReceivedEvent } from './sync-events';
import policy from './sync-policy.json';

type Fetcher = typeof fetch;
const ajaxHeaders = {'X-Requested-With':'XMLHttpRequest'};
export class SyncHttpError extends Error {
  constructor(readonly status: number, readonly code: string) { super(code); }
}
export class SyncNetworkError extends TypeError {
  constructor(message = 'Synchronization network request timed out') { super(message); }
}
const object = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value);
async function readJson(response: Response): Promise<Record<string, unknown>> {
  if (response.status === 401 || response.status === 403) throw new SyncHttpError(response.status, 'AUTH_REQUIRED_OR_CHANGED');
  if (!response.ok) {
    const error = await response.json().catch(() => undefined) as {error?:string} | undefined;
    throw new SyncHttpError(response.status, typeof error?.error === 'string' ? error.error : 'SYNC_UNAVAILABLE');
  }
  if (response.redirected || !response.headers.get('Content-Type')?.startsWith('application/json')) throw new SyncHttpError(401, 'LOGIN_REQUIRED');
  const value: unknown = await response.json();
  if (!object(value) || value.version !== limits.version) throw new TypeError('Unsupported synchronization response');
  return value;
}

async function requestJson(fetcher:Fetcher,url:string,init:RequestInit={},signal?:AbortSignal):Promise<Record<string,unknown>> {
  for (let attempt=0;;attempt++) {
    if (signal?.aborted) throw new DOMException('The operation was aborted','AbortError');
    const controller = new AbortController();
    const abort = () => controller.abort();
    signal?.addEventListener('abort',abort,{once:true});
    let timedOut = false;
    let response:Response|undefined;
    const timer = setTimeout(()=>{timedOut=true;controller.abort();},policy.requestTimeoutMs);
    try {
      response = await fetcher(url,
        {...init,credentials:'same-origin',cache:'no-store',redirect:'error',signal:controller.signal,headers:{...ajaxHeaders,...init.headers}});
      return await readJson(response);
    } catch (cause) {
      const cancelled = signal?.aborted || (cause instanceof DOMException && cause.name==='AbortError' && !timedOut);
      if (cancelled) throw new DOMException('The operation was aborted','AbortError');
      const transient = timedOut || (!response && cause instanceof TypeError) || (cause instanceof SyncHttpError && cause.status >= 500);
      const delay = policy.retryDelaysMs[attempt];
      if (!transient || delay === undefined) {
        if (timedOut) throw new SyncNetworkError();
        throw cause;
      }
      await new Promise<void>((resolve,reject)=>{
        const onAbort=()=>{clearTimeout(wait);reject(new DOMException('The operation was aborted','AbortError'));};
        const wait=setTimeout(()=>{signal?.removeEventListener('abort',onAbort);resolve();},delay);
        signal?.addEventListener('abort',onAbort,{once:true});
        if(signal?.aborted)onAbort();
      });
    } finally {
      clearTimeout(timer);
      signal?.removeEventListener('abort',abort);
    }
  }
}

export async function verifiedSyncIdentity(fetcher: Fetcher = fetch, signal?:AbortSignal): Promise<SyncIdentity> {
  const value = await requestJson(fetcher,'/api/v1/me',{},signal);
  if (typeof value.ownerId !== 'string' || !/^[a-f0-9]{64}$/u.test(value.ownerId) || typeof value.email !== 'string' || !value.email) throw new TypeError('Invalid authenticated identity response');
  return {ownerId:value.ownerId,email:value.email};
}

function boundedBatch(entries: OutboxEntry[]): {entries:OutboxEntry[];body:string} {
  const selected: OutboxEntry[] = [];
  let body = '';
  for (const entry of entries.slice(0,limits.maxBatchEvents)) {
    const next = JSON.stringify({version:limits.version,events:[...selected,entry].map(value=>value.event)});
    if (new TextEncoder().encode(next).byteLength > limits.maxBodyBytes) break;
    selected.push(entry); body = next;
  }
  if (!selected.length) throw new RangeError('El evento no cabe en el protocolo; conserva la copia local y revisa el conflicto.');
  return {entries:selected,body};
}

const running = new Map<string,Promise<ProfileState>>();
export type SyncOptions = { fetcher?: Fetcher; onProgress?: (pending:number)=>void; signal?:AbortSignal };
/** One in-flight run per tab/profile. Other tabs still use transactional CAS. */
export function synchronizeProfile(profileId: string, options: SyncOptions = {}): Promise<ProfileState> {
  const current = running.get(profileId);
  if (current) return current;
  const pending = synchronize(profileId,options).finally(()=>running.delete(profileId));
  running.set(profileId,pending);
  return pending;
}

async function synchronize(profileId: string, options: SyncOptions): Promise<ProfileState> {
  const fetcher = options.fetcher ?? fetch;
  const identity = await verifiedSyncIdentity(fetcher,options.signal);
  const binding = await readSyncBinding(profileId);
  if (!binding || binding.ownerId !== identity.ownerId) throw new SyncHttpError(403,'PROFILE_IDENTITY_MISMATCH');
  const headers = {...ajaxHeaders,[limits.ownerHeader]:identity.ownerId};
  const request = (url:string,init:RequestInit={}) => requestJson(fetcher,url,{...init,headers:{...headers,...init.headers}},options.signal);
  let state = await readProfileState(profileId);
  async function pull() {
    let after = (await readSyncBinding(profileId))!.cursor;
    for (;;) {
      const page = await request(`/api/v1/events?after=${after}`);
      if (!Array.isArray(page.events) || typeof page.hasMore !== 'boolean' || !Number.isSafeInteger(page.nextCursor)) throw new TypeError('Invalid delta page');
      const events = page.events as ReceivedEvent[], nextCursor = page.nextCursor as number;
      if (events.length > limits.pageSize || (page.hasMore && !events.length)) throw new TypeError('Invalid paginated delta');
      if (events.length) state = await applyRemotePage(profileId,identity.ownerId,after,events,nextCursor);
      else if (nextCursor !== after) throw new TypeError('Empty delta moved the cursor');
      after = nextCursor;
      if (!page.hasMore) return;
    }
  }
  // A previous POST may have committed even when its response was lost.
  await pull();
  for (;;) {
    const pending = await pendingEvents(profileId,identity.ownerId);
    options.onProgress?.(pending.count);
    if (!pending.count) break;
    const batch = boundedBatch(pending.entries);
    const result = await request('/api/v1/events',{method:'POST',headers:{'Content-Type':'application/json'},body:batch.body});
    const ids = batch.entries.map(entry=>entry.event.id);
    if (!Array.isArray(result.acknowledgedIds) || result.acknowledgedIds.length !== ids.length ||
        new Set(result.acknowledgedIds).size !== ids.length || !result.acknowledgedIds.every(id=>typeof id==='string'&&ids.includes(id))) throw new TypeError('Invalid event acknowledgement');
    await acknowledgeEvents(profileId,identity.ownerId,batch.entries);
  }
  await pull();
  options.onProgress?.(0);
  return state;
}

export type { LearningEvent };
