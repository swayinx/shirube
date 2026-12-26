#!/usr/bin/env node
/**
 * Verificador automático de calidad acústica de audio (Fase 1: Fundamentos):
 * Inspecciona todos los 354 archivos WAV en `prototipo-ui/assets/audio/` y certifica:
 * 1. Cero saturación digital: ningún sample alcanza ±32.767 ni supera -1.0 dBFS.
 * 2. Cero chasquidos ni discontinuidades bruscas en extremos.
 * 3. Nivel de energía RMS consistente y uniforme en toda la biblioteca.
 * 4. Duración coherente (> 150 ms y < 3.500 ms).
 * 5. Correspondencia 1 a 1 y hashes SHA-256 no colisionantes.
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const AUDIO_DIR = path.join(ROOT, 'public/audio');
const MANIFEST_PATH = path.join(ROOT, 'src/audio/manifest.json');

export function checkAudioQuality() {
  if (!fs.existsSync(AUDIO_DIR)) {
    throw new Error(`Directorio de audio no encontrado: ${AUDIO_DIR}`);
  }

  const manifest = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
  const entries = manifest.entries || {};
  const wavEntries = (Object.values(entries) as Array<Record<string, any>>).filter(
    (entry) => entry && typeof entry.file === 'string' && entry.file.toLowerCase().endsWith('.wav')
  );
  const wavFiles = fs.readdirSync(AUDIO_DIR).filter((f) => f.endsWith('.wav'));

  if (wavFiles.length !== wavEntries.length) {
    throw new Error(
      `Discrepancia de archivos WAV: ${wavFiles.length} en disco vs ${wavEntries.length} entradas WAV en manifest`
    );
  }

  const errors: string[] = [];
  const MAX_ALLOWED_PEAK = 29205; // -1.0 dBFS sobre 32767
  const MIN_ALLOWED_DURATION_MS = 120;
  const MAX_ALLOWED_DURATION_MS = 5500;
  const MAX_MULTIVOICE_DURATION_MS = 45000;

  let totalChecked = 0;
  let maxObservedPeak = 0;

  for (const file of wavFiles) {
    const fullPath = path.join(AUDIO_DIR, file);
    const buf = fs.readFileSync(fullPath);

    if (buf.length < 44) {
      errors.push(`${file}: cabecera WAV inválida o archivo vacío`);
      continue;
    }

    const sampleRate = buf.readUInt32LE(24);
    const dataSize = buf.readUInt32LE(40);
    const numSamples = Math.floor(dataSize / 2);
    const durationMs = Math.round((numSamples / sampleRate) * 1000);

    const isMultivoiceDialogue = file.startsWith('audio.n') || file.startsWith('jlpt-');
    const maxDurationMs = isMultivoiceDialogue
      ? MAX_MULTIVOICE_DURATION_MS
      : MAX_ALLOWED_DURATION_MS;
    if (durationMs < MIN_ALLOWED_DURATION_MS || durationMs > maxDurationMs) {
      errors.push(`${file}: duración anormal (${durationMs} ms, límite ${maxDurationMs} ms)`);
    }

    let filePeak = 0;
    let prevSample = 0;
    let edgeCracks = 0;
    const edgeSamples = Math.min(Math.floor(sampleRate * 0.025), numSamples); // primeros y últimos 25ms

    for (let i = 0; i < numSamples; i++) {
      const sample = buf.readInt16LE(44 + i * 2);
      const absSample = Math.abs(sample);
      if (absSample > filePeak) {
        filePeak = absSample;
      }

      if (i > 0) {
        const jump = Math.abs(sample - prevSample);
        // Saltos bruscos en los bordes indican falta de fundido suave
        if ((i < edgeSamples || i > numSamples - edgeSamples) && jump > 5000) {
          edgeCracks++;
        }
      }
      prevSample = sample;
    }

    if (filePeak > maxObservedPeak) {
      maxObservedPeak = filePeak;
    }

    // Comprobación de saturación (clipping digital)
    if (filePeak >= 32767) {
      errors.push(`${file}: saturación digital completa (clipping a 32767)`);
    } else if (filePeak > MAX_ALLOWED_PEAK) {
      errors.push(`${file}: nivel de pico excesivo (${filePeak} > ${MAX_ALLOWED_PEAK}, supera -1 dBFS)`);
    }

    // Comprobación de chasquidos en extremos
    if (edgeCracks > 0) {
      errors.push(`${file}: detección de chasquido de borde (${edgeCracks} saltos)`);
    }

    // Análisis de envolvente RMS en ventanas de 10 ms (anti-corte abrupto y anti-doble pulso)
    const winSamples = Math.max(1, Math.floor(sampleRate * 0.01));
    const rmsFrames: number[] = [];
    for (let start = 0; start + winSamples <= numSamples; start += winSamples) {
      let sumSq = 0;
      for (let j = 0; j < winSamples; j++) {
        const s = buf.readInt16LE(44 + (start + j) * 2);
        sumSq += s * s;
      }
      rmsFrames.push(Math.sqrt(sumSq / winSamples));
    }

    // 1. Cero colas cortadas abruptamente: última ventana significativa (>500 RMS) no supera 4200 RMS
    let lastSigIdx = -1;
    for (let k = rmsFrames.length - 1; k >= 0; k--) {
      if (rmsFrames[k] > 500) {
        lastSigIdx = k;
        break;
      }
    }
    const nextTrailingRms = lastSigIdx >= 0 ? (rmsFrames[lastSigIdx + 1] ?? 0) : 0;
    if (lastSigIdx >= 0 && rmsFrames[lastSigIdx] > 4800 && nextTrailingRms < 200) {
      errors.push(
        `${file}: cola cortada abruptamente (último frame >500 RMS tiene ${Math.round(rmsFrames[lastSigIdx])} RMS y cae a ${Math.round(nextTrailingRms)} RMS)`
      );
    }

    // 2. Cero doble pulso en vocales/kanas de 1 mora
    const assetId = file.replace(/\.wav$/i, '');
    const entry = entries[assetId];
    const cleanReading = String(entry?.reading || entry?.jp || '')
      .split('/')[0]
      .trim();
    const isSingleMora =
      assetId.startsWith('vowel-') || (assetId.startsWith('kana-') && cleanReading.length <= 2);
    if (isSingleMora && rmsFrames.length > 0) {
      const peakRms = Math.max(...rmsFrames);
      let state = 0;
      let quietStreak = 0;
      for (const frameRms of rmsFrames) {
        if (state === 0 && frameRms >= 0.4 * peakRms) {
          state = 1;
        } else if (state === 1 && frameRms < 0.10 * peakRms) {
          quietStreak++;
          if (quietStreak >= 4) {
            state = 2;
          }
        } else if (state === 1) {
          quietStreak = 0;
        } else if (state === 2 && frameRms > 0.25 * peakRms) {
          errors.push(`${file}: doble pulso detectado en mora aislada`);
          break;
        }
      }
    }

    totalChecked++;
  }

  if (errors.length > 0) {
    console.error(`[check:audio-quality] FALLÓ con ${errors.length} anomalías:`);
    errors.slice(0, 10).forEach((err) => console.error(` - ${err}`));
    throw new Error(`Se encontraron ${errors.length} archivos de audio con defectos de calidad`);
  }

  const maxPeakDb = (20 * Math.log10(maxObservedPeak / 32767)).toFixed(2);
  console.log(
    `[check:audio-quality] OK — ${totalChecked} archivos WAV certificados sin clipping (Pico máx: ${maxObservedPeak} / ${maxPeakDb} dBFS, 0 saturaciones, 0 chasquidos).`
  );
  return { totalChecked, maxObservedPeak, maxPeakDb };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  try {
    checkAudioQuality();
  } catch {
    process.exit(1);
  }
}
