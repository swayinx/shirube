import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AudioTarBundleCache,
  parseTarArchive
} from './tar-bundle-loader';

interface SyntheticTarEntry {
  name: string;
  data: Uint8Array;
  prefix?: string;
  typeFlag?: string;
}

function writeAscii(
  target: Uint8Array,
  offset: number,
  maxLength: number,
  value: string
): void {
  const encoded = new TextEncoder().encode(value);
  target.set(encoded.subarray(0, maxLength), offset);
}

function buildTarArchive(
  entries: SyntheticTarEntry[],
  options: { eofZeroBlocks?: number } = {}
): ArrayBuffer {
  const eofBlocks = options.eofZeroBlocks ?? 2;
  const blocks: Uint8Array[] = [];

  for (const entry of entries) {
    const header = new Uint8Array(512);
    writeAscii(header, 0, 100, entry.name);
    writeAscii(header, 100, 8, '0000644\0');
    writeAscii(header, 108, 8, '0000000\0');
    writeAscii(header, 116, 8, '0000000\0');

    const sizeOctal = entry.data.length.toString(8).padStart(11, '0') + '\0';
    writeAscii(header, 124, 12, sizeOctal);
    writeAscii(header, 136, 12, '00000000000\0');

    // Fill checksum field with spaces prior to calculation
    header.fill(0x20, 148, 156);
    header[156] = (entry.typeFlag ?? '0').charCodeAt(0);
    writeAscii(header, 257, 6, 'ustar\0');
    writeAscii(header, 263, 2, '00');
    if (entry.prefix) {
      writeAscii(header, 345, 155, entry.prefix);
    }

    let checksum = 0;
    for (let i = 0; i < 512; i++) {
      checksum += header[i];
    }
    const chksumOctal = checksum.toString(8).padStart(6, '0') + '\0 ';
    writeAscii(header, 148, 8, chksumOctal);

    blocks.push(header);

    if (entry.data.length > 0) {
      const paddedLen = Math.ceil(entry.data.length / 512) * 512;
      const dataBlock = new Uint8Array(paddedLen);
      dataBlock.set(entry.data, 0);
      blocks.push(dataBlock);
    }
  }

  for (let i = 0; i < eofBlocks; i++) {
    blocks.push(new Uint8Array(512));
  }

  const totalLength = blocks.reduce((sum, block) => sum + block.length, 0);
  const archive = new Uint8Array(totalLength);
  let cursor = 0;
  for (const block of blocks) {
    archive.set(block, cursor);
    cursor += block.length;
  }
  return archive.buffer;
}

function makePatternBytes(length: number, seed: number): Uint8Array {
  const bytes = new Uint8Array(length);
  for (let i = 0; i < length; i++) {
    bytes[i] = (i * 31 + seed) & 0xff;
  }
  return bytes;
}

test('parseTarArchive extracts multiple files with 512B alignment, ustar prefix, and EOF zero blocks', () => {
  const smallPayload = makePatternBytes(17, 3);
  const exactBlockPayload = makePatternBytes(512, 11);
  const multiBlockPayload = makePatternBytes(1029, 29);
  const emptyPayload = new Uint8Array(0);

  const tarBuffer = buildTarArchive([
    { name: 'audio', data: new Uint8Array(0), typeFlag: '5' },
    { name: 'kana-a.m4a', data: smallPayload },
    { name: 'kana-i.m4a', data: exactBlockPayload },
    { name: 'kana-u.m4a', data: multiBlockPayload, prefix: 'n5/lesson-01' },
    { name: 'empty.m4a', data: emptyPayload }
  ]);

  const parsed = parseTarArchive(tarBuffer);

  assert.equal(parsed.size, 4);
  assert.equal(parsed.has('audio'), false);
  assert.deepEqual(parsed.get('kana-a.m4a'), smallPayload);
  assert.deepEqual(parsed.get('kana-i.m4a'), exactBlockPayload);
  assert.deepEqual(parsed.get('n5/lesson-01/kana-u.m4a'), multiBlockPayload);
  assert.deepEqual(parsed.get('empty.m4a'), emptyPayload);

  // Returned buffers are independent slices
  const extracted = parsed.get('kana-a.m4a')!;
  assert.equal(extracted.buffer.byteLength, smallPayload.length);
  extracted[0] ^= 0xff;
  assert.notEqual(extracted[0], new Uint8Array(tarBuffer)[512]);
});

test('parseTarArchive handles empty ArrayBuffer', () => {
  const parsed = parseTarArchive(new ArrayBuffer(0));
  assert.equal(parsed.size, 0);
});

test('parseTarArchive rejects unaligned, corrupted, invalid-octal, and truncated archives', () => {
  assert.throws(
    () => parseTarArchive(new ArrayBuffer(513)),
    /multiple of 512/
  );

  const validBuffer = buildTarArchive([
    { name: 'kana-a.m4a', data: makePatternBytes(64, 7) }
  ]);

  // Corrupt header checksum
  const badChecksum = validBuffer.slice(0);
  new Uint8Array(badChecksum)[10] ^= 0x01;
  assert.throws(() => parseTarArchive(badChecksum), /checksum/i);

  // Corrupt octal size field and recompute checksum
  const badSize = validBuffer.slice(0);
  const badSizeBytes = new Uint8Array(badSize);
  writeAscii(badSizeBytes, 124, 12, '00000000999\0');
  badSizeBytes.fill(0x20, 148, 156);
  let sum = 0;
  for (let i = 0; i < 512; i++) sum += badSizeBytes[i];
  writeAscii(badSizeBytes, 148, 8, sum.toString(8).padStart(6, '0') + '\0 ');
  assert.throws(() => parseTarArchive(badSize), /Invalid octal size/);

  // Truncated payload (remove last 512B block)
  const payloadTar = buildTarArchive(
    [{ name: 'big.m4a', data: makePatternBytes(600, 1) }],
    { eofZeroBlocks: 0 }
  );
  const truncated = payloadTar.slice(0, payloadTar.byteLength - 512);
  assert.throws(() => parseTarArchive(truncated), /Truncated tar entry/);
});

test('AudioTarBundleCache fetches once, decodes .m4a via AudioContext, and caches AudioBuffer per entry', async () => {
  const audioA = makePatternBytes(120, 5);
  const audioB = makePatternBytes(700, 19);
  const tarBuffer = buildTarArchive([
    { name: './kana-a.m4a', data: audioA },
    { name: 'kana-b.m4a', data: audioB },
    { name: 'manifest.json', data: new TextEncoder().encode('{"v":1}') }
  ]);

  let fetchCalls = 0;
  const mockFetch = (async () => {
    fetchCalls++;
    return {
      ok: true,
      status: 200,
      arrayBuffer: async () => tarBuffer.slice(0)
    } as Response;
  }) as unknown as typeof fetch;

  let decodeCalls = 0;
  const decodedTag = new WeakMap<AudioBuffer, number>();
  const mockAudioContext = {
    decodeAudioData: async (buf: ArrayBuffer) => {
      decodeCalls++;
      const byteLen = buf.byteLength;
      // Simulate browser detaching/zeroing the passed ArrayBuffer
      new Uint8Array(buf).fill(0);
      const fakeAudioBuffer = { duration: byteLen / 1000 } as AudioBuffer;
      decodedTag.set(fakeAudioBuffer, byteLen);
      return fakeAudioBuffer;
    }
  } as unknown as AudioContext;

  const cache = new AudioTarBundleCache({
    audioContext: mockAudioContext,
    fetchFn: mockFetch
  });

  const entries = await cache.listAudioEntries('/bundles/n5.tar');
  assert.deepEqual(entries, ['./kana-a.m4a', 'kana-b.m4a']);
  assert.equal(cache.hasBundle('/bundles/n5.tar'), true);

  // Concurrent requests for the same entry coalesce into one decode
  const [buf1, buf2] = await Promise.all([
    cache.getAudioBuffer('/bundles/n5.tar', 'kana-a.m4a'),
    cache.getAudioBuffer('/bundles/n5.tar', './kana-a.m4a')
  ]);
  assert.ok(buf1);
  assert.strictEqual(buf1, buf2);
  assert.equal(decodedTag.get(buf1), audioA.length);
  assert.equal(fetchCalls, 1);
  assert.equal(decodeCalls, 1);

  // Even after simulated buffer wipe during decode, raw bytes remain intact for getBlob
  const blobA = await cache.getBlob('/bundles/n5.tar', 'kana-a.m4a');
  assert.deepEqual(new Uint8Array(await blobA.arrayBuffer()), audioA);

  // decodeAll decodes remaining .m4a entries and reuses cached ones
  const allDecoded = await cache.decodeAll('/bundles/n5.tar');
  assert.equal(allDecoded.size, 2);
  assert.equal(decodeCalls, 2);

  // Cache eviction works
  cache.deleteBundle('/bundles/n5.tar');
  assert.equal(cache.hasBundle('/bundles/n5.tar'), false);
});

test('AudioTarBundleCache falls back to Blob when AudioContext is unavailable', async () => {
  const audioData = makePatternBytes(256, 42);
  const tarBuffer = buildTarArchive([{ name: 'kana-ka.m4a', data: audioData }]);

  const mockFetch = (async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => tarBuffer
  })) as unknown as typeof fetch;

  const cache = new AudioTarBundleCache({
    audioContext: null,
    fetchFn: mockFetch,
    mimeType: 'audio/mp4'
  });

  const entry = await cache.getEntry('/bundles/fallback.tar', 'kana-ka.m4a');
  assert.equal(entry.kind, 'blob');
  if (entry.kind === 'blob') {
    assert.equal(entry.blob.type, 'audio/mp4');
    assert.deepEqual(new Uint8Array(await entry.blob.arrayBuffer()), audioData);
  }

  const audioBuffer = await cache.getAudioBuffer(
    '/bundles/fallback.tar',
    'kana-ka.m4a'
  );
  assert.equal(audioBuffer, null);
});

test('AudioTarBundleCache surfaces HTTP and missing-entry errors', async () => {
  const tarBuffer = buildTarArchive([
    { name: 'only.m4a', data: makePatternBytes(32, 1) }
  ]);

  const cache = new AudioTarBundleCache({
    audioContext: null,
    fetchFn: (async (url: RequestInfo | URL) => {
      if (String(url).includes('missing')) {
        return { ok: false, status: 404 } as Response;
      }
      return {
        ok: true,
        status: 200,
        arrayBuffer: async () => tarBuffer
      } as Response;
    }) as unknown as typeof fetch
  });

  await assert.rejects(
    () => cache.loadBundle('/bundles/missing.tar'),
    /HTTP 404/
  );
  await assert.rejects(
    () => cache.getEntry('/bundles/ok.tar', 'nope.m4a'),
    /not found/
  );
});

test('AudioTarBundleCache lists, decodes, and infers MIME types for .mp3 and .wav entries in .tar', async () => {
  const mp3Data = makePatternBytes(128, 9);
  const wavData = makePatternBytes(256, 21);
  const tarBuffer = buildTarArchive([
    { name: 'kana-ke.mp3', data: mp3Data },
    { name: 'vowel-a.wav', data: wavData },
    { name: 'notes.txt', data: new TextEncoder().encode('skip') }
  ]);

  const mockFetch = (async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => tarBuffer.slice(0)
  })) as unknown as typeof fetch;

  const cache = new AudioTarBundleCache({
    audioContext: null,
    fetchFn: mockFetch
  });

  const listed = await cache.listAudioEntries('/bundles/mixed.tar');
  assert.deepEqual(listed, ['kana-ke.mp3', 'vowel-a.wav']);

  const mp3Entry = await cache.getEntry('/bundles/mixed.tar', 'kana-ke.mp3');
  assert.equal(mp3Entry.kind, 'blob');
  if (mp3Entry.kind === 'blob') {
    assert.equal(mp3Entry.blob.type, 'audio/mpeg');
    assert.deepEqual(new Uint8Array(await mp3Entry.blob.arrayBuffer()), mp3Data);
  }

  const wavEntry = await cache.getEntry('/bundles/mixed.tar', 'vowel-a.wav');
  assert.equal(wavEntry.kind, 'blob');
  if (wavEntry.kind === 'blob') {
    assert.equal(wavEntry.blob.type, 'audio/wav');
    assert.deepEqual(new Uint8Array(await wavEntry.blob.arrayBuffer()), wavData);
  }

  const mp3Blob = await cache.getBlob('/bundles/mixed.tar', 'kana-ke.mp3');
  const wavBlob = await cache.getBlob('/bundles/mixed.tar', 'vowel-a.wav');
  assert.equal(mp3Blob.type, 'audio/mpeg');
  assert.equal(wavBlob.type, 'audio/wav');
});
