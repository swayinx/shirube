import test from 'node:test';
import assert from 'node:assert/strict';

test('Sistema de audio: voz única y consistente en toda la aplicación sin bifurcar a WAV para vocales', async () => {
  let spokenUtterances = [];
  let audioContextResumed = false;
  let speechSynthesisResumed = false;

  class FakeSpeechSynthesisUtterance {
    constructor(text) {
      this.text = text;
      this.lang = '';
      this.rate = 1;
      this.voice = null;
      this.onstart = null;
      this.onerror = null;
    }
  }

  const mockVoices = [
    { name: 'David (English)', lang: 'en-US' },
    { name: 'Google 日本語', lang: 'ja-JP' },
    { name: 'Kyoko', lang: 'ja-JP' }
  ];

  const fakeSpeechSynthesis = {
    paused: false,
    speaking: false,
    resume() {
      speechSynthesisResumed = true;
      fakeSpeechSynthesis.paused = false;
    },
    cancel() {
      fakeSpeechSynthesis.speaking = false;
    },
    getVoices() {
      return mockVoices;
    },
    speak(utterance) {
      spokenUtterances.push(utterance);
      fakeSpeechSynthesis.speaking = true;
      if (typeof utterance.onstart === 'function') {
        utterance.onstart();
      }
    }
  };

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

  // Establecer entorno global simulado
  const origWindow = globalThis.window;
  const origDoc = globalThis.document;

  globalThis.window = {
    speechSynthesis: fakeSpeechSynthesis,
    SpeechSynthesisUtterance: FakeSpeechSynthesisUtterance,
    AudioContext: FakeAudioContext,
    addEventListener: () => {},
    removeEventListener: () => {}
  };

  const {
    resolveJapaneseVoice,
    playUnifiedItemAudio,
    unlockAudioOnUserGesture,
    resetCachedJapaneseVoice,
    stopAnyActiveAudio
  } = await import('../src/audio/index.ts');

  resetCachedJapaneseVoice();

  // 1. Verificar selección determinista de la voz canónica uniforme
  const canonicalVoice = resolveJapaneseVoice();
  assert(canonicalVoice !== null, 'Debe resolver una voz japonesa');
  assert.equal(canonicalVoice.name, 'Google 日本語', 'Debe seleccionar determinísticamente la voz canónica');

  // 2. Probar reproducción de una vocal (vowel-a) que antes bifurcaba a WAV grabado por 'revisado-fuente'
  spokenUtterances = [];
  playUnifiedItemAudio(
    {
      id: 'vowel-a',
      jp: 'あ',
      reading: 'あ',
      audioAssetId: 'vowel-a'
    },
    { force: true }
  );

  assert.equal(spokenUtterances.length, 1, 'vowel-a debe usar TTS con la voz unificada');
  assert.equal(spokenUtterances[0].voice?.name, 'Google 日本語', 'La vocal debe usar la voz canónica');
  assert.equal(spokenUtterances[0].text, 'あ');

  // 3. Probar reproducción de un kana consonante (kana-ka)
  spokenUtterances = [];
  playUnifiedItemAudio(
    {
      id: 'kana-ka',
      jp: 'か',
      reading: 'か',
      audioAssetId: 'kana-ka'
    },
    { force: true }
  );

  assert.equal(spokenUtterances.length, 1, 'kana-ka debe usar TTS con la voz unificada');
  assert.equal(spokenUtterances[0].voice?.name, 'Google 日本語', 'El kana consonante debe usar EXACTAMENTE la misma voz que la vocal');

  // 4. Probar reproducción de una palabra del vocabulario (word-watashi)
  spokenUtterances = [];
  playUnifiedItemAudio(
    {
      id: 'word-watashi',
      jp: 'わたし',
      reading: 'わたし',
      audioAssetId: 'word-watashi'
    },
    { force: true }
  );

  assert.equal(spokenUtterances.length, 1, 'word-watashi debe usar TTS con la voz unificada');
  assert.equal(spokenUtterances[0].voice?.name, 'Google 日本語', 'El vocabulario debe usar EXACTAMENTE la misma voz');

  // 5. Autoplay sin doble reproducción al interactuar el usuario:
  // Al presentar una ficha con autoPlay: true, si el audio se reproduce (onstart), una interacción posterior no lo duplica.
  spokenUtterances = [];
  playUnifiedItemAudio(
    {
      id: 'kana-sa',
      jp: 'さ',
      reading: 'さ',
      audioAssetId: 'kana-sa'
    },
    { autoPlay: true, force: true }
  );
  assert.equal(spokenUtterances.length, 1, 'Autoplay debe disparar la emisión de la ficha presentada');
  // Simular click o tecleo del usuario tras presentar la ficha
  unlockAudioOnUserGesture();
  assert.equal(spokenUtterances.length, 1, 'La interacción del usuario no debe duplicar la reproducción de la ficha');

  // 6. Resiliencia ante restricciones de autoplay: si el navegador bloqueó la emisión (speaking = false y sin onstart)
  fakeSpeechSynthesis.speaking = false;
  fakeSpeechSynthesis.speak = (utterance) => {
    // Simular que el navegador retiene la emisión por autoplay policy
    spokenUtterances.push(utterance);
    // No invoca onstart de inmediato (bloqueado)
    fakeSpeechSynthesis.speaking = false;
  };

  spokenUtterances = [];
  playUnifiedItemAudio(
    {
      id: 'kana-ta',
      jp: 'た',
      reading: 'た',
      audioAssetId: 'kana-ta'
    },
    { autoPlay: true, force: true }
  );

  // Al llegar el gesto del usuario, se desbloquea y reproduce la ficha pendiente
  unlockAudioOnUserGesture();
  assert.equal(spokenUtterances.length, 2, 'El gesto del usuario debe reproducir la ficha que quedó bloqueada por autoplay');

  // Un segundo gesto no debe volver a reproducirla
  unlockAudioOnUserGesture();
  assert.equal(spokenUtterances.length, 2, 'Un gesto posterior no debe reproducir ítems ya despachados');

  // 7. Parar audio activo limpia emisiones y estado
  stopAnyActiveAudio();
  assert.equal(fakeSpeechSynthesis.speaking, false, 'stopAnyActiveAudio debe cancelar cualquier audio activo');

  // 8. Respaldo determinista a WAV cuando el navegador carece de voces japonesas:
  // Si las voces del SO están cargadas pero ninguna es japonesa (ej. solo inglés),
  // no debe emitir TTS con voz en inglés sino recurrir al WAV correspondiente sin fallos.
  const englishOnlyVoices = [
    { name: 'David (English)', lang: 'en-US' },
    { name: 'Zira (English)', lang: 'en-US' }
  ];
  fakeSpeechSynthesis.getVoices = () => englishOnlyVoices;
  resetCachedJapaneseVoice();

  assert.equal(resolveJapaneseVoice(), null, 'No debe resolver voz japonesa si el SO carece de ella');

  let wavAudioCreatedUrl = null;
  let wavAudioPlayed = false;
  class FakeAudioPlayer {
    constructor(url) {
      wavAudioCreatedUrl = url;
      this.onended = null;
    }
    play() {
      wavAudioPlayed = true;
      return Promise.resolve();
    }
    pause() {}
  }
  globalThis.Audio = FakeAudioPlayer;

  spokenUtterances = [];
  playUnifiedItemAudio(
    {
      id: 'vowel-a',
      jp: 'あ',
      reading: 'あ',
      audioAssetId: 'vowel-a'
    },
    { force: true }
  );

  assert.equal(spokenUtterances.length, 0, 'No debe emitir TTS si no hay voz japonesa en el navegador');
  assert.equal(wavAudioPlayed, true, 'Debe reproducir el archivo WAV de respaldo');
  assert(wavAudioCreatedUrl?.includes('vowel-a'), 'Debe cargar el asset de audio correspondiente');

  // Restaurar entorno
  globalThis.window = origWindow;
  globalThis.document = origDoc;
  delete globalThis.Audio;
});
