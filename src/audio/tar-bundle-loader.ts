const TAR_BLOCK_SIZE = 512;
const TAR_NAME_OFFSET = 0;
const TAR_NAME_LENGTH = 100;
const TAR_SIZE_OFFSET = 124;
const TAR_SIZE_LENGTH = 12;
const TAR_CHKSUM_OFFSET = 148;
const TAR_CHKSUM_LENGTH = 8;
const TAR_TYPEFLAG_OFFSET = 156;
const TAR_MAGIC_OFFSET = 257;
const TAR_MAGIC_LENGTH = 6;
const TAR_PREFIX_OFFSET = 345;
const TAR_PREFIX_LENGTH = 155;

const utf8Decoder = new TextDecoder('utf-8');

function isAllZeroBlock(bytes: Uint8Array, offset: number): boolean {
  for (let i = 0; i < TAR_BLOCK_SIZE; i++) {
    if (bytes[offset + i] !== 0) {
      return false;
    }
  }
  return true;
}

function readNullTerminatedString(
  bytes: Uint8Array,
  offset: number,
  maxLength: number
): string {
  let end = 0;
  while (end < maxLength && bytes[offset + end] !== 0) {
    end++;
  }
  return utf8Decoder.decode(bytes.subarray(offset, offset + end));
}

function parseOctalField(
  bytes: Uint8Array,
  offset: number,
  length: number,
  fieldName: string,
  blockOffset: number
): number {
  const raw = readNullTerminatedString(bytes, offset, length).trim();
  if (raw.length === 0) {
    return 0;
  }
  if (!/^[0-7]+$/.test(raw)) {
    throw new Error(
      `Invalid octal ${fieldName} "${raw}" in tar header at offset ${blockOffset}`
    );
  }
  const value = Number.parseInt(raw, 8);
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(
      `Out-of-range octal ${fieldName} "${raw}" in tar header at offset ${blockOffset}`
    );
  }
  return value;
}

function computeHeaderChecksum(bytes: Uint8Array, offset: number): number {
  let sum = 0;
  for (let i = 0; i < TAR_BLOCK_SIZE; i++) {
    if (i >= TAR_CHKSUM_OFFSET && i < TAR_CHKSUM_OFFSET + TAR_CHKSUM_LENGTH) {
      sum += 0x20; // Checksum field is treated as ASCII spaces during calculation
    } else {
      sum += bytes[offset + i];
    }
  }
  return sum;
}

function normalizeEntryPath(entryName: string): string {
  return entryName.replace(/^\.\//, '');
}

/**
 * Parses an uncompressed POSIX/ustar `.tar` archive into a map of entry paths to file bytes.
 * Each returned `Uint8Array` owns a sliced copy of its payload so callers can transfer or decode
 * its underlying `ArrayBuffer` independently of the archive buffer.
 */
export function parseTarArchive(buffer: ArrayBuffer): Map<string, Uint8Array> {
  if (!(buffer instanceof ArrayBuffer)) {
    throw new TypeError('Expected an ArrayBuffer for parseTarArchive');
  }

  const entries = new Map<string, Uint8Array>();
  if (buffer.byteLength === 0) {
    return entries;
  }

  if (buffer.byteLength % TAR_BLOCK_SIZE !== 0) {
    throw new Error(
      `Invalid tar archive length ${buffer.byteLength}: expected a multiple of ${TAR_BLOCK_SIZE} bytes`
    );
  }

  const bytes = new Uint8Array(buffer);
  let offset = 0;

  while (offset + TAR_BLOCK_SIZE <= bytes.length) {
    if (isAllZeroBlock(bytes, offset)) {
      break;
    }

    const expectedChecksum = parseOctalField(
      bytes,
      offset + TAR_CHKSUM_OFFSET,
      TAR_CHKSUM_LENGTH,
      'checksum',
      offset
    );
    const actualChecksum = computeHeaderChecksum(bytes, offset);
    if (expectedChecksum !== actualChecksum) {
      throw new Error(
        `Invalid tar header checksum at offset ${offset}: expected ${expectedChecksum}, got ${actualChecksum}`
      );
    }

    const name = readNullTerminatedString(
      bytes,
      offset + TAR_NAME_OFFSET,
      TAR_NAME_LENGTH
    );
    const magic = readNullTerminatedString(
      bytes,
      offset + TAR_MAGIC_OFFSET,
      TAR_MAGIC_LENGTH
    );
    const prefix = magic.startsWith('ustar')
      ? readNullTerminatedString(
          bytes,
          offset + TAR_PREFIX_OFFSET,
          TAR_PREFIX_LENGTH
        )
      : '';
    const fullName = prefix ? `${prefix}/${name}` : name;

    const size = parseOctalField(
      bytes,
      offset + TAR_SIZE_OFFSET,
      TAR_SIZE_LENGTH,
      'size',
      offset
    );
    const typeFlag = bytes[offset + TAR_TYPEFLAG_OFFSET];
    const dataStart = offset + TAR_BLOCK_SIZE;
    const dataEnd = dataStart + size;

    if (dataEnd > bytes.length) {
      throw new Error(
        `Truncated tar entry "${fullName}" at offset ${offset}: need ${size} bytes, only ${bytes.length - dataStart} available`
      );
    }

    // Regular file: '0' (0x30) or legacy NUL (0x00)
    if ((typeFlag === 0x30 || typeFlag === 0x00) && fullName.length > 0) {
      entries.set(fullName, bytes.slice(dataStart, dataEnd));
    }

    const paddedSize = Math.ceil(size / TAR_BLOCK_SIZE) * TAR_BLOCK_SIZE;
    offset = dataStart + paddedSize;
  }

  return entries;
}

export type DecodedAudioEntry =
  | { kind: 'audio-buffer'; name: string; buffer: AudioBuffer }
  | { kind: 'blob'; name: string; blob: Blob };

export interface AudioTarBundleCacheOptions {
  /**
   * AudioContext instance or lazy factory.
   * Pass `null` to force the Blob fallback; omit to auto-detect `globalThis.AudioContext`.
   */
  audioContext?: AudioContext | (() => AudioContext | null) | null;
  /** Custom fetch implementation (defaults to `globalThis.fetch`). */
  fetchFn?: typeof fetch;
  /** MIME type used for Blob fallback entries (defaults to `'audio/mp4'`). */
  mimeType?: string;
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

function inferAudioMimeType(fileName: string, fallbackMime: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith('.mp3')) {
    return 'audio/mpeg';
  }
  if (lower.endsWith('.wav')) {
    return 'audio/wav';
  }
  if (lower.endsWith('.m4a')) {
    return 'audio/mp4';
  }
  return fallbackMime;
}

/**
 * Downloads uncompressed `.tar` audio bundles, extracts individual `.mp3`, `.wav`, or `.m4a` files,
 * and decodes them via `AudioContext.decodeAudioData()` with per-entry `AudioBuffer`
 * caching (or `Blob` fallback when `AudioContext` is unavailable).
 *
 * Decoding each entry individually avoids iOS Safari audio-sprite seek drift.
 */
export class AudioTarBundleCache {
  private readonly rawBundles = new Map<string, Map<string, Uint8Array>>();
  private readonly inflightBundles = new Map<
    string,
    Promise<Map<string, Uint8Array>>
  >();
  private readonly decodedEntries = new Map<string, DecodedAudioEntry>();
  private readonly inflightDecodes = new Map<string, Promise<DecodedAudioEntry>>();

  private readonly audioContextOption:
    | AudioContext
    | (() => AudioContext | null)
    | null
    | undefined;
  private resolvedAudioContext: AudioContext | null | undefined;
  private readonly fetchFn: typeof fetch;
  private readonly mimeType: string;

  constructor(options: AudioTarBundleCacheOptions = {}) {
    this.audioContextOption = options.audioContext;
    this.fetchFn =
      options.fetchFn ??
      ((input: RequestInfo | URL, init?: RequestInit) =>
        globalThis.fetch(input, init));
    this.mimeType = options.mimeType ?? 'audio/mp4';
  }

  private getAudioContext(): AudioContext | null {
    if (this.resolvedAudioContext !== undefined) {
      return this.resolvedAudioContext;
    }
    if (this.audioContextOption === null) {
      this.resolvedAudioContext = null;
    } else if (typeof this.audioContextOption === 'function') {
      this.resolvedAudioContext = this.audioContextOption();
    } else if (this.audioContextOption !== undefined) {
      this.resolvedAudioContext = this.audioContextOption;
    } else {
      this.resolvedAudioContext = resolveDefaultAudioContext();
    }
    return this.resolvedAudioContext;
  }

  private entryCacheKey(bundleUrl: string, entryName: string): string {
    return `${bundleUrl}\0${normalizeEntryPath(entryName)}`;
  }

  private findRawEntry(
    entries: Map<string, Uint8Array>,
    entryName: string
  ): { resolvedName: string; bytes: Uint8Array } | undefined {
    const direct = entries.get(entryName);
    if (direct) {
      return { resolvedName: entryName, bytes: direct };
    }
    const normalizedTarget = normalizeEntryPath(entryName);
    for (const [key, value] of entries) {
      if (normalizeEntryPath(key) === normalizedTarget) {
        return { resolvedName: key, bytes: value };
      }
    }
    return undefined;
  }

  hasBundle(bundleUrl: string): boolean {
    return this.rawBundles.has(bundleUrl);
  }

  async loadBundle(bundleUrl: string): Promise<Map<string, Uint8Array>> {
    const cached = this.rawBundles.get(bundleUrl);
    if (cached) {
      return cached;
    }

    const inflight = this.inflightBundles.get(bundleUrl);
    if (inflight) {
      return inflight;
    }

    const promise = (async () => {
      const response = await this.fetchFn(bundleUrl);
      if (!response.ok) {
        throw new Error(
          `Failed to fetch audio tar bundle "${bundleUrl}": HTTP ${response.status}`
        );
      }
      const buffer = await response.arrayBuffer();
      const parsed = parseTarArchive(buffer);
      this.rawBundles.set(bundleUrl, parsed);
      return parsed;
    })();

    this.inflightBundles.set(bundleUrl, promise);
    try {
      return await promise;
    } finally {
      this.inflightBundles.delete(bundleUrl);
    }
  }

  async listAudioEntries(bundleUrl: string): Promise<string[]> {
    const entries = await this.loadBundle(bundleUrl);
    return Array.from(entries.keys()).filter((name) => {
      const lower = name.toLowerCase();
      return lower.endsWith('.mp3') || lower.endsWith('.wav') || lower.endsWith('.m4a');
    });
  }

  async getEntry(
    bundleUrl: string,
    entryName: string
  ): Promise<DecodedAudioEntry> {
    const cacheKey = this.entryCacheKey(bundleUrl, entryName);
    const cached = this.decodedEntries.get(cacheKey);
    if (cached) {
      return cached;
    }

    const inflight = this.inflightDecodes.get(cacheKey);
    if (inflight) {
      return inflight;
    }

    const promise = (async (): Promise<DecodedAudioEntry> => {
      const entries = await this.loadBundle(bundleUrl);
      const match = this.findRawEntry(entries, entryName);
      if (!match) {
        throw new Error(
          `Audio entry "${entryName}" not found in bundle "${bundleUrl}"`
        );
      }

      const audioCtx = this.getAudioContext();
      let decoded: DecodedAudioEntry;
      if (audioCtx && typeof audioCtx.decodeAudioData === 'function') {
        // decodeAudioData detaches the passed ArrayBuffer in browsers; always pass a fresh copy.
        const detachedSafeCopy = match.bytes.slice().buffer;
        const audioBuffer = await audioCtx.decodeAudioData(detachedSafeCopy);
        decoded = {
          kind: 'audio-buffer',
          name: match.resolvedName,
          buffer: audioBuffer
        };
      } else {
        const blobCopy = match.bytes.slice();
        const inferredMime = inferAudioMimeType(match.resolvedName, this.mimeType);
        decoded = {
          kind: 'blob',
          name: match.resolvedName,
          blob: new Blob([blobCopy], { type: inferredMime })
        };
      }

      this.decodedEntries.set(cacheKey, decoded);
      return decoded;
    })();

    this.inflightDecodes.set(cacheKey, promise);
    try {
      return await promise;
    } finally {
      this.inflightDecodes.delete(cacheKey);
    }
  }

  async getAudioBuffer(
    bundleUrl: string,
    entryName: string
  ): Promise<AudioBuffer | null> {
    const entry = await this.getEntry(bundleUrl, entryName);
    return entry.kind === 'audio-buffer' ? entry.buffer : null;
  }

  async getBlob(bundleUrl: string, entryName: string): Promise<Blob> {
    const entries = await this.loadBundle(bundleUrl);
    const match = this.findRawEntry(entries, entryName);
    if (!match) {
      throw new Error(
        `Audio entry "${entryName}" not found in bundle "${bundleUrl}"`
      );
    }
    const cached = this.decodedEntries.get(
      this.entryCacheKey(bundleUrl, entryName)
    );
    if (cached?.kind === 'blob') {
      return cached.blob;
    }
    const inferredMime = inferAudioMimeType(match.resolvedName, this.mimeType);
    return new Blob([match.bytes.slice()], { type: inferredMime });
  }

  async decodeAll(
    bundleUrl: string
  ): Promise<Map<string, DecodedAudioEntry>> {
    const audioNames = await this.listAudioEntries(bundleUrl);
    const results = new Map<string, DecodedAudioEntry>();
    const decodedList = await Promise.all(
      audioNames.map((name) => this.getEntry(bundleUrl, name))
    );
    for (const item of decodedList) {
      results.set(item.name, item);
    }
    return results;
  }

  deleteBundle(bundleUrl: string): void {
    this.rawBundles.delete(bundleUrl);
    const prefix = `${bundleUrl}\0`;
    for (const key of this.decodedEntries.keys()) {
      if (key.startsWith(prefix)) {
        this.decodedEntries.delete(key);
      }
    }
  }

  clear(): void {
    this.rawBundles.clear();
    this.decodedEntries.clear();
  }
}
