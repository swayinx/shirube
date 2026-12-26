import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Download,
  FileJson,
  FileText,
  Mic,
  Save,
  Square,
  Trash2
} from 'lucide-react';
import {
  MANUAL_REVIEW_NOTICE_ES,
  OUTPUT_BANDS,
  buildOutputExportJson,
  buildOutputExportMarkdown,
  downloadBlobFile,
  downloadTextFile,
  getOutputRubricBand,
  getPromptsForBand,
  type OutputBand,
  type OutputSubmission
} from '../learning/output-export';
import {
  buildPortfolioExportJson,
  buildPortfolioExportMarkdown,
  deleteOutputSubmission,
  loadOutputSubmissions,
  saveOutputSubmission,
  type StoredOutputSubmission
} from '../learning/output-store';
import Jp from './Jp';

export interface GuidedOutputPanelProps {
  onBack?: () => void;
  initialBand?: 'F' | 'N5' | 'N4' | 'N3' | 'N2' | 'N1';
}

interface RecordedAudioState {
  blob: Blob;
  url: string;
  mimeType: string;
  extension: string;
}

function getAudioExtension(mimeType: string): string {
  const lower = mimeType.toLowerCase();
  if (lower.includes('ogg')) return 'ogg';
  if (lower.includes('mp4') || lower.includes('m4a')) return 'm4a';
  if (lower.includes('wav')) return 'wav';
  return 'webm';
}

function supportsLocalRecording(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices?.getUserMedia) &&
    typeof MediaRecorder !== 'undefined'
  );
}

function createSubmissionId(promptId: string): string {
  const stamp = Date.now().toString(36);
  return `out-${promptId}-${stamp}`;
}

function stopMediaStream(stream: MediaStream | null) {
  if (!stream) return;
  for (const track of stream.getTracks()) {
    track.stop();
  }
}

export default function GuidedOutputPanel({
  onBack,
  initialBand = 'N5'
}: GuidedOutputPanelProps) {
  const [selectedBand, setSelectedBand] = useState<OutputBand>(initialBand);
  const prompts = useMemo(() => getPromptsForBand(selectedBand), [selectedBand]);
  const rubric = useMemo(() => getOutputRubricBand(selectedBand), [selectedBand]);

  const [selectedPromptId, setSelectedPromptId] = useState<string>(
    () => getPromptsForBand(initialBand)[0]?.id ?? ''
  );
  const [writtenResponse, setWrittenResponse] = useState('');
  const [learnerNoteEs, setLearnerNoteEs] = useState('');
  const [rubricOpen, setRubricOpen] = useState(false);

  const [isRecording, setIsRecording] = useState(false);
  const [recordedAudio, setRecordedAudio] = useState<RecordedAudioState | null>(null);
  const [recordingError, setRecordingError] = useState<string | null>(null);
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [portfolio, setPortfolio] = useState<StoredOutputSubmission[]>([]);
  const [portfolioOpen, setPortfolioOpen] = useState(false);

  useEffect(() => {
    let active = true;
    void loadOutputSubmissions().then((rows) => {
      if (active) setPortfolio(rows);
    });
    return () => {
      active = false;
    };
  }, []);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioUrlRef = useRef<string | null>(null);
  const mountedRef = useRef(true);

  const canRecordLocally = useMemo(() => supportsLocalRecording(), []);

  const activePrompt = useMemo(() => {
    return prompts.find((item) => item.id === selectedPromptId) ?? prompts[0];
  }, [prompts, selectedPromptId]);

  useEffect(() => {
    audioUrlRef.current = recordedAudio?.url ?? null;
  }, [recordedAudio]);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state !== 'inactive'
      ) {
        mediaRecorderRef.current.stop();
      }
      mediaRecorderRef.current = null;
      stopMediaStream(mediaStreamRef.current);
      mediaStreamRef.current = null;
      if (audioUrlRef.current && typeof URL !== 'undefined') {
        URL.revokeObjectURL(audioUrlRef.current);
        audioUrlRef.current = null;
      }
    };
  }, []);

  function clearRecordedAudio() {
    if (recordedAudio && typeof URL !== 'undefined') {
      URL.revokeObjectURL(recordedAudio.url);
    }
    setRecordedAudio(null);
    setExportStatus(null);
  }

  function handleSelectBand(band: OutputBand) {
    if (band === selectedBand) return;
    setSelectedBand(band);
    const nextPrompts = getPromptsForBand(band);
    setSelectedPromptId(nextPrompts[0]?.id ?? '');
    setExportStatus(null);
  }

  async function handleStartRecording() {
    if (!canRecordLocally) {
      setRecordingError(
        'Este navegador no admite grabación local de audio. Puedes redactar y exportar tu respuesta escrita.'
      );
      return;
    }

    setRecordingError(null);
    setExportStatus(null);

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!mountedRef.current) {
        stopMediaStream(stream);
        return;
      }
      mediaStreamRef.current = stream;

      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        audioChunksRef.current = [];
        setIsRecording(false);
        stopMediaStream(mediaStreamRef.current);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setRecordingError(
          'Ocurrió un error al grabar audio localmente. Ningún archivo se envió a servidores externos.'
        );
      };

      recorder.onstop = () => {
        const mimeType =
          recorder.mimeType ||
          audioChunksRef.current[0]?.type ||
          'audio/webm';
        const blob = new Blob(audioChunksRef.current, { type: mimeType });
        audioChunksRef.current = [];
        stopMediaStream(mediaStreamRef.current);
        mediaStreamRef.current = null;
        mediaRecorderRef.current = null;
        setIsRecording(false);

        if (blob.size === 0) {
          setRecordingError(
            'La grabación quedó vacía. Verifica el micrófono e inténtalo nuevamente.'
          );
          return;
        }

        if (audioUrlRef.current && typeof URL !== 'undefined') {
          URL.revokeObjectURL(audioUrlRef.current);
        }

        const url = URL.createObjectURL(blob);
        setRecordedAudio({
          blob,
          url,
          mimeType,
          extension: getAudioExtension(mimeType)
        });
      };

      recorder.start();
      setIsRecording(true);
    } catch (error) {
      stopMediaStream(mediaStreamRef.current);
      mediaStreamRef.current = null;
      mediaRecorderRef.current = null;
      setIsRecording(false);

      const errorName =
        error instanceof Error ? error.name : '';
      if (errorName === 'NotAllowedError' || errorName === 'PermissionDeniedError') {
        setRecordingError(
          'Permiso de micrófono denegado. No se grabó ni se envió audio. Puedes continuar solo con texto.'
        );
      } else if (errorName === 'NotFoundError') {
        setRecordingError(
          'No se detectó un micrófono disponible en este dispositivo.'
        );
      } else {
        setRecordingError(
          'No se pudo iniciar la grabación local de audio en este navegador.'
        );
      }
    }
  }

  function handleStopRecording() {
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      stopMediaStream(mediaStreamRef.current);
      mediaStreamRef.current = null;
      setIsRecording(false);
    }
  }

  function buildSubmission(): OutputSubmission | null {
    if (!activePrompt) return null;
    return {
      id: createSubmissionId(activePrompt.id),
      prompt: activePrompt,
      writtenResponse,
      submittedAt: new Date().toISOString(),
      hasAudio: Boolean(recordedAudio),
      audioMimeType: recordedAudio?.mimeType ?? null,
      audioSizeBytes: recordedAudio?.blob.size ?? null,
      learnerNoteEs: learnerNoteEs.trim() || undefined
    };
  }

  const hasContent = writtenResponse.trim().length > 0 || Boolean(recordedAudio);
  const charCount = Array.from(writtenResponse).length;

  function handleExportMarkdown() {
    const submission = buildSubmission();
    if (!submission) return;
    const content = buildOutputExportMarkdown(submission, rubric);
    const ok = downloadTextFile(
      `${submission.prompt.id}.md`,
      content,
      'text/markdown;charset=utf-8'
    );
    setExportStatus(
      ok
        ? 'Archivo Markdown exportado. Recuerda enviarlo a revisión externa o autoevaluarte con la rúbrica.'
        : 'La descarga no está disponible en este entorno.'
    );
  }

  function handleExportJson() {
    const submission = buildSubmission();
    if (!submission) return;
    const content = buildOutputExportJson(submission, rubric);
    const ok = downloadTextFile(
      `${submission.prompt.id}.json`,
      content,
      'application/json;charset=utf-8'
    );
    setExportStatus(
      ok
        ? 'Archivo JSON exportado sin puntuación automática.'
        : 'La descarga no está disponible en este entorno.'
    );
  }

  async function handleSaveToPortfolio() {
    const submission = buildSubmission();
    if (!submission) return;
    const record: StoredOutputSubmission = {
      ...submission,
      audioBlob: recordedAudio?.blob ?? null
    };
    try {
      await saveOutputSubmission(record);
      const updated = await loadOutputSubmissions();
      setPortfolio(updated);
      setPortfolioOpen(true);
      setExportStatus('Entrega guardada en tu portafolio local (IndexedDB). No altera FSRS.');
    } catch {
      setExportStatus('No se pudo guardar la entrega en almacenamiento local.');
    }
  }

  async function handleDeleteFromPortfolio(id: string) {
    try {
      await deleteOutputSubmission(id);
      setPortfolio((prev) => prev.filter((item) => item.id !== id));
    } catch {
      setExportStatus('No se pudo eliminar la entrega guardada.');
    }
  }

  function handleExportPortfolioJson() {
    const ok = downloadTextFile(
      'shirube-portafolio-output.json',
      buildPortfolioExportJson(portfolio),
      'application/json;charset=utf-8'
    );
    setExportStatus(
      ok
        ? `Portafolio exportado en JSON (${portfolio.length} entregas).`
        : 'La descarga no está disponible en este entorno.'
    );
  }

  function handleExportPortfolioMarkdown() {
    const ok = downloadTextFile(
      'shirube-portafolio-output.md',
      buildPortfolioExportMarkdown(portfolio),
      'text/markdown;charset=utf-8'
    );
    setExportStatus(
      ok
        ? `Portafolio exportado en Markdown (${portfolio.length} entregas).`
        : 'La descarga no está disponible en este entorno.'
    );
  }

  function handleDownloadAudio() {
    if (!recordedAudio || !activePrompt) return;
    const ok = downloadBlobFile(
      `${activePrompt.id}-audio.${recordedAudio.extension}`,
      recordedAudio.blob
    );
    setExportStatus(
      ok
        ? 'Audio local descargado desde memoria.'
        : 'No fue posible descargar el audio en este entorno.'
    );
  }

  return (
    <section
      aria-label="Producción libre guiada"
      className="max-w-3xl mx-auto space-y-6 text-ink"
    >
      <header className="space-y-2 border-b border-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-xl font-bold text-ink">
            Producción libre guiada
          </h1>
          {onBack ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-sm border border-line bg-paper text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Volver</span>
            </button>
          ) : null}
        </div>
        <p className="text-sm text-muted">
          {MANUAL_REVIEW_NOTICE_ES}. Esta práctica no califica automáticamente ni modifica tu progreso FSRS.
        </p>
      </header>

      <div className="space-y-4">
        <div className="space-y-2">
          <div className="text-xs font-bold uppercase tracking-wide text-muted">
            Banda
          </div>
          <div
            role="group"
            aria-label="Seleccionar banda"
            className="flex flex-wrap gap-2"
          >
            {OUTPUT_BANDS.map((band) => {
              const active = selectedBand === band;
              return (
                <button
                  key={band}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleSelectBand(band)}
                  className={`px-3 py-1.5 text-sm border rounded-[var(--r-sm)] cursor-pointer transition-colors ${
                    active
                      ? 'bg-brand text-brand-ink border-brand font-bold'
                      : 'bg-paper text-ink border-line hover:border-brand'
                  }`}
                >
                  {band}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-muted">{rubric.jfLabelEs}</p>
        </div>

        <div className="space-y-2">
          <label
            htmlFor="guided-output-prompt"
            className="block text-xs font-bold uppercase tracking-wide text-muted"
          >
            Consigna
          </label>
          <select
            id="guided-output-prompt"
            value={activePrompt?.id ?? ''}
            onChange={(event) => {
              setSelectedPromptId(event.target.value);
              setExportStatus(null);
            }}
            className="w-full px-3 py-2 text-sm border border-line bg-paper text-ink rounded-[var(--r-sm)] focus:outline-none focus:border-brand"
          >
            {prompts.map((prompt) => (
              <option key={prompt.id} value={prompt.id}>
                {prompt.mode === 'speaking' ? 'Habla' : 'Escritura'} — {prompt.registerEs}: {prompt.scenarioEs}
              </option>
            ))}
          </select>
        </div>

        {activePrompt ? (
          <div className="p-4 border border-line bg-paper rounded-[var(--r-card)] space-y-2">
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted">
              <span className="font-bold text-ink">
                {activePrompt.mode === 'speaking'
                  ? 'Modalidad: habla'
                  : 'Modalidad: escritura'}
              </span>
              <span>·</span>
              <span>Registro: {activePrompt.registerEs}</span>
            </div>
            <p className="text-sm text-ink leading-relaxed">
              {activePrompt.promptEs}
            </p>
            <p className="text-xs text-muted">
              Escenario: {activePrompt.scenarioEs}
            </p>
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <div className="flex items-baseline justify-between gap-2">
          <label
            htmlFor="guided-output-response"
            className="text-xs font-bold uppercase tracking-wide text-muted"
          >
            Tu respuesta escrita
          </label>
          <span className="text-xs text-muted font-mono">
            {charCount} {charCount === 1 ? 'carácter' : 'caracteres'}
          </span>
        </div>
        <textarea
          id="guided-output-response"
          lang="ja"
          rows={6}
          value={writtenResponse}
          onChange={(event) => {
            setWrittenResponse(event.target.value);
            setExportStatus(null);
          }}
          placeholder="Escribe aquí tu respuesta en japonés usando tu teclado IME..."
          className="w-full p-3 text-base font-jp border border-line bg-paper text-ink rounded-[var(--r-sm)] focus:outline-none focus:border-brand leading-relaxed resize-y"
        />
        {writtenResponse.trim().length > 0 ? (
          <div className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-1">
            <div className="text-xs text-muted">Vista de lectura</div>
            <Jp as="p" className="text-base text-ink whitespace-pre-wrap break-words leading-relaxed">
              {writtenResponse}
            </Jp>
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <label
          htmlFor="guided-output-note"
          className="block text-xs font-bold uppercase tracking-wide text-muted"
        >
          Nota opcional para quien revise
        </label>
        <input
          id="guided-output-note"
          type="text"
          value={learnerNoteEs}
          onChange={(event) => setLearnerNoteEs(event.target.value)}
          placeholder="Ejemplo: duda con una partícula o grado de cortesía"
          className="w-full px-3 py-2 text-sm border border-line bg-paper text-ink rounded-[var(--r-sm)] focus:outline-none focus:border-brand"
        />
      </div>

      <div className="p-4 border border-line bg-paper rounded-[var(--r-card)] space-y-3">
        <div className="space-y-1">
          <h2 className="text-sm font-bold text-ink">
            Audio local opcional (solo en memoria)
          </h2>
          <p className="text-xs text-muted">
            Tu grabación permanece en este navegador y nunca se sube a servidores externos.
          </p>
        </div>

        {canRecordLocally ? (
          <div className="flex flex-wrap items-center gap-2">
            {isRecording ? (
              <button
                type="button"
                onClick={handleStopRecording}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-bold bg-danger text-brand-ink rounded-[var(--r-sm)] cursor-pointer"
              >
                <Square className="w-3.5 h-3.5" />
                <span>Detener grabación</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={handleStartRecording}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-line bg-canvas text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer"
              >
                <Mic className="w-4 h-4 text-ink" />
                <span>{recordedAudio ? 'Grabar de nuevo' : 'Grabar audio'}</span>
              </button>
            )}

            {recordedAudio ? (
              <>
                <button
                  type="button"
                  onClick={handleDownloadAudio}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-line bg-canvas text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>Descargar audio</span>
                </button>
                <button
                  type="button"
                  onClick={clearRecordedAudio}
                  className="inline-flex items-center gap-1.5 px-3 py-2 text-sm border border-line bg-canvas text-muted hover:text-danger rounded-[var(--r-sm)] cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  <span>Eliminar audio</span>
                </button>
              </>
            ) : null}
          </div>
        ) : (
          <p className="text-xs text-warn">
            Tu navegador no admite grabación local de audio. Puedes continuar con tu respuesta escrita y exportarla.
          </p>
        )}

        {isRecording ? (
          <p className="text-xs text-warn font-bold">
            Grabando audio localmente en memoria...
          </p>
        ) : null}

        {recordedAudio && !isRecording ? (
          <div className="space-y-1.5">
            <p className="text-xs text-ok font-bold">
              Audio listo en memoria ({recordedAudio.mimeType}).
            </p>
            <audio controls src={recordedAudio.url} className="w-full" />
          </div>
        ) : null}

        {recordingError ? (
          <p className="text-xs text-danger" role="alert">
            {recordingError}
          </p>
        ) : null}
      </div>

      <div className="border border-line bg-paper rounded-[var(--r-card)]">
        <button
          type="button"
          aria-expanded={rubricOpen}
          onClick={() => setRubricOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold text-ink cursor-pointer"
        >
          <span>Rúbrica analítica ({rubric.cefrLevel} · 4 criterios)</span>
          {rubricOpen ? (
            <ChevronUp className="w-4 h-4 text-muted" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted" />
          )}
        </button>

        {rubricOpen ? (
          <div className="px-4 pb-4 space-y-4 border-t border-line pt-4">
            <p className="text-xs text-muted">{rubric.summaryEs}</p>
            <div className="space-y-3">
              {rubric.criteria.map((criterion) => (
                <div
                  key={criterion.id}
                  className="p-3 border border-line bg-canvas rounded-[var(--r-sm)] space-y-2 text-xs"
                >
                  <div className="font-bold text-ink">{criterion.labelEs}</div>
                  <p className="text-muted leading-relaxed">
                    {criterion.descriptorEs}
                  </p>
                  <ul className="space-y-1 text-ink pl-4 list-disc">
                    <li>
                      <span className="text-ok font-bold">Logrado:</span>{' '}
                      {criterion.qualitativeLevelsEs.logrado}
                    </li>
                    <li>
                      <span className="text-warn font-bold">En proceso:</span>{' '}
                      {criterion.qualitativeLevelsEs.enProceso}
                    </li>
                    <li>
                      <span className="text-danger font-bold">Requiere apoyo:</span>{' '}
                      {criterion.qualitativeLevelsEs.requiereApoyo}
                    </li>
                  </ul>
                </div>
              ))}
            </div>
          </div>
        ) : null}
      </div>

      <div className="space-y-3 pt-2 border-t border-line">
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={!hasContent}
            onClick={() => {
              void handleSaveToPortfolio();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold bg-brand text-brand-ink rounded-[var(--r-sm)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Save className="w-4 h-4" />
            <span>Guardar en portafolio</span>
          </button>

          <button
            type="button"
            disabled={!hasContent}
            onClick={handleExportMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-bold border border-line bg-paper text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileText className="w-4 h-4" />
            <span>Exportar Markdown</span>
          </button>

          <button
            type="button"
            disabled={!hasContent}
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm border border-line bg-paper text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <FileJson className="w-4 h-4" />
            <span>Exportar JSON</span>
          </button>
        </div>

        {!hasContent ? (
          <p className="text-xs text-muted">
            Escribe tu respuesta o graba un audio local para guardar o exportar.
          </p>
        ) : null}

        {exportStatus ? (
          <p className="text-xs text-ok font-bold" role="status">
            {exportStatus}
          </p>
        ) : null}
      </div>

      <div className="border border-line bg-paper rounded-[var(--r-card)]">
        <button
          type="button"
          aria-expanded={portfolioOpen}
          onClick={() => setPortfolioOpen((prev) => !prev)}
          className="w-full flex items-center justify-between gap-2 px-4 py-3 text-left text-sm font-bold text-ink cursor-pointer"
        >
          <span>Portafolio guardado localmente ({portfolio.length})</span>
          {portfolioOpen ? (
            <ChevronUp className="w-4 h-4 text-muted" />
          ) : (
            <ChevronDown className="w-4 h-4 text-muted" />
          )}
        </button>

        {portfolioOpen ? (
          <div className="px-4 pb-4 space-y-3 border-t border-line pt-4">
            {portfolio.length === 0 ? (
              <p className="text-xs text-muted">
                Aún no tienes entregas guardadas en este navegador.
              </p>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={handleExportPortfolioMarkdown}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-line bg-canvas text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Exportar todo (MD)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleExportPortfolioJson}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold border border-line bg-canvas text-ink hover:border-brand rounded-[var(--r-sm)] cursor-pointer"
                  >
                    <FileJson className="w-3.5 h-3.5" />
                    <span>Exportar todo (JSON)</span>
                  </button>
                </div>

                <ul className="space-y-2">
                  {portfolio.map((entry) => (
                    <li
                      key={entry.id}
                      className="flex flex-wrap items-start justify-between gap-2 p-3 border border-line bg-canvas rounded-[var(--r-sm)] text-xs"
                    >
                      <div className="space-y-1 min-w-0 flex-1">
                        <div className="font-bold text-ink">
                          {entry.prompt.band} · {entry.prompt.mode === 'speaking' ? 'Habla' : 'Escritura'} · {entry.prompt.id}
                        </div>
                        <div className="text-muted">
                          {entry.submittedAt.slice(0, 10)} · {Array.from(entry.writtenResponse).length} caracteres
                          {entry.hasAudio ? ' · con audio local' : ''}
                        </div>
                        {entry.writtenResponse.trim().length > 0 ? (
                          <div className="text-ink truncate max-w-full">
                            <Jp>{entry.writtenResponse}</Jp>
                          </div>
                        ) : null}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          void handleDeleteFromPortfolio(entry.id);
                        }}
                        aria-label={`Eliminar entrega ${entry.id}`}
                        className="inline-flex items-center gap-1 px-2 py-1 border border-line text-danger hover:border-danger rounded-[var(--r-sm)] cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Borrar</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        ) : null}
      </div>
    </section>
  );
}
