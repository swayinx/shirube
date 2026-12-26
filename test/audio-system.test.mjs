import test from 'node:test';
import assert from 'node:assert/strict';

test('Sistema de audio: voz única desde manifest sin speechSynthesis del navegador', async () => {
  let audioContextResumed = false;
  let playedAudioUrls = [];

  class FakeAudioContext {
    constructor() {
      this.state = 'suspended';
    }
    resume() {
      audioContextResumed = true;
      this.state = 'running';
      return Promise.resolve();
    }
    createBuffer() {
      return {};
    }
    createBufferSource() {
      return {
        connect() {},
        start() {}
      };
    }
  }

  class FakeAudioPlayer {
    constructor(url) {
      this.url = url || '';
      this._src = url || '';
      if (url) playedAudioUrls.push(url);
      this.onended = null;
    }
    get src() {
      return this._src;
    }
    set src(v) {
      this._src = v;
      this.url = v;
      if (v) playedAudioUrls.push(v);
    }
    play() {
      return Promise.resolve();
    }
    pause() {}
  }

  const origWindow = globalThis.window;
  const origDoc = globalThis.document;

  globalThis.window = {
    AudioContext: FakeAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.Audio = FakeAudioPlayer;

  const {
    ensureAudioStageLoaded,
    playUnifiedItemAudio,
    unlockAudioOnUserGesture,
    stopAnyActiveAudio
  } = await import('../src/audio/index.ts');

  await ensureAudioStageLoaded('Fundamentos');

  // 1. Probar reproducción de una vocal (vowel-a)
  playedAudioUrls = [];
  playUnifiedItemAudio(
    {
      id: 'vowel-a',
      jp: 'あ',
      reading: 'あ',
      audioAssetId: 'vowel-a'
    },
    { force: true }
  );

  assert.equal(playedAudioUrls.length, 1, 'vowel-a debe reproducir el archivo del manifest');
  assert(playedAudioUrls[0].includes('vowel-a'), 'Debe cargar el asset de vowel-a');

  // 2. Probar reproducción de un kana consonante (kana-ka)
  playedAudioUrls = [];
  playUnifiedItemAudio(
    {
      id: 'kana-ka',
      jp: 'か',
      reading: 'か',
      audioAssetId: 'kana-ka'
    },
    { force: true }
  );

  assert.equal(playedAudioUrls.length, 1, 'kana-ka debe reproducir el archivo del manifest');
  assert(playedAudioUrls[0].includes('kana-ka'), 'Debe cargar el asset de kana-ka');

  // 3. Probar reproducción de una palabra del vocabulario (word-watashi)
  playedAudioUrls = [];
  playUnifiedItemAudio(
    {
      id: 'word-watashi',
      jp: 'わたし',
      reading: 'わたし',
      audioAssetId: 'word-watashi'
    },
    { force: true }
  );

  assert.equal(playedAudioUrls.length, 1, 'word-watashi debe reproducir el archivo del manifest');
  assert(playedAudioUrls[0].includes('word-watashi'), 'Debe cargar el asset de word-watashi');

  // 4. Probar ítem sin audio en manifest: no reproduce nada ni recurre a speechSynthesis
  playedAudioUrls = [];
  playUnifiedItemAudio(
    {
      id: 'extended-item-without-wav',
      jp: 'しゅくだい',
      reading: 'しゅくだい',
      audioAssetId: null
    },
    { force: true }
  );

  assert.equal(playedAudioUrls.length, 0, 'Ítems sin audio registrado no deben emitir reproducción');

  // 5. Autoplay sin doble reproducción al interactuar el usuario
  playedAudioUrls = [];
  playUnifiedItemAudio(
    {
      id: 'kana-sa',
      jp: 'さ',
      reading: 'さ',
      audioAssetId: 'kana-sa'
    },
    { autoPlay: true, force: true }
  );
  assert.equal(playedAudioUrls.length, 1, 'Autoplay debe disparar la emisión de la ficha presentada');
  unlockAudioOnUserGesture();
  assert.equal(playedAudioUrls.length, 1, 'La interacción del usuario no debe duplicar la reproducción de la ficha');
  assert.equal(audioContextResumed, true, 'El gesto de usuario debe reanudar el AudioContext');

  // 6. Parar audio activo limpia emisiones y estado
  stopAnyActiveAudio();

  // Restaurar entorno
  globalThis.window = origWindow;
  globalThis.document = origDoc;
  delete globalThis.Audio;
});

test('Autoplay bloqueado, desbloqueo sin pausar audio real, no doble disparo en click y StrictMode remount', async () => {
  let blockAutoplay = true;
  let playCalls = [];
  let pauseCalls = 0;

  class BrowserLikeAudioPlayer {
    constructor(url) {
      this._attrSrc = url || '';
      this.paused = true;
      this.readyState = 4;
      this.currentTime = 0;
      this.onended = null;
      this.onerror = null;
    }
    getAttribute(name) {
      return name === 'src' ? this._attrSrc : null;
    }
    setAttribute() {}
    get src() {
      // Simular comportamiento de navegador: src="" devuelve la URL base
      return this._attrSrc || 'http://localhost:3000/';
    }
    set src(v) {
      this._attrSrc = v;
    }
    play() {
      playCalls.push(this._attrSrc);
      if (blockAutoplay && !this._attrSrc.startsWith('data:')) {
        this.paused = true;
        return Promise.reject(Object.assign(new Error('NotAllowedError'), { name: 'NotAllowedError' }));
      }
      this.paused = false;
      return Promise.resolve();
    }
    pause() {
      pauseCalls++;
      this.paused = true;
    }
  }

  const origWindow = globalThis.window;
  const origDoc = globalThis.document;
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.Audio = BrowserLikeAudioPlayer;

  const {
    ensureAudioStageLoaded,
    playUnifiedItemAudio,
    unlockAudioOnUserGesture,
    stopAnyActiveAudio,
    clearPendingAutoplay,
    resetAudioStateForTests
  } = await import('../src/audio/index.ts');

  await ensureAudioStageLoaded('Fundamentos');
  resetAudioStateForTests();

  // A. Autoplay bloqueado al entrar a la ficha -> se reintenta al primer gesto (sin perderse por activeAudioPlayer)
  playCalls = [];
  playUnifiedItemAudio(
    { id: 'vowel-a', jp: 'あ', reading: 'あ', audioAssetId: 'vowel-a' },
    { autoPlay: true }
  );
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(playCalls.length, 1, 'Debe intentar autoplay al montar la ficha');

  // El usuario hace clic en el botón de audio: pointerdown desbloquea y reproduce; click inmediato no debe duplicar
  blockAutoplay = false;
  unlockAudioOnUserGesture();
  await new Promise((r) => setTimeout(r, 10));
  const callsAfterUnlock = playCalls.filter((u) => u.includes('vowel-a')).length;
  assert.equal(callsAfterUnlock, 2, 'unlockAudioOnUserGesture debe reproducir el autoplay pendiente');

  // Click inmediato (<250ms) sobre el botón de escuchar no debe reiniciar el mismo audio
  playUnifiedItemAudio(
    { id: 'vowel-a', jp: 'あ', reading: 'あ', audioAssetId: 'vowel-a' },
    { force: true }
  );
  await new Promise((r) => setTimeout(r, 10));
  const callsAfterClick = playCalls.filter((u) => u.includes('vowel-a')).length;
  assert.equal(callsAfterClick, 2, 'Click inmediato tras pointerdown no debe reiniciar el audio');

  // B. stopAnyActiveAudio no asigna src='' (no dispara petición a '/') y permite remount inmediato (StrictMode)
  stopAnyActiveAudio();
  playCalls = [];
  playUnifiedItemAudio(
    { id: 'kana-a', jp: 'あ / ア', reading: 'あ', audioAssetId: 'kana-a' },
    { autoPlay: true }
  );
  stopAnyActiveAudio(); // simula cleanup de StrictMode
  playUnifiedItemAudio(
    { id: 'kana-a', jp: 'あ / ア', reading: 'あ', audioAssetId: 'kana-a' },
    { autoPlay: true }
  );
  await new Promise((r) => setTimeout(r, 10));
  assert.equal(
    playCalls.filter((u) => u.includes('kana-a')).length,
    2,
    'Tras stopAnyActiveAudio() en cleanup, el remount debe poder reproducir sin quedar bloqueado por debounce'
  );
  assert.equal(
    playCalls.some((u) => u === '' || u === 'http://localhost:3000/'),
    false,
    'Nunca debe asignar src vacío ni intentar reproducir la URL base'
  );

  // C. El desbloqueo silencioso en pointerdown no debe pausar una reproducción real iniciada inmediatamente después
  const pausesBefore = pauseCalls;
  unlockAudioOnUserGesture();
  playUnifiedItemAudio(
    { id: 'kana-ka', jp: 'か', reading: 'か', audioAssetId: 'kana-ka' },
    { force: true }
  );
  await new Promise((r) => setTimeout(r, 20));
  assert.ok(
    pauseCalls <= pausesBefore + 1,
    'La promesa del audio silencioso de desbloqueo no debe pausar el audio real posterior'
  );

  // D. clearPendingAutoplay con clave específica purga solo si coincide y sin clave limpia todo
  playUnifiedItemAudio(
    { id: 'kana-a', jp: 'あ', reading: 'あ', audioAssetId: 'kana-a' },
    { autoPlay: true, force: true }
  );
  clearPendingAutoplay('other:key');
  clearPendingAutoplay();

  stopAnyActiveAudio();
  clearPendingAutoplay();
  globalThis.window = origWindow;
  globalThis.document = origDoc;
  delete globalThis.Audio;
});

test('playAudioAssetSequence encadena WAV reales de manifest.json y cancela limpiamente con stopAnyActiveAudio', async () => {
  const players = [];
  class SequenceAudioPlayer {
    constructor(url) {
      this._attrSrc = url || '';
      this.paused = true;
      this.readyState = 4;
      this.currentTime = 0;
      this.onended = null;
      this.onerror = null;
      players.push(this);
    }
    getAttribute(name) {
      return name === 'src' ? this._attrSrc : null;
    }
    setAttribute() {}
    get src() {
      return this._attrSrc;
    }
    set src(v) {
      this._attrSrc = v;
    }
    play() {
      this.paused = false;
      playedUrls.push(this._attrSrc);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  let playedUrls = [];
  const origWindow = globalThis.window;
  const origDoc = globalThis.document;
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.Audio = SequenceAudioPlayer;

  const {
    ensureAudioStageLoaded,
    playAudioAssetSequence,
    stopAnyActiveAudio,
    resetAudioStateForTests
  } = await import('../src/audio/index.ts');

  await ensureAudioStageLoaded('Fundamentos');
  resetAudioStateForTests();

  assert.equal(playAudioAssetSequence(['no-existe-esta-entrada']), false);
  const ok = playAudioAssetSequence(['word-eki', 'word-he-particle', 'word-iku'], 5);
  assert.equal(ok, true);
  assert.equal(playedUrls.length, 1);
  assert.ok(playedUrls[0].includes('word-eki'));

  // Simular fin del 1er clip -> dispara el 2do tras 5ms
  players[0].onended?.();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(playedUrls.length, 2);
  assert.ok(playedUrls[1].includes('word-he-particle'));

  // Detener antes de disparar el 3er clip cancela cualquier continuación pendiente
  players[0].onended?.();
  stopAnyActiveAudio();
  await new Promise((r) => setTimeout(r, 20));
  assert.equal(playedUrls.length, 2);

  resetAudioStateForTests();
  globalThis.window = origWindow;
  globalThis.document = origDoc;
  delete globalThis.Audio;
});

test('playAudioAssetById reproduce un único archivo WAV real por oración completa (sin concatenar palabras sueltas)', async () => {
  let playedUrls = [];
  class SingleSentenceAudioPlayer {
    constructor(url) {
      this._attrSrc = url || '';
      this.paused = true;
      this.readyState = 4;
      this.currentTime = 0;
      this.onended = null;
      this.onerror = null;
    }
    getAttribute(name) {
      return name === 'src' ? this._attrSrc : null;
    }
    setAttribute() {}
    get src() {
      return this._attrSrc;
    }
    set src(v) {
      this._attrSrc = v;
    }
    play() {
      this.paused = false;
      playedUrls.push(this._attrSrc);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const origWindow = globalThis.window;
  const origDoc = globalThis.document;
  globalThis.window = {
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.Audio = SingleSentenceAudioPlayer;

  const {
    ensureAudioStageLoaded,
    playAudioAssetById,
    stopAnyActiveAudio,
    resetAudioStateForTests
  } = await import('../src/audio/index.ts');
  await ensureAudioStageLoaded('Fundamentos');
  resetAudioStateForTests();

  const ok = playAudioAssetById('gram-sent-eki-e-iku');
  assert.equal(ok, true);
  assert.equal(playedUrls.length, 1, 'Cada oración debe reproducir exactamente 1 archivo WAV propio');
  assert.ok(/gram-sent-eki-e-iku\.(?:opus|wav)/.test(playedUrls[0]));

  stopAnyActiveAudio();
  resetAudioStateForTests();
  globalThis.window = origWindow;
  globalThis.document = origDoc;
  delete globalThis.Audio;
});

function buildMinimalTar(entries) {
  const blocks = [];
  const enc = new TextEncoder();
  const writeAscii = (buf, offset, maxLen, str) => {
    buf.set(enc.encode(str).subarray(0, maxLen), offset);
  };
  for (const entry of entries) {
    const header = new Uint8Array(512);
    writeAscii(header, 0, 100, entry.name);
    writeAscii(header, 100, 8, '0000644\0');
    writeAscii(header, 108, 8, '0000000\0');
    writeAscii(header, 116, 8, '0000000\0');
    writeAscii(header, 124, 12, entry.data.length.toString(8).padStart(11, '0') + '\0');
    writeAscii(header, 136, 12, '00000000000\0');
    header.fill(0x20, 148, 156);
    header[156] = '0'.charCodeAt(0);
    writeAscii(header, 257, 6, 'ustar\0');
    writeAscii(header, 263, 2, '00');
    let sum = 0;
    for (let i = 0; i < 512; i++) sum += header[i];
    writeAscii(header, 148, 8, sum.toString(8).padStart(6, '0') + '\0 ');
    blocks.push(header);
    if (entry.data.length > 0) {
      const padded = new Uint8Array(Math.ceil(entry.data.length / 512) * 512);
      padded.set(entry.data, 0);
      blocks.push(padded);
    }
  }
  blocks.push(new Uint8Array(512));
  blocks.push(new Uint8Array(512));
  const total = blocks.reduce((acc, b) => acc + b.length, 0);
  const out = new Uint8Array(total);
  let pos = 0;
  for (const b of blocks) {
    out.set(b, pos);
    pos += b.length;
  }
  return out.buffer;
}

test('AudioTarBundleCache: reproduce .m4a vía AudioContext.decodeAudioData() y hace fallback silencioso a WAV si falla', async () => {
  const m4aBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);
  const tarBuffer = buildMinimalTar([{ name: 'test-bundled.m4a', data: m4aBytes }]);

  let fetchShouldFail = false;
  let fetchCalls = 0;
  let decodeCalls = 0;
  let startedSources = [];
  let stoppedSources = 0;
  let htmlPlayedUrls = [];

  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.destination = { id: 'dest' };
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
    decodeAudioData(buf) {
      decodeCalls++;
      return Promise.resolve({ duration: 0.4, byteLength: buf.byteLength });
    }
    createBuffer() {
      return {};
    }
    createBufferSource() {
      const src = {
        buffer: null,
        onended: null,
        connect() {},
        start() {
          startedSources.push(src);
        },
        stop() {
          stoppedSources++;
        },
        disconnect() {}
      };
      return src;
    }
  }

  class FallbackAudioPlayer {
    constructor(url) {
      this._attrSrc = url || '';
      this.paused = true;
      this.readyState = 4;
      this.currentTime = 0;
      this.onended = null;
      this.onerror = null;
    }
    getAttribute(name) {
      return name === 'src' ? this._attrSrc : null;
    }
    setAttribute() {}
    get src() {
      return this._attrSrc;
    }
    set src(v) {
      this._attrSrc = v;
    }
    play() {
      this.paused = false;
      htmlPlayedUrls.push(this._attrSrc);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const origWindow = globalThis.window;
  const origDoc = globalThis.document;
  const origFetch = globalThis.fetch;

  globalThis.window = {
    AudioContext: MockAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.Audio = FallbackAudioPlayer;
  globalThis.fetch = async () => {
    fetchCalls++;
    if (fetchShouldFail) {
      return { ok: false, status: 503 };
    }
    return {
      ok: true,
      status: 200,
      arrayBuffer: async () => tarBuffer.slice(0)
    };
  };

  const {
    AUDIO_MANIFEST,
    ensureAudioStageLoaded,
    playUnifiedItemAudio,
    playAudioAssetSequence,
    stopAnyActiveAudio,
    resetAudioStateForTests
  } = await import('../src/audio/index.ts');

  await ensureAudioStageLoaded('Fundamentos');

  const testId = '__test_bundled_entry__';
  AUDIO_MANIFEST.entries[testId] = {
    id: testId,
    file: 'public/audio/vowel-a.wav',
    jp: 'あ',
    reading: 'あ',
    romaji: 'a',
    durationMs: 400,
    sha256: 'abc123def456',
    origin: 'sintesis-local',
    reviewStatus: 'sin revisar',
    license: 'VOICEVOX',
    bundleUrl: '/audio/bundles/test-bundle.tar',
    bundleEntry: 'test-bundled.m4a'
  };

  try {
    resetAudioStateForTests();

    // 1. Reproducción desde tar bundle vía AudioContext.decodeAudioData() sin tocar HTMLAudioElement
    playUnifiedItemAudio(
      { id: testId, jp: 'あ', reading: 'あ', audioAssetId: testId },
      { force: true }
    );
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(fetchCalls, 1, 'Debe descargar el tar bundle una vez');
    assert.equal(decodeCalls, 1, 'Debe decodificar el .m4a con AudioContext.decodeAudioData()');
    assert.equal(startedSources.length, 1, 'Debe iniciar AudioBufferSourceNode');
    assert.equal(htmlPlayedUrls.length, 0, 'No debe usar HTMLAudioElement cuando el bundle funciona');

    // stopAnyActiveAudio detiene el AudioBufferSourceNode activo
    stopAnyActiveAudio();
    assert.equal(stoppedSources, 1, 'stopAnyActiveAudio debe detener el AudioBufferSourceNode');

    // 2. Fallback automático y silencioso a WAV estándar si falla el tar bundle
    resetAudioStateForTests();
    fetchShouldFail = true;
    playUnifiedItemAudio(
      { id: testId, jp: 'あ', reading: 'あ', audioAssetId: testId },
      { force: true }
    );
    await new Promise((r) => setTimeout(r, 20));

    assert.equal(htmlPlayedUrls.length, 1, 'Debe hacer fallback silencioso a HTMLAudioElement');
    assert.ok(htmlPlayedUrls[0].includes('/audio/vowel-a.wav'), 'El fallback debe usar resolveAudioUrl');

    // 3. Secuencia combinando entrada en bundle y WAV estándar
    resetAudioStateForTests();
    fetchShouldFail = false;
    startedSources = [];
    htmlPlayedUrls = [];

    const seqOk = playAudioAssetSequence([testId, 'vowel-a'], 5);
    assert.equal(seqOk, true);
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(startedSources.length, 1, 'El 1er clip de la secuencia debe reproducirse vía AudioContext');
    assert.equal(htmlPlayedUrls.length, 0);

    // Simular fin del 1er clip -> dispara el 2do (WAV estándar)
    startedSources[0].onended?.();
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(htmlPlayedUrls.length, 1, 'El 2do clip WAV debe reproducirse vía HTMLAudioElement');
    assert.match(htmlPlayedUrls[0], /\/audio\/vowel-a\.(?:opus|wav)/);
  // 4. Entradas .mp3 y .wav dentro de .tar funcionan con decodeAudioData y Blob fallback
  const mp3Bytes = new Uint8Array([0xff, 0xfb, 0x90, 0x00]);
  const wavBytes = new Uint8Array([0x52, 0x49, 0x46, 0x46]);
  const mixedTarBuffer = buildMinimalTar([
    { name: 'clip-a.mp3', data: mp3Bytes },
    { name: 'clip-b.wav', data: wavBytes }
  ]);
  const prevFetch = globalThis.fetch;
  const prevCreateObjectURL = globalThis.URL?.createObjectURL;
  const prevRevokeObjectURL = globalThis.URL?.revokeObjectURL;
  const createdBlobs = [];
  globalThis.fetch = async () => ({
    ok: true,
    status: 200,
    arrayBuffer: async () => mixedTarBuffer.slice(0)
  });
  globalThis.URL.createObjectURL = (blob) => {
    createdBlobs.push(blob);
    return `blob:mock-${createdBlobs.length}`;
  };
  globalThis.URL.revokeObjectURL = () => {};

  const mp3Id = '__test_bundled_mp3__';
  const wavId = '__test_bundled_wav__';
  AUDIO_MANIFEST.entries[mp3Id] = {
    id: mp3Id,
    file: 'public/audio/clip-a.mp3',
    jp: 'あ',
    reading: 'あ',
    romaji: 'a',
    durationMs: 300,
    sha256: 'mp3hash000111',
    origin: 'sintesis-local',
    reviewStatus: 'sin revisar',
    license: 'AivisSpeech',
    bundleUrl: '/audio/bundles/mixed-bundle.tar',
    bundleEntry: 'clip-a.mp3'
  };
  AUDIO_MANIFEST.entries[wavId] = {
    id: wavId,
    file: 'public/audio/clip-b.wav',
    jp: 'い',
    reading: 'い',
    romaji: 'i',
    durationMs: 300,
    sha256: 'wavhash000111',
    origin: 'sintesis-local',
    reviewStatus: 'sin revisar',
    license: 'AivisSpeech',
    bundleUrl: '/audio/bundles/mixed-bundle.tar',
    bundleEntry: 'clip-b.wav'
  };

  try {
    resetAudioStateForTests();
    startedSources = [];
    htmlPlayedUrls = [];
    playUnifiedItemAudio({ id: mp3Id, jp: 'あ', reading: 'あ', audioAssetId: mp3Id }, { force: true });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(startedSources.length, 1, 'Debe decodificar .mp3 dentro de .tar con AudioContext');

    playUnifiedItemAudio({ id: wavId, jp: 'い', reading: 'い', audioAssetId: wavId }, { force: true });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(startedSources.length, 2, 'Debe decodificar .wav dentro de .tar con AudioContext');

    // Forzar Blob fallback eliminando AudioContext
    const savedAudioContext = globalThis.window.AudioContext;
    delete globalThis.window.AudioContext;
    resetAudioStateForTests();
    playUnifiedItemAudio({ id: mp3Id, jp: 'あ', reading: 'あ', audioAssetId: mp3Id }, { force: true });
    await new Promise((r) => setTimeout(r, 20));
    playUnifiedItemAudio({ id: wavId, jp: 'い', reading: 'い', audioAssetId: wavId }, { force: true });
    await new Promise((r) => setTimeout(r, 20));
    assert.equal(createdBlobs.length, 2, 'Debe crear Blob URL para .mp3 y .wav cuando no hay AudioContext');
    assert.equal(createdBlobs[0].type, 'audio/mpeg', 'El Blob .mp3 debe tener MIME audio/mpeg');
    assert.equal(createdBlobs[1].type, 'audio/wav', 'El Blob .wav debe tener MIME audio/wav');
    globalThis.window.AudioContext = savedAudioContext;
  } finally {
    delete AUDIO_MANIFEST.entries[mp3Id];
    delete AUDIO_MANIFEST.entries[wavId];
    globalThis.fetch = prevFetch;
    if (prevCreateObjectURL) globalThis.URL.createObjectURL = prevCreateObjectURL;
    if (prevRevokeObjectURL) globalThis.URL.revokeObjectURL = prevRevokeObjectURL;
  }
  } finally {
    delete AUDIO_MANIFEST.entries[testId];
    resetAudioStateForTests();
    globalThis.window = origWindow;
    globalThis.document = origDoc;
    globalThis.fetch = origFetch;
    delete globalThis.Audio;
  }
});

test('Prioridad .apack (opus/aac por capacidad), audioSession=playback y fallback a archivo', async () => {
  const { buildApackArchive } = await import('../src/audio/apack-loader.ts');
  const opusBuf = buildApackArchive('opus', [
    { id: 'apack-clip', bytes: new Uint8Array([0x4f, 0x67, 0x67, 0x53]) }
  ]);
  const aacBuf = buildApackArchive('aac', [
    { id: 'apack-clip', bytes: new Uint8Array([0x00, 0x00, 0x00, 0x18]) }
  ]);

  let requestedUrls = [];
  let decodeCalls = 0;
  let startedSources = 0;
  let htmlPlayedUrls = [];
  let canPlayOpus = 'probably';
  let failApackFetch = false;
  const fakeAudioSession = { type: 'auto' };

  class MockAudioContext {
    constructor() {
      this.state = 'running';
      this.destination = {};
    }
    resume() {
      return Promise.resolve();
    }
    decodeAudioData() {
      decodeCalls++;
      return Promise.resolve({ duration: 0.3 });
    }
    createBuffer() {
      return {};
    }
    createBufferSource() {
      return {
        buffer: null,
        onended: null,
        connect() {},
        start() {
          startedSources++;
        },
        stop() {},
        disconnect() {}
      };
    }
  }

  class CapAudioPlayer {
    constructor(url) {
      this._attrSrc = url || '';
      this.paused = true;
      this.readyState = 4;
      this.currentTime = 0;
      this.onended = null;
      this.onerror = null;
    }
    canPlayType(mime) {
      return mime === 'audio/ogg; codecs="opus"' ? canPlayOpus : '';
    }
    getAttribute(name) {
      return name === 'src' ? this._attrSrc : null;
    }
    setAttribute() {}
    get src() {
      return this._attrSrc;
    }
    set src(v) {
      this._attrSrc = v;
    }
    play() {
      this.paused = false;
      htmlPlayedUrls.push(this._attrSrc);
      return Promise.resolve();
    }
    pause() {
      this.paused = true;
    }
  }

  const origWindow = globalThis.window;
  const origDoc = globalThis.document;
  const origFetch = globalThis.fetch;
  const origNav = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

  globalThis.window = {
    AudioContext: MockAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: { audioSession: fakeAudioSession }
  });
  globalThis.Audio = CapAudioPlayer;
  globalThis.fetch = async (input) => {
    const url = String(input);
    requestedUrls.push(url);
    if (failApackFetch) {
      return { ok: false, status: 503 };
    }
    if (url.includes('opus')) {
      return new Response(opusBuf.slice(0), { status: 200 });
    }
    return new Response(aacBuf.slice(0), { status: 200 });
  };

  const {
    AUDIO_MANIFEST,
    playUnifiedItemAudio,
    stopAnyActiveAudio,
    resetAudioStateForTests
  } = await import('../src/audio/index.ts');

  const id = '__test_apack_priority__';
  AUDIO_MANIFEST.entries[id] = {
    id,
    file: 'public/audio/vowel-a.wav',
    jp: 'あ',
    reading: 'あ',
    romaji: 'a',
    durationMs: 300,
    sha256: 'apackhash001',
    origin: 'sintesis-local',
    reviewStatus: 'sin revisar',
    license: 'VOICEVOX',
    apackOpusUrl: '/audio/packs/fundamentos.opus.apack',
    apackAacUrl: '/audio/packs/fundamentos.aac.apack',
    apackEntry: 'apack-clip',
    apackPackId: 'test-priority'
  };

  const waitUntil = async (predicate, timeoutMs = 500) => {
    const deadline = Date.now() + timeoutMs;
    while (!predicate() && Date.now() < deadline) {
      await new Promise((r) => setTimeout(r, 5));
    }
  };

  try {
    // 1. Con soporte opus -> usa apackOpusUrl y fija audioSession.type = 'playback'
    resetAudioStateForTests();
    canPlayOpus = 'probably';
    playUnifiedItemAudio({ id, jp: 'あ', reading: 'あ', audioAssetId: id }, { force: true });
    await waitUntil(() => startedSources >= 1 && decodeCalls >= 1);
    assert.equal(requestedUrls[0], '/audio/packs/fundamentos.opus.apack');
    assert.equal(fakeAudioSession.type, 'playback');
    assert.equal(decodeCalls, 1);
    assert.equal(startedSources, 1);
    assert.equal(htmlPlayedUrls.length, 0);

    // 2. Sin soporte opus -> usa apackAacUrl
    resetAudioStateForTests();
    requestedUrls = [];
    canPlayOpus = '';
    playUnifiedItemAudio({ id, jp: 'あ', reading: 'あ', audioAssetId: id }, { force: true });
    await waitUntil(() => startedSources >= 2);
    assert.equal(requestedUrls[0], '/audio/packs/fundamentos.aac.apack');
    assert.equal(startedSources, 2);

    // 3. Si falla .apack -> fallback limpio a archivo WAV
    resetAudioStateForTests();
    failApackFetch = true;
    playUnifiedItemAudio({ id, jp: 'あ', reading: 'あ', audioAssetId: id }, { force: true });
    await waitUntil(() => htmlPlayedUrls.length >= 1);
    assert.equal(htmlPlayedUrls.length, 1);
    assert.ok(htmlPlayedUrls[0].includes('/audio/vowel-a.wav'));
  } finally {
    delete AUDIO_MANIFEST.entries[id];
    stopAnyActiveAudio();
    resetAudioStateForTests();
    globalThis.window = origWindow;
    globalThis.document = origDoc;
    globalThis.fetch = origFetch;
    if (origNav) {
      Object.defineProperty(globalThis, 'navigator', origNav);
    } else {
      delete globalThis.navigator;
    }
    delete globalThis.Audio;
  }
});

test('audio_path: null tiene precedencia sobre claves legacy y .apack emite onTimeUpdate', async () => {
  const { buildApackArchive } = await import('../src/audio/apack-loader.ts');
  const {
    AUDIO_MANIFEST,
    hasAudioAsset,
    resolveAudioUrl,
    playAudioAssetById,
    stopAnyActiveAudio,
    resetAudioStateForTests
  } = await import('../src/audio/index.ts');

  const nullId = '__test_null_audio_path__';
  AUDIO_MANIFEST.entries[nullId] = {
    id: nullId,
    file: 'public/audio/vowel-a.wav',
    audio_path: null,
    jp: 'っ',
    reading: 'っ',
    romaji: '',
    durationMs: 0,
    sha256: 'nullhash',
    origin: 'ninguno',
    reviewStatus: 'sin revisar',
    license: 'none',
    bundleUrl: '/audio/bundles/legacy.tar',
    bundleEntry: 'legacy.mp3',
    apackOpusUrl: '/audio/packs/legacy.opus.apack',
    apackEntry: 'legacy'
  };

  const origWindow = globalThis.window;
  const origFetch = globalThis.fetch;
  const apackId = '__test_apack_timeupdate__';
  const apackBuf = buildApackArchive('opus', [{ id: 't-clip', bytes: new Uint8Array([1, 2, 3, 4]) }]);

  class TimeMockAudioContext {
    constructor() {
      this.state = 'running';
      this.currentTime = 0;
      this.destination = {};
    }
    resume() {
      this.state = 'running';
      return Promise.resolve();
    }
    decodeAudioData() {
      return Promise.resolve({ duration: 0.5 });
    }
    createBufferSource() {
      return {
        buffer: null,
        onended: null,
        connect() {},
        start: () => {
          this.currentTime = 0.12;
        },
        stop() {},
        disconnect() {}
      };
    }
  }

  globalThis.window = {
    AudioContext: TimeMockAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {}
  };
  globalThis.fetch = async () => new Response(apackBuf.slice(0), { status: 200 });

  AUDIO_MANIFEST.entries[apackId] = {
    id: apackId,
    file: '',
    jp: 'あ',
    reading: 'あ',
    romaji: 'a',
    durationMs: 500,
    sha256: 'tu001',
    origin: 'sintesis-local',
    reviewStatus: 'sin revisar',
    license: 'Gemini',
    apackOpusUrl: '/audio/packs/timeupdate.opus.apack',
    apackEntry: 't-clip',
    apackPackId: 'test-tu'
  };

  try {
    assert.equal(hasAudioAsset(nullId), false, 'audio_path: null debe devolver hasAudioAsset false incluso con bundleUrl/apackOpusUrl');
    assert.equal(resolveAudioUrl(nullId), undefined, 'audio_path: null debe devolver resolveAudioUrl undefined');

    resetAudioStateForTests();
    const updates = [];
    const started = playAudioAssetById(apackId, {
      onTimeUpdate: (ms) => updates.push(ms)
    });
    assert.equal(started, true);
    await new Promise((r) => setTimeout(r, 95));
    stopAnyActiveAudio();
    assert.ok(updates.length >= 1, `onTimeUpdate debe dispararse durante reproducción .apack (recibido ${updates.length})`);
  } finally {
    delete AUDIO_MANIFEST.entries[nullId];
    delete AUDIO_MANIFEST.entries[apackId];
    stopAnyActiveAudio();
    resetAudioStateForTests();
    globalThis.window = origWindow;
    globalThis.fetch = origFetch;
  }
});
