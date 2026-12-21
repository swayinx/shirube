import test from 'node:test';
import assert from 'node:assert/strict';
import 'fake-indexeddb/auto';
import {
  APACK_DB_NAME,
  APACK_META_STORE,
  APACK_PACKS_STORE,
  AudioApackCache,
  MAX_RAM_PACKS,
  buildApackArchive,
  clearStoredApackPacks,
  computeSha256Hex,
  listStoredApackMeta,
  openApackDatabase,
  parseApackArchive,
  resetApackDbForTests
} from './apack-loader';
import { detectPreferredAudioCodec } from './index';
import {
  clearOfflineAudioPacks,
  downloadAudioPacksOffline,
  getOfflineAudioStatus,
  requestPersistentStorage,
  type OfflineAudioPackDescriptor
} from '../learning/offline-cache';

async function resetIdb(): Promise<void> {
  resetApackDbForTests();
  await new Promise<void>((resolve, reject) => {
    const req = indexedDB.deleteDatabase(APACK_DB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
    req.onblocked = () => resolve();
  });
}

test('parseApackArchive roundtrip extrae múltiples clips exactos para opus y aac', () => {
  const clipA = new Uint8Array([0x4f, 0x67, 0x67, 0x53, 0x00, 0x02, 0x01, 0x02]);
  const clipB = new Uint8Array([10, 20, 30, 40, 50]);
  const clipC = new Uint8Array([255, 0, 128]);

  for (const codec of ['opus', 'aac'] as const) {
    const packed = buildApackArchive(codec, [
      { id: 'vowel-a', bytes: clipA },
      { id: 'kana-ka', bytes: clipB },
      { id: 'word-あ', bytes: clipC }
    ]);

    const parsed = parseApackArchive(packed);
    assert.equal(parsed.version, 1);
    assert.equal(parsed.codec, codec);
    assert.equal(parsed.codecCode, codec === 'opus' ? 1 : 2);
    assert.equal(
      parsed.mimeType,
      codec === 'opus' ? 'audio/ogg; codecs="opus"' : 'audio/mp4'
    );
    assert.equal(parsed.entries.size, 3);

    const readEntry = (id: string) => {
      const meta = parsed.entries.get(id)!;
      assert.ok(meta, `Entry ${id} must exist`);
      return parsed.payloadBytes.slice(meta.offset, meta.offset + meta.length);
    };

    assert.deepEqual(readEntry('vowel-a'), clipA);
    assert.deepEqual(readEntry('kana-ka'), clipB);
    assert.deepEqual(readEntry('word-あ'), clipC);
  }
});

test('parseApackArchive rechaza magic inválido, versión inválida, códec desconocido y buffer truncado', () => {
  const valid = buildApackArchive('opus', [
    { id: 'clip-1', bytes: new Uint8Array([1, 2, 3, 4, 5, 6]) }
  ]);

  // Magic inválido
  const badMagic = valid.slice(0);
  new Uint8Array(badMagic)[0] = 0x58; // 'X'
  assert.throws(() => parseApackArchive(badMagic), /magic/i);

  // Versión inválida
  const badVersion = valid.slice(0);
  new DataView(badVersion).setUint16(4, 2, true);
  assert.throws(() => parseApackArchive(badVersion), /version/i);

  // Códec desconocido
  const badCodec = valid.slice(0);
  new DataView(badCodec).setUint16(6, 9, true);
  assert.throws(() => parseApackArchive(badCodec), /codec/i);

  // Cabecera truncada
  assert.throws(() => parseApackArchive(new ArrayBuffer(8)), /too short/i);

  // Índice fuera de límites
  const badIndexLen = valid.slice(0);
  new DataView(badIndexLen).setUint32(8, 9999, true);
  assert.throws(() => parseApackArchive(badIndexLen), /indexByteLength/i);

  // Payload truncado
  const truncatedPayload = valid.slice(0, valid.byteLength - 2);
  assert.throws(() => parseApackArchive(truncatedPayload), /Truncated/i);
});

test('AudioApackCache persiste 6 packs en IndexedDB, acota LRU RAM a 4 y revoca Blob URLs al desalojar', async () => {
  await resetIdb();
  assert.equal(MAX_RAM_PACKS, 4);

  const db = await openApackDatabase();
  assert.ok(db);
  assert.equal(db.objectStoreNames.contains(APACK_PACKS_STORE), true);
  assert.equal(db.objectStoreNames.contains(APACK_META_STORE), true);

  const revokedUrls: string[] = [];
  let blobCounter = 0;
  const mockUrlApi = {
    createObjectURL: () => `blob:apack-${++blobCounter}`,
    revokeObjectURL: (url: string) => {
      revokedUrls.push(url);
    }
  };

  const fetchCounts = new Map<string, number>();
  const packBuffers = new Map<string, ArrayBuffer>();
  const packHashes = new Map<string, string>();
  const decodeArgByteLengths: number[] = [];

  for (let i = 1; i <= 6; i++) {
    const id = `pack-${i}`;
    const buf = buildApackArchive('opus', [
      { id: `clip-${i}`, bytes: new Uint8Array([i, i + 1, i + 2, i + 3]) }
    ]);
    packBuffers.set(id, buf);
    packHashes.set(id, (await computeSha256Hex(buf)) ?? '');
  }

  const fakeAudioContext = {
    decodeAudioData: async (buf: ArrayBuffer) => {
      decodeArgByteLengths.push(buf.byteLength);
      // Simular detach del buffer por parte del navegador
      return { duration: 0.25 } as AudioBuffer;
    }
  } as unknown as AudioContext;

  const cache = new AudioApackCache({
    audioContext: fakeAudioContext,
    urlObjectApi: mockUrlApi,
    fetchFn: async (input) => {
      const url = String(input);
      const id = url.split('/').pop()!.replace('.apack', '');
      fetchCounts.set(id, (fetchCounts.get(id) ?? 0) + 1);
      const data = packBuffers.get(id)!.slice(0);
      return new Response(data, { status: 200 });
    }
  });

  // Cargar packs 1..6 y registrar Blob URL en cada uno
  const urlsByPack = new Map<string, string>();
  for (let i = 1; i <= 6; i++) {
    const packId = `pack-${i}`;
    const url = `https://example.test/audio/packs/${packId}.apack`;
    const blobUrl = await cache.getBlobUrl(url, `clip-${i}`, {
      packId,
      sha256: packHashes.get(packId),
      stage: 'N5'
    });
    urlsByPack.set(packId, blobUrl);
  }

  // Solo los 4 más recientes (3, 4, 5, 6) deben seguir en RAM
  assert.deepEqual(cache.getRamPackIds(), ['pack-3', 'pack-4', 'pack-5', 'pack-6']);
  assert.equal(cache.hasPackInRam('pack-1'), false);
  assert.equal(cache.hasPackInRam('pack-2'), false);

  // Blob URLs de pack-1 y pack-2 deben haberse revocado al desalojar
  assert.deepEqual(revokedUrls, [urlsByPack.get('pack-1'), urlsByPack.get('pack-2')]);

  // Los 6 deben seguir persistidos en IndexedDB (pack_meta sin leer buffers)
  const storedMeta = await listStoredApackMeta();
  assert.equal(storedMeta.length, 6);

  // Volver a cargar pack-1: debe recuperarse de IndexedDB sin re-descargar por red, y desalojar pack-3
  const decoded1 = await cache.getEntry(
    'https://example.test/audio/packs/pack-1.apack',
    'clip-1',
    { packId: 'pack-1', sha256: packHashes.get('pack-1'), stage: 'N5' }
  );
  assert.equal(decoded1.kind, 'audio-buffer');
  assert.equal(decodeArgByteLengths[0], 4);
  assert.equal(fetchCounts.get('pack-1'), 1, 'No debe volver a hacer fetch si está en IndexedDB');
  assert.deepEqual(cache.getRamPackIds(), ['pack-4', 'pack-5', 'pack-6', 'pack-1']);
  assert.ok(revokedUrls.includes(urlsByPack.get('pack-3')!));

  // clear() revoca las URLs restantes en RAM pero conserva IndexedDB
  cache.clear();
  assert.equal(cache.getRamPackIds().length, 0);
  assert.equal((await listStoredApackMeta()).length, 6);

  await clearStoredApackPacks();
  assert.equal((await listStoredApackMeta()).length, 0);
});

test('AudioApackCache deduplica descargas simultáneas (inflightPacks)', async () => {
  await resetIdb();
  const buf = buildApackArchive('aac', [{ id: 'c1', bytes: new Uint8Array([9, 8, 7]) }]);
  let fetchCalls = 0;

  const cache = new AudioApackCache({
    audioContext: null,
    fetchFn: async () => {
      fetchCalls++;
      await new Promise((r) => setTimeout(r, 15));
      return new Response(buf.slice(0), { status: 200 });
    }
  });

  const url = 'https://example.test/audio/packs/dedup.apack';
  const [p1, p2, p3] = await Promise.all([
    cache.loadPack(url, { packId: 'dedup', stage: 'Fundamentos' }),
    cache.loadPack(url, { packId: 'dedup', stage: 'Fundamentos' }),
    cache.loadPack(url, { packId: 'dedup', stage: 'Fundamentos' })
  ]);

  assert.equal(fetchCalls, 1);
  assert.equal(p1.packId, 'dedup');
  assert.equal(p2.packId, 'dedup');
  assert.equal(p3.packId, 'dedup');
});

test('detectPreferredAudioCodec selecciona opus o aac según canPlayType', () => {
  assert.equal(
    detectPreferredAudioCodec({
      canPlayType: (mime) => (mime === 'audio/ogg; codecs="opus"' ? 'probably' : '')
    }),
    'opus'
  );
  assert.equal(
    detectPreferredAudioCodec({
      canPlayType: (mime) => (mime === 'audio/ogg; codecs="opus"' ? 'maybe' : '')
    }),
    'opus'
  );
  assert.equal(
    detectPreferredAudioCodec({
      canPlayType: () => ''
    }),
    'aac'
  );
  assert.equal(detectPreferredAudioCodec({}), 'aac');
});

test('downloadAudioPacksOffline respeta concurrencia 2, salta sha256 coincidente y libera Wake Lock', async () => {
  await resetIdb();

  const descriptors: OfflineAudioPackDescriptor[] = [];
  const buffers = new Map<string, ArrayBuffer>();

  for (let i = 1; i <= 5; i++) {
    const buf = buildApackArchive('opus', [
      { id: `item-${i}`, bytes: new Uint8Array([i, 1, 2, 3, 4]) }
    ]);
    const sha256 = (await computeSha256Hex(buf))!;
    const packId = `offline-${i}`;
    buffers.set(packId, buf);
    descriptors.push({
      packId,
      url: `https://example.test/audio/packs/${packId}.apack`,
      codec: 'opus',
      sha256,
      stage: 'N5',
      bytes: buf.byteLength
    });
  }

  // Mock de navigator.wakeLock y navigator.storage
  let wakeLockRequests = 0;
  let wakeLockReleases = 0;
  const origNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      storage: {
        persist: async () => true,
        estimate: async () => ({ usage: 1024, quota: 1024 * 1024 })
      },
      wakeLock: {
        request: async (type: string) => {
          assert.equal(type, 'screen');
          wakeLockRequests++;
          return {
            release: async () => {
              wakeLockReleases++;
            }
          };
        }
      }
    }
  });

  try {
    const persistInfo = await requestPersistentStorage();
    assert.deepEqual(persistInfo, {
      persisted: true,
      usageBytes: 1024,
      quotaBytes: 1024 * 1024
    });

    // Precargar offline-1 con el mismo sha256 para comprobar que se salta
    const initialResult = await downloadAudioPacksOffline([descriptors[0]], {
      fetchFn: async (input) => {
        const id = String(input).split('/').pop()!.replace('.apack', '');
        return new Response(buffers.get(id)!.slice(0), { status: 200 });
      }
    });
    assert.equal(initialResult.downloaded, 1);
    assert.equal(wakeLockRequests, 1);
    assert.equal(wakeLockReleases, 1);

    let activeFetches = 0;
    let maxActiveFetches = 0;
    const fetchedIds: string[] = [];
    const progressEvents: number[] = [];

    const runResult = await downloadAudioPacksOffline(descriptors, {
      fetchFn: async (input) => {
        const id = String(input).split('/').pop()!.replace('.apack', '');
        fetchedIds.push(id);
        activeFetches++;
        if (activeFetches > maxActiveFetches) {
          maxActiveFetches = activeFetches;
        }
        await new Promise((r) => setTimeout(r, 20));
        activeFetches--;
        return new Response(buffers.get(id)!.slice(0), { status: 200 });
      },
      onProgress: (p) => {
        progressEvents.push(p.completed);
      }
    });

    assert.equal(runResult.skipped, 1);
    assert.equal(runResult.downloaded, 4);
    assert.equal(runResult.completed, 5);
    assert.equal(runResult.aborted, false);
    assert.equal(fetchedIds.includes('offline-1'), false, 'No debe redescargar pack con mismo sha256');
    assert.equal(maxActiveFetches, 2, 'La concurrencia máxima debe ser exactamente 2');
    assert.ok(progressEvents.includes(5));
    assert.equal(wakeLockRequests, 2);
    assert.equal(wakeLockReleases, 2, 'Wake Lock debe liberarse al terminar');

    const status = await getOfflineAudioStatus();
    assert.equal(status.packCount, 5);
    assert.ok(status.totalBytes > 0);

    // Abortar en curso debe liberar Wake Lock igualmente
    const controller = new AbortController();
    const abortPromise = downloadAudioPacksOffline(
      descriptors.map((d) => ({ ...d, packId: `${d.packId}-abort`, sha256: '0'.repeat(64) })),
      {
        signal: controller.signal,
        fetchFn: async (_input, init) => {
          return new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => {
              const err = new Error('Aborted');
              err.name = 'AbortError';
              reject(err);
            });
            setTimeout(() => controller.abort(), 5);
          });
        }
      }
    );
    const abortResult = await abortPromise;
    assert.equal(abortResult.aborted, true);
    assert.equal(wakeLockRequests, 3);
    assert.equal(wakeLockReleases, 3, 'Wake Lock debe liberarse al abortar');

    await clearOfflineAudioPacks();
    assert.equal((await getOfflineAudioStatus()).packCount, 0);
  } finally {
    if (origNav) {
      Object.defineProperty(globalThis, 'navigator', origNav);
    } else {
      delete (globalThis as Record<string, unknown>).navigator;
    }
  }
});
