export const APACK_MAGIC = [0x41, 0x50, 0x43, 0x4b] as const; // ASCII "APCK"
export const APACK_HEADER_BYTES = 12;
export const APACK_VERSION = 1;
export const APACK_CODEC_OPUS = 1;
export const APACK_CODEC_AAC = 2;

export const APACK_DB_NAME = 'shirube_audio_packs_v1';
export const APACK_DB_VERSION = 1;
export const APACK_PACKS_STORE = 'packs';
export const APACK_META_STORE = 'pack_meta';
export const MAX_RAM_PACKS = 4;

export type ApackCodec = 'opus' | 'aac';
export type ApackCodecCode = typeof APACK_CODEC_OPUS | typeof APACK_CODEC_AAC;

export const APACK_MIME_BY_CODEC: Readonly<Record<ApackCodec, string>> = {
  opus: 'audio/ogg; codecs="opus"',
  aac: 'audio/mp4'
};

export interface ApackIndexEntry {
  id: string;
  offset: number;
  length: number;
}

export interface ParsedApackArchive {
  version: typeof APACK_VERSION;
  codec: ApackCodec;
  codecCode: ApackCodecCode;
  mimeType: string;
  indexByteLength: number;
  payloadStart: number;
  payloadBytes: Uint8Array;
  entries: Map<string, ApackIndexEntry>;
}

export interface StoredApackMeta {
  packId: string;
  stage: string;
  codec: ApackCodec;
  sha256: string;
  bytes: number;
  updatedAt: number;
}

export interface StoredApackRecord {
  packId: string;
  codec: ApackCodec;
  sha256: string;
  buffer: ArrayBuffer;
  bytes: number;
  updatedAt: number;
}

export interface LoadedApackPack {
  packId: string;
  url: string;
  sha256: string;
  stage: string;
  archive: ParsedApackArchive;
  rawBuffer: ArrayBuffer;
}

export type DecodedApackEntry =
  | { kind: 'audio-buffer'; name: string; codec: ApackCodec; mimeType: string; buffer: AudioBuffer }
  | { kind: 'blob'; name: string; codec: ApackCodec; mimeType: string; blob: Blob };

export interface UrlObjectApi {
  createObjectURL(blob: Blob): string;
  revokeObjectURL(url: string): void;
}

export interface LoadApackOptions {
  packId?: string;
  sha256?: string;
  stage?: string;
}

export interface AudioApackCacheOptions {
  /** AudioContext instance or lazy factory. Pass `null` to force Blob fallback. */
  audioContext?: AudioContext | (() => AudioContext | null) | null;
  /** Custom fetch implementation (defaults to `globalThis.fetch`). */
  fetchFn?: typeof fetch;
  /** Maximum number of packs kept in RAM LRU (defaults to `MAX_RAM_PACKS = 4`). */
  maxRamPacks?: number;
  /** Custom ObjectURL API (defaults to `globalThis.URL`). */
  urlObjectApi?: UrlObjectApi;
  /** Custom SHA-256 hex digest helper (defaults to Web Crypto `crypto.subtle`). */
  sha256Fn?: (buffer: ArrayBuffer) => Promise<string | null>;
  /** Whether to read/write packs in IndexedDB (defaults to `true`). */
  persistToIdb?: boolean;
}

const utf8Decoder = new TextDecoder('utf-8', { fatal: true });
const utf8Encoder = new TextEncoder();

function codecFromCode(code: number): ApackCodec | null {
  if (code === APACK_CODEC_OPUS) return 'opus';
  if (code === APACK_CODEC_AAC) return 'aac';
  return null;
}

function codeFromCodec(codec: ApackCodec): ApackCodecCode {
  return codec === 'opus' ? APACK_CODEC_OPUS : APACK_CODEC_AAC;
}

/**
 * Parses a binary `.apack` v1 archive:
 * - Bytes `0..3`: ASCII `"APCK"`
 * - Bytes `4..5`: uint16 LE version (`1`)
 * - Bytes `6..7`: uint16 LE codec (`1` = opus ogg, `2` = aac mp4)
 * - Bytes `8..11`: uint32 LE `indexByteLength`
 * - Bytes `12..12+indexByteLength`: UTF-8 JSON array of `[entryId, byteOffset, byteLength]`
 * - Remainder: concatenated raw clip bytes with zero padding
 */
export function parseApackArchive(buffer: ArrayBuffer): ParsedApackArchive {
  if (!(buffer instanceof ArrayBuffer)) {
    throw new TypeError('Expected an ArrayBuffer for parseApackArchive');
  }
  if (buffer.byteLength < APACK_HEADER_BYTES) {
    throw new Error(
      `Invalid .apack archive: buffer too short (${buffer.byteLength} bytes, minimum ${APACK_HEADER_BYTES})`
    );
  }

  const bytes = new Uint8Array(buffer);
  for (let i = 0; i < APACK_MAGIC.length; i++) {
    if (bytes[i] !== APACK_MAGIC[i]) {
      throw new Error('Invalid .apack archive: bad magic header (expected "APCK")');
    }
  }

  const view = new DataView(buffer);
  const version = view.getUint16(4, true);
  if (version !== APACK_VERSION) {
    throw new Error(`Unsupported .apack version: ${version} (expected ${APACK_VERSION})`);
  }

  const codecCode = view.getUint16(6, true);
  const codec = codecFromCode(codecCode);
  if (!codec) {
    throw new Error(`Unknown .apack codec code: ${codecCode} (expected 1 or 2)`);
  }

  const indexByteLength = view.getUint32(8, true);
  const payloadStart = APACK_HEADER_BYTES + indexByteLength;
  if (indexByteLength === 0 || payloadStart > buffer.byteLength) {
    throw new Error(
      `Invalid .apack indexByteLength ${indexByteLength} for buffer of ${buffer.byteLength} bytes`
    );
  }

  let parsedIndex: unknown;
  try {
    const jsonText = utf8Decoder.decode(bytes.subarray(APACK_HEADER_BYTES, payloadStart));
    parsedIndex = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Invalid .apack JSON index: ${err instanceof Error ? err.message : String(err)}`
    );
  }

  if (!Array.isArray(parsedIndex)) {
    throw new Error('Invalid .apack JSON index: expected an array of [entryId, offset, length] tuples');
  }

  const payloadLength = buffer.byteLength - payloadStart;
  const entries = new Map<string, ApackIndexEntry>();

  for (let i = 0; i < parsedIndex.length; i++) {
    const tuple = parsedIndex[i];
    if (!Array.isArray(tuple) || tuple.length !== 3) {
      throw new Error(`Invalid .apack index entry at position ${i}: expected 3-tuple`);
    }
    const [entryId, byteOffset, byteLength] = tuple as [unknown, unknown, unknown];
    if (typeof entryId !== 'string' || entryId.length === 0) {
      throw new Error(`Invalid .apack entryId at position ${i}: expected non-empty string`);
    }
    if (
      typeof byteOffset !== 'number' ||
      !Number.isSafeInteger(byteOffset) ||
      byteOffset < 0
    ) {
      throw new Error(`Invalid .apack byteOffset for "${entryId}"`);
    }
    if (
      typeof byteLength !== 'number' ||
      !Number.isSafeInteger(byteLength) ||
      byteLength < 0
    ) {
      throw new Error(`Invalid .apack byteLength for "${entryId}"`);
    }
    if (byteOffset > payloadLength || byteLength > payloadLength - byteOffset) {
      throw new Error(
        `Truncated .apack entry "${entryId}": range [${byteOffset}, ${byteOffset + byteLength}) exceeds payload (${payloadLength} bytes)`
      );
    }
    if (entries.has(entryId)) {
      throw new Error(`Duplicate .apack entryId "${entryId}"`);
    }
    entries.set(entryId, { id: entryId, offset: byteOffset, length: byteLength });
  }

  return {
    version: APACK_VERSION,
    codec,
    codecCode: codeFromCodec(codec),
    mimeType: APACK_MIME_BY_CODEC[codec],
    indexByteLength,
    payloadStart,
    payloadBytes: bytes.subarray(payloadStart),
    entries
  };
}

/** Packs raw clip bytes into a binary `.apack` v1 `ArrayBuffer`. */
export function buildApackArchive(
  codec: ApackCodec,
  clips: ReadonlyArray<{ id: string; bytes: Uint8Array }>
): ArrayBuffer {
  const indexTuples: Array<[string, number, number]> = [];
  const seen = new Set<string>();
  let payloadTotal = 0;

  for (const clip of clips) {
    if (!clip.id) {
      throw new Error('buildApackArchive: clip id must be non-empty');
    }
    if (seen.has(clip.id)) {
      throw new Error(`buildApackArchive: duplicate clip id "${clip.id}"`);
    }
    seen.add(clip.id);
    indexTuples.push([clip.id, payloadTotal, clip.bytes.byteLength]);
    payloadTotal += clip.bytes.byteLength;
  }

  const indexBytes = utf8Encoder.encode(JSON.stringify(indexTuples));
  const totalBytes = APACK_HEADER_BYTES + indexBytes.byteLength + payloadTotal;
  const output = new ArrayBuffer(totalBytes);
  const outBytes = new Uint8Array(output);
  const view = new DataView(output);

  for (let i = 0; i < APACK_MAGIC.length; i++) {
    outBytes[i] = APACK_MAGIC[i];
  }
  view.setUint16(4, APACK_VERSION, true);
  view.setUint16(6, codeFromCodec(codec), true);
  view.setUint32(8, indexBytes.byteLength, true);

  outBytes.set(indexBytes, APACK_HEADER_BYTES);

  let writeOffset = APACK_HEADER_BYTES + indexBytes.byteLength;
  for (const clip of clips) {
    outBytes.set(clip.bytes, writeOffset);
    writeOffset += clip.bytes.byteLength;
  }

  return output;
}

export async function computeSha256Hex(buffer: ArrayBuffer): Promise<string | null> {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle || typeof subtle.digest !== 'function') {
    return null;
  }
  const digest = await subtle.digest('SHA-256', buffer);
  const bytes = new Uint8Array(digest);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function normalizeSha256(value?: string | null): string {
  return (value ?? '').trim().toLowerCase();
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('IndexedDB request failed'));
  });
}

function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('IndexedDB transaction failed'));
    tx.onabort = () => reject(tx.error ?? new Error('IndexedDB transaction aborted'));
  });
}

let cachedDbFactory: IDBFactory | undefined;
let cachedDbPromise: Promise<IDBDatabase | null> | null = null;

export function resetApackDbForTests(): void {
  const prevPromise = cachedDbPromise;
  cachedDbPromise = null;
  cachedDbFactory = undefined;
  if (prevPromise) {
    void prevPromise.then((db) => {
      try {
        db?.close();
      } catch (_err) {
        // ignore
      }
    });
  }
}

export function openApackDatabase(): Promise<IDBDatabase | null> {
  const factory = globalThis.indexedDB;
  if (!factory || typeof factory.open !== 'function') {
    return Promise.resolve(null);
  }
  if (cachedDbPromise && cachedDbFactory === factory) {
    return cachedDbPromise;
  }
  cachedDbFactory = factory;
  const openPromise = new Promise<IDBDatabase | null>((resolve) => {
    let request: IDBOpenDBRequest;
    try {
      request = factory.open(APACK_DB_NAME, APACK_DB_VERSION);
    } catch {
      resolve(null);
      return;
    }
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(APACK_PACKS_STORE)) {
        db.createObjectStore(APACK_PACKS_STORE, { keyPath: 'packId' });
      }
      if (!db.objectStoreNames.contains(APACK_META_STORE)) {
        db.createObjectStore(APACK_META_STORE, { keyPath: 'packId' });
      }
    };
    request.onsuccess = () => {
      const db = request.result;
      db.onversionchange = () => {
        try {
          db.close();
        } catch (_err) {
          // ignore
        }
        if (cachedDbPromise === openPromise) {
          cachedDbPromise = null;
        }
      };
      resolve(db);
    };
    request.onerror = () => {
      if (cachedDbPromise === openPromise) {
        cachedDbPromise = null;
      }
      resolve(null);
    };
    request.onblocked = () => {
      if (cachedDbPromise === openPromise) {
        cachedDbPromise = null;
      }
      resolve(null);
    };
  });
  cachedDbPromise = openPromise;
  return openPromise;
}

export async function putStoredApackPack(input: {
  packId: string;
  stage: string;
  codec: ApackCodec;
  sha256: string;
  buffer: ArrayBuffer;
  updatedAt?: number;
}): Promise<boolean> {
  const db = await openApackDatabase();
  if (!db) return false;
  const updatedAt = input.updatedAt ?? Date.now();
  const normalizedSha = normalizeSha256(input.sha256);
  const bytes = input.buffer.byteLength;
  const record: StoredApackRecord = {
    packId: input.packId,
    codec: input.codec,
    sha256: normalizedSha,
    buffer: input.buffer,
    bytes,
    updatedAt
  };
  const meta: StoredApackMeta = {
    packId: input.packId,
    stage: input.stage,
    codec: input.codec,
    sha256: normalizedSha,
    bytes,
    updatedAt
  };
  const tx = db.transaction([APACK_PACKS_STORE, APACK_META_STORE], 'readwrite');
  tx.objectStore(APACK_PACKS_STORE).put(record);
  tx.objectStore(APACK_META_STORE).put(meta);
  await transactionDone(tx);
  return true;
}

export async function getStoredApackPack(packId: string): Promise<StoredApackRecord | null> {
  const db = await openApackDatabase();
  if (!db) return null;
  const tx = db.transaction([APACK_PACKS_STORE], 'readonly');
  const result = await requestToPromise<StoredApackRecord | undefined>(
    tx.objectStore(APACK_PACKS_STORE).get(packId)
  );
  return result ?? null;
}

export async function getStoredApackMeta(packId: string): Promise<StoredApackMeta | null> {
  const db = await openApackDatabase();
  if (!db) return null;
  const tx = db.transaction([APACK_META_STORE], 'readonly');
  const result = await requestToPromise<StoredApackMeta | undefined>(
    tx.objectStore(APACK_META_STORE).get(packId)
  );
  return result ?? null;
}

export async function listStoredApackMeta(): Promise<StoredApackMeta[]> {
  const db = await openApackDatabase();
  if (!db) return [];
  const tx = db.transaction([APACK_META_STORE], 'readonly');
  const result = await requestToPromise<StoredApackMeta[]>(
    tx.objectStore(APACK_META_STORE).getAll()
  );
  return Array.isArray(result) ? result : [];
}

export async function deleteStoredApackPack(packId: string): Promise<boolean> {
  const db = await openApackDatabase();
  if (!db) return false;
  const tx = db.transaction([APACK_PACKS_STORE, APACK_META_STORE], 'readwrite');
  tx.objectStore(APACK_PACKS_STORE).delete(packId);
  tx.objectStore(APACK_META_STORE).delete(packId);
  await transactionDone(tx);
  return true;
}

export async function clearStoredApackPacks(): Promise<boolean> {
  const db = await openApackDatabase();
  if (!db) return false;
  const tx = db.transaction([APACK_PACKS_STORE, APACK_META_STORE], 'readwrite');
  tx.objectStore(APACK_PACKS_STORE).clear();
  tx.objectStore(APACK_META_STORE).clear();
  await transactionDone(tx);
  return true;
}

interface RamPackNode {
  pack: LoadedApackPack;
  decodedBuffers: Map<string, AudioBuffer>;
  blobUrls: Map<string, string>;
  inflightDecodes: Map<string, Promise<DecodedApackEntry>>;
}

function resolveDefaultAudioContext(): AudioContext | null {
  const globalScope = globalThis as unknown as {
    AudioContext?: new () => AudioContext;
    webkitAudioContext?: new () => AudioContext;
  };
  const Ctor = globalScope.AudioContext ?? globalScope.webkitAudioContext;
  if (typeof Ctor !== 'function') {
    return null;
  }
  return new Ctor();
}

/**
 * Loader and cache for `.apack` binary audio bundles:
 * - Bounded RAM LRU cache (default `MAX_RAM_PACKS = 4`) to prevent mobile OOM.
 * - Persistent IndexedDB backing store (`shirube_audio_packs_v1`).
 * - Revokes any tracked `Blob` URLs when evicting or clearing packs from RAM.
 * - Deduplicates concurrent network loads (`inflightPacks`).
 * - Always passes `.slice().buffer` to `decodeAudioData` to avoid detaching cached buffers.
 */
export class AudioApackCache {
  private readonly ramPacks = new Map<string, RamPackNode>();
  private readonly inflightPacks = new Map<string, Promise<RamPackNode>>();

  private readonly audioContextOption:
    | AudioContext
    | (() => AudioContext | null)
    | null
    | undefined;
  private readonly fetchFn: typeof fetch;
  private readonly maxRamPacks: number;
  private readonly urlObjectApi: UrlObjectApi | null;
  private readonly sha256Fn: (buffer: ArrayBuffer) => Promise<string | null>;
  private readonly persistToIdb: boolean;

  constructor(options: AudioApackCacheOptions = {}) {
    this.audioContextOption = options.audioContext;
    this.fetchFn =
      options.fetchFn ??
      ((input: RequestInfo | URL, init?: RequestInit) => globalThis.fetch(input, init));
    const configuredMax = options.maxRamPacks ?? MAX_RAM_PACKS;
    if (!Number.isInteger(configuredMax) || configuredMax < 1) {
      throw new RangeError(`maxRamPacks must be a positive integer, got ${configuredMax}`);
    }
    this.maxRamPacks = configuredMax;
    this.urlObjectApi =
      options.urlObjectApi ??
      (typeof globalThis.URL?.createObjectURL === 'function' &&
      typeof globalThis.URL?.revokeObjectURL === 'function'
        ? globalThis.URL
        : null);
    this.sha256Fn = options.sha256Fn ?? computeSha256Hex;
    this.persistToIdb = options.persistToIdb ?? true;
  }

  private getAudioContext(): AudioContext | null {
    if (this.audioContextOption === null) return null;
    if (typeof this.audioContextOption === 'function') return this.audioContextOption();
    if (this.audioContextOption !== undefined) return this.audioContextOption;
    return resolveDefaultAudioContext();
  }

  private touchNode(packId: string, node: RamPackNode): void {
    this.ramPacks.delete(packId);
    this.ramPacks.set(packId, node);
  }

  private releaseNodeResources(node: RamPackNode): void {
    if (this.urlObjectApi) {
      for (const blobUrl of node.blobUrls.values()) {
        try {
          this.urlObjectApi.revokeObjectURL(blobUrl);
        } catch (_err) {
          // ignore
        }
      }
    }
    node.blobUrls.clear();
    node.decodedBuffers.clear();
    node.inflightDecodes.clear();
  }

  private insertIntoRam(packId: string, node: RamPackNode): void {
    const existing = this.ramPacks.get(packId);
    if (existing && existing !== node) {
      this.releaseNodeResources(existing);
      this.ramPacks.delete(packId);
    }
    this.ramPacks.set(packId, node);
    while (this.ramPacks.size > this.maxRamPacks) {
      const oldestKey = this.ramPacks.keys().next().value;
      if (oldestKey === undefined) break;
      const evicted = this.ramPacks.get(oldestKey);
      this.ramPacks.delete(oldestKey);
      if (evicted) {
        this.releaseNodeResources(evicted);
      }
    }
  }

  private getEntrySlice(node: RamPackNode, entryId: string): Uint8Array {
    const entryMeta = node.pack.archive.entries.get(entryId);
    if (!entryMeta) {
      throw new Error(`Audio entry "${entryId}" not found in .apack "${node.pack.packId}"`);
    }
    return node.pack.archive.payloadBytes.subarray(
      entryMeta.offset,
      entryMeta.offset + entryMeta.length
    );
  }

  private async loadPackNode(url: string, options?: LoadApackOptions): Promise<RamPackNode> {
    const packId = options?.packId ?? url;
    const expectedSha = normalizeSha256(options?.sha256);
    const stage = options?.stage ?? 'unknown';

    const ramHit = this.ramPacks.get(packId);
    if (ramHit) {
      const ramSha = normalizeSha256(ramHit.pack.sha256);
      if (!expectedSha || !ramSha || ramSha === expectedSha) {
        this.touchNode(packId, ramHit);
        return ramHit;
      }
      this.releaseNodeResources(ramHit);
      this.ramPacks.delete(packId);
    }

    const inflight = this.inflightPacks.get(packId);
    if (inflight) {
      return inflight;
    }

    const promise = (async (): Promise<RamPackNode> => {
      // 1. Check IndexedDB before hitting the network
      if (this.persistToIdb) {
        try {
          const stored = await getStoredApackPack(packId);
          if (stored && stored.buffer instanceof ArrayBuffer) {
            let storedSha = normalizeSha256(stored.sha256);
            let shaValid = true;
            if (expectedSha) {
              if (storedSha && storedSha !== expectedSha) {
                shaValid = false;
              } else {
                const computed = normalizeSha256(await this.sha256Fn(stored.buffer));
                if (computed) {
                  storedSha = computed;
                  shaValid = computed === expectedSha;
                }
              }
            }
            if (shaValid) {
              try {
                const archive = parseApackArchive(stored.buffer);
                const node: RamPackNode = {
                  pack: {
                    packId,
                    url,
                    sha256: storedSha || expectedSha,
                    stage,
                    archive,
                    rawBuffer: stored.buffer
                  },
                  decodedBuffers: new Map(),
                  blobUrls: new Map(),
                  inflightDecodes: new Map()
                };
                this.insertIntoRam(packId, node);
                return node;
              } catch {
                await deleteStoredApackPack(packId);
              }
            } else {
              await deleteStoredApackPack(packId);
            }
          }
        } catch (_err) {
          // Proceed to network fetch if IndexedDB is unavailable or fails
        }
      }

      // 2. Fetch from network and verify integrity + structure
      const response = await this.fetchFn(url);
      if (!response.ok) {
        throw new Error(`Failed to fetch .apack "${url}": HTTP ${response.status}`);
      }
      const buffer = await response.arrayBuffer();
      const computedSha = normalizeSha256(await this.sha256Fn(buffer));
      if (expectedSha && computedSha && computedSha !== expectedSha) {
        throw new Error(
          `Integrity check failed for .apack "${packId}": expected sha256 ${expectedSha}, got ${computedSha}`
        );
      }
      const finalSha = computedSha || expectedSha;
      const archive = parseApackArchive(buffer);

      // 3. Persist to IndexedDB (best-effort so quota errors never block playback)
      if (this.persistToIdb) {
        try {
          await putStoredApackPack({
            packId,
            stage,
            codec: archive.codec,
            sha256: finalSha,
            buffer
          });
        } catch (_err) {
          // Ignore quota/storage errors during runtime playback
        }
      }

      const node: RamPackNode = {
        pack: {
          packId,
          url,
          sha256: finalSha,
          stage,
          archive,
          rawBuffer: buffer
        },
        decodedBuffers: new Map(),
        blobUrls: new Map(),
        inflightDecodes: new Map()
      };
      this.insertIntoRam(packId, node);
      return node;
    })();

    this.inflightPacks.set(packId, promise);
    try {
      return await promise;
    } finally {
      this.inflightPacks.delete(packId);
    }
  }

  hasPackInRam(packId: string): boolean {
    return this.ramPacks.has(packId);
  }

  /** Returns packIds currently in RAM ordered from least-recently used to most-recently used. */
  getRamPackIds(): string[] {
    return Array.from(this.ramPacks.keys());
  }

  async loadPack(url: string, options?: LoadApackOptions): Promise<LoadedApackPack> {
    const node = await this.loadPackNode(url, options);
    return node.pack;
  }

  async listEntries(url: string, options?: LoadApackOptions): Promise<string[]> {
    const node = await this.loadPackNode(url, options);
    return Array.from(node.pack.archive.entries.keys());
  }

  async getEntry(
    url: string,
    entryId: string,
    options?: LoadApackOptions
  ): Promise<DecodedApackEntry> {
    const node = await this.loadPackNode(url, options);
    const cachedBuffer = node.decodedBuffers.get(entryId);
    if (cachedBuffer) {
      return {
        kind: 'audio-buffer',
        name: entryId,
        codec: node.pack.archive.codec,
        mimeType: node.pack.archive.mimeType,
        buffer: cachedBuffer
      };
    }

    const inflight = node.inflightDecodes.get(entryId);
    if (inflight) {
      return inflight;
    }

    const promise = (async (): Promise<DecodedApackEntry> => {
      const entryBytes = this.getEntrySlice(node, entryId);
      const audioCtx = this.getAudioContext();
      if (audioCtx && typeof audioCtx.decodeAudioData === 'function') {
        // Always slice so decodeAudioData never detaches the cached pack ArrayBuffer.
        const detachedSafeCopy = entryBytes.slice().buffer;
        const audioBuffer = await audioCtx.decodeAudioData(detachedSafeCopy);
        if (this.ramPacks.get(node.pack.packId) === node) {
          node.decodedBuffers.set(entryId, audioBuffer);
        }
        return {
          kind: 'audio-buffer',
          name: entryId,
          codec: node.pack.archive.codec,
          mimeType: node.pack.archive.mimeType,
          buffer: audioBuffer
        };
      }
      return {
        kind: 'blob',
        name: entryId,
        codec: node.pack.archive.codec,
        mimeType: node.pack.archive.mimeType,
        blob: new Blob([entryBytes.slice()], { type: node.pack.archive.mimeType })
      };
    })();

    node.inflightDecodes.set(entryId, promise);
    try {
      return await promise;
    } finally {
      node.inflightDecodes.delete(entryId);
    }
  }

  async getBlob(url: string, entryId: string, options?: LoadApackOptions): Promise<Blob> {
    const node = await this.loadPackNode(url, options);
    const entryBytes = this.getEntrySlice(node, entryId);
    return new Blob([entryBytes.slice()], { type: node.pack.archive.mimeType });
  }

  /** Creates (or reuses) a Blob URL scoped to the pack's RAM LRU lifetime. */
  async getBlobUrl(url: string, entryId: string, options?: LoadApackOptions): Promise<string> {
    if (!this.urlObjectApi) {
      throw new Error('URL.createObjectURL is unavailable in this environment');
    }
    const node = await this.loadPackNode(url, options);
    const existingUrl = node.blobUrls.get(entryId);
    if (existingUrl) {
      return existingUrl;
    }
    const entryBytes = this.getEntrySlice(node, entryId);
    const blob = new Blob([entryBytes.slice()], { type: node.pack.archive.mimeType });
    const objectUrl = this.urlObjectApi.createObjectURL(blob);
    if (this.ramPacks.get(node.pack.packId) === node) {
      node.blobUrls.set(entryId, objectUrl);
    } else {
      // Pack was evicted while reading; return URL for caller to revoke if desired
      this.urlObjectApi.revokeObjectURL(objectUrl);
      throw new Error(`Pack "${node.pack.packId}" was evicted from RAM before Blob URL registration`);
    }
    return objectUrl;
  }

  /** Evicts a single pack from RAM and revokes its tracked Blob URLs. Does not erase IndexedDB. */
  deletePack(packId: string): void {
    const existing = this.ramPacks.get(packId);
    if (!existing) return;
    this.ramPacks.delete(packId);
    this.releaseNodeResources(existing);
  }

  /** Evicts all packs from RAM and revokes all tracked Blob URLs. Does not erase IndexedDB. */
  clear(): void {
    for (const node of this.ramPacks.values()) {
      this.releaseNodeResources(node);
    }
    this.ramPacks.clear();
  }
}
