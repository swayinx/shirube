import React, { useMemo, useRef, useState } from 'react';
import {
  buildReviewQueue,
  getReviewLoadPreference,
  setReviewLoadPreference,
  type ReviewLoadPreset,
  type ReviewQueueSummary
} from '../course/reviews';
import { ThemeDefinition } from '../theme';
import profileContract from '../learning/profile-contract.json';
import type { ProfileRegistry } from '../learning/profile-store';
import {
  countActiveStudyEvents,
  getFsrsRecoveryMode,
  importStudyLogFromJson,
  readLegacyLocalStorageDump,
  replayStudyEventsToState,
  resetProfileProgress,
  resolveDefaultProfileId,
  serializeStudyLogToJson,
  setFsrsRecoveryMode,
  type ReplayedStudyState,
  StudyLogEvent
} from '../learning/study-event-log';
import {
  markProfileSyncPending,
  resetProfileSyncState,
  resolveConfiguredSyncEndpoint,
  type StudySyncResult
} from '../learning/study-sync';
import Jp from '../ui/Jp';
import {
  getJpFontPreference,
  getJpScalePreference,
  setJpFontPreference,
  setJpScalePreference,
  type JpFontId,
  type JpScaleId
} from '../learning/jp-typography';

const JP_FONT_OPTIONS: Array<{ id: JpFontId; label: string }> = [
  { id: 'klee', label: 'Escolar · Klee One' },
  { id: 'ud', label: 'Universal · BIZ UDPGothic' },
  { id: 'mincho', label: 'Editorial · Shippori Mincho' }
];

const JP_SCALE_OPTIONS: Array<{ id: JpScaleId; label: string }> = [
  { id: 'normal', label: 'Normal' },
  { id: 'large', label: 'Grande' }
];

const REVIEW_LOAD_OPTIONS: Array<{ id: ReviewLoadPreset; label: string }> = [
  { id: 'ligera', label: 'Ligera · 15' },
  { id: 'estandar', label: 'Estándar · 30' },
  { id: 'intensiva', label: 'Intensiva · 60' },
  { id: 'sin_limite', label: 'Sin límite' }
];

export interface PreferencesLogScreenProps {
  themes: ThemeDefinition[];
  activeThemeId: string;
  onSelectTheme: (themeId: string) => void;
  events: StudyLogEvent[];
  onEventsImported: (nextEvents: StudyLogEvent[]) => void;
  profileRegistry?: ProfileRegistry;
  replayedState?: ReplayedStudyState;
  reviewQueue?: ReviewQueueSummary;
  lastSyncResult?: StudySyncResult | null;
  authenticatedEmail?: string | null;
  onSwitchProfile?: (profileId: string) => void;
  onCreateProfile?: (name: string) => void;
  onSyncNow?: (endpointOverride?: string) => Promise<StudySyncResult>;
  onSignOut?: () => void | Promise<void>;
}

export const PreferencesLogScreen: React.FC<PreferencesLogScreenProps> = ({
  themes,
  activeThemeId,
  onSelectTheme,
  events,
  onEventsImported,
  profileRegistry,
  replayedState,
  reviewQueue,
  lastSyncResult,
  authenticatedEmail = null,
  onSwitchProfile,
  onCreateProfile,
  onSyncNow,
  onSignOut
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [isSigningOut, setIsSigningOut] = useState(false);
  const [recoveryMode, setRecoveryMode] = useState<boolean>(() => getFsrsRecoveryMode());
  const [reviewLoad, setReviewLoad] = useState<ReviewLoadPreset>(() => getReviewLoadPreference());
  const [jpFont, setJpFont] = useState<JpFontId>(() => getJpFontPreference());
  const [jpScale, setJpScale] = useState<JpScaleId>(() => getJpScalePreference());
  const legacyDump = readLegacyLocalStorageDump();

  const activeProfileId =
    profileRegistry?.activeProfileId ?? resolveDefaultProfileId();
  const activeProfileName =
    profileRegistry?.profiles.find((p) => p.id === activeProfileId)?.name ??
    'tu perfil';
  const configuredEndpoint = resolveConfiguredSyncEndpoint();

  const activeEvents = useMemo(() => {
    let lastResetIdx = -1;
    for (let i = events.length - 1; i >= 0; i -= 1) {
      const ev = events[i]!;
      if (ev.kind === 'session_lifecycle' && ev.action === 'reset') {
        lastResetIdx = i;
        break;
      }
    }
    return lastResetIdx >= 0 ? events.slice(lastResetIdx + 1) : events;
  }, [events]);
  const activeEventsCount = useMemo(() => countActiveStudyEvents(events), [events]);

  const stats = useMemo(() => {
    const replayed = replayedState ?? replayStudyEventsToState(events);
    const queue = reviewQueue ?? buildReviewQueue(replayed.session);
    let attemptsCount = 0;
    let exposuresCount = 0;
    for (const ev of activeEvents) {
      if (ev.kind === 'attempt') attemptsCount += 1;
      else if (ev.kind === 'exposure') exposuresCount += 1;
    }
    const fsrsCardsCount = Object.keys(replayed.fsrsCards).length;
    return {
      attemptsCount,
      exposuresCount,
      fsrsCardsCount,
      dueNowCount: queue.dueNow.length,
      upcomingCount: queue.dueSoon.length + queue.stable.length,
      completedLessonsCount: replayed.session.completedLessonIds.length
    };
  }, [events, replayedState, reviewQueue]);

  const handleExport = () => {
    try {
      const json = serializeStudyLogToJson(events, activeProfileId);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `shirube-respaldo-${activeProfileId}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setStatusMessage(`Respaldo de ${activeProfileName} descargado.`);
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : 'No se pudo descargar el respaldo.'
      );
    }
  };

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const updatedEvents = await importStudyLogFromJson(text, activeProfileId);
      onEventsImported(updatedEvents);
      setStatusMessage(
        `Progreso restaurado en ${activeProfileName} (${updatedEvents.length} registros).`
      );
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : 'El archivo de respaldo no es válido.'
      );
    } finally {
      event.target.value = '';
    }
  };

  const handleExportLegacy = () => {
    if (!legacyDump) return;
    const blob = new Blob([legacyDump], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'shirube-rescate-datos-anteriores.json';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setStatusMessage('Respaldo anterior descargado.');
  };

  const handleConfirmReset = async () => {
    resetProfileSyncState(activeProfileId, configuredEndpoint ?? undefined);
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.removeItem('shirube.text-attempts.v1');
        window.localStorage.removeItem('shirube.p6-equivalence-flags.v1');
      }
    } catch (_err) {
      // Best-effort: ignorar errores de almacenamiento restringido al limpiar registros auxiliares.
    }
    const hasSync = Boolean(configuredEndpoint);
    const cleared = await resetProfileProgress(activeProfileId, {
      recordTombstone: hasSync
    });
    onEventsImported(cleared);
    if (hasSync) {
      markProfileSyncPending(activeProfileId, 1);
      if (onSyncNow) {
        void onSyncNow(configuredEndpoint ?? undefined).catch(() => {
          // Best-effort: el tombstone ya quedó persistido en IndexedDB y se enviará al reconectar.
        });
      }
    }
    setConfirmingReset(false);
    setStatusMessage(`Progreso de ${activeProfileName} reiniciado.`);
  };

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateProfile) return;
    try {
      onCreateProfile(newProfileName);
      setNewProfileName('');
      setStatusMessage('Perfil creado y activado.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'No se pudo crear el perfil.');
    }
  };

  const handleTriggerSync = async () => {
    if (!onSyncNow) return;
    setIsSyncing(true);
    try {
      const res = await onSyncNow(configuredEndpoint ?? undefined);
      setStatusMessage(res.messageEs);
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSignOut = async () => {
    if (!onSignOut) return;
    setIsSigningOut(true);
    try {
      await onSignOut();
    } finally {
      setIsSigningOut(false);
    }
  };

  const handleToggleRecoveryMode = () => {
    const next = !recoveryMode;
    setFsrsRecoveryMode(next);
    setRecoveryMode(next);
    setStatusMessage(
      next
        ? 'Modo recuperación FSRS (0.86) activado.'
        : 'Modo recuperación FSRS desactivado.'
    );
  };

  const handleSelectReviewLoad = (load: ReviewLoadPreset) => {
    setReviewLoadPreference(load);
    setReviewLoad(load);
    const label = REVIEW_LOAD_OPTIONS.find((o) => o.id === load)?.label ?? load;
    setStatusMessage(`Carga diaria de repasos actualizada (${label} ítems).`);
  };

  const handleSelectJpFont = (font: JpFontId) => {
    setJpFontPreference(font);
    setJpFont(font);
  };

  const handleSelectJpScale = (scale: JpScaleId) => {
    setJpScalePreference(scale);
    setJpScale(scale);
  };

  return (
    <main className="flex-1 px-6 py-8">
        <div className="max-w-[640px] mx-auto">
          <header className="border-b border-line pb-4 mb-8">
            <h1 className="text-xl font-bold text-ink">Ajustes</h1>
          </header>

          <section aria-label="Cuenta y sesión" className="pb-8 border-b border-line space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-ink">Cuenta y sesión</h2>
              <span className="text-xs text-muted">
                {authenticatedEmail ? `Sesión activa: ${authenticatedEmail}` : 'Modo local en este dispositivo'}
              </span>
            </div>
            {onSignOut && configuredEndpoint ? (
              <>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={isSigningOut}
                    onClick={handleSignOut}
                    className="px-4 py-2 bg-paper text-warn border border-line hover:border-warn text-sm rounded-[var(--r-sm)] cursor-pointer disabled:opacity-50"
                  >
                    {isSigningOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
                  </button>
                </div>
                <p className="text-xs text-muted">
                  Cierra tu sesión de acceso en este navegador sin borrar tu progreso guardado.
                </p>
              </>
            ) : (
              <p className="text-xs text-muted">
                Tu progreso se guarda automáticamente en este dispositivo.
              </p>
            )}
          </section>

          <section aria-label="Tema visual" className="py-8 border-b border-line">
            <h2 className="text-base font-bold text-ink mb-4">Tema</h2>
            <div className="flex flex-wrap gap-3">
              {themes.map((theme) => {
                const isSelected = theme.id === activeThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    aria-pressed={isSelected}
                    className={`px-4 py-2 border rounded-[var(--r-sm)] text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-brand text-brand-ink border-brand font-semibold'
                        : 'bg-paper text-ink border-line hover:border-ink'
                    }`}
                  >
                    {theme.name}
                  </button>
                );
              })}
            </div>
          </section>

          <section aria-label="Tipografía japonesa" className="py-8 border-b border-line space-y-4">
            <h2 className="text-base font-bold text-ink">Tipografía japonesa</h2>

            <div className="flex flex-wrap gap-3">
              {JP_FONT_OPTIONS.map((option) => {
                const isSelected = option.id === jpFont;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelectJpFont(option.id)}
                    aria-pressed={isSelected}
                    className={`px-4 py-2 border rounded-[var(--r-sm)] text-sm transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-brand text-brand-ink border-brand font-semibold'
                        : 'bg-paper text-ink border-line hover:border-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-muted">Tamaño</span>
              {JP_SCALE_OPTIONS.map((option) => {
                const isSelected = option.id === jpScale;
                return (
                  <button
                    key={option.id}
                    type="button"
                    onClick={() => handleSelectJpScale(option.id)}
                    aria-pressed={isSelected}
                    className={`px-3.5 py-1.5 border rounded-[var(--r-sm)] text-xs transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-brand text-brand-ink border-brand font-semibold'
                        : 'bg-paper text-ink border-line hover:border-ink'
                    }`}
                  >
                    {option.label}
                  </button>
                );
              })}
            </div>

            <div className="p-4 border border-line bg-paper rounded-[var(--r-sm)]">
              <Jp as="p" className="text-ink leading-snug" style={{ fontSize: 'var(--jp-font-size)' }}>
                あいうえお・漢字・<span className="whitespace-nowrap">日本語</span>
              </Jp>
            </div>
          </section>

          <section aria-label="Perfiles de estudio" className="py-8 border-b border-line space-y-4">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-ink">Perfil activo</h2>
              <span className="text-xs text-muted">
                {profileRegistry
                  ? `${profileRegistry.profiles.length} de ${profileContract.maxProfiles}`
                  : `Máx. ${profileContract.maxProfiles}`}
              </span>
            </div>

            {profileRegistry && (
              <div className="flex flex-wrap gap-2">
                {profileRegistry.profiles.map((p) => {
                  const isCurrent = p.id === activeProfileId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => onSwitchProfile?.(p.id)}
                      aria-pressed={isCurrent}
                      className={`px-3.5 py-2 border rounded-[var(--r-sm)] text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-brand text-brand-ink border-brand font-semibold'
                          : 'bg-paper text-ink border-line hover:border-ink'
                      }`}
                    >
                      {p.name || p.id}
                    </button>
                  );
                })}
              </div>
            )}

            {profileRegistry &&
              profileRegistry.profiles.length < profileContract.maxProfiles &&
              onCreateProfile && (
                <form onSubmit={handleAddProfile} className="flex flex-wrap gap-2 pt-1">
                  <input
                    type="text"
                    value={newProfileName}
                    onChange={(e) => setNewProfileName(e.target.value)}
                    placeholder={`Nombre (ej. Estudiante ${profileRegistry.profiles.length + 1})`}
                    maxLength={60}
                    className="px-3 py-1.5 bg-paper border border-line rounded-[var(--r-sm)] text-xs text-ink focus:outline-none focus:border-brand"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-paper text-ink border border-line hover:border-ink rounded-[var(--r-sm)] text-xs font-semibold cursor-pointer"
                  >
                    + Añadir perfil
                  </button>
                </form>
              )}
          </section>

          <section aria-label="Memoria y repasos" className="py-8 border-b border-line space-y-3">
            <h2 className="text-base font-bold text-ink">Tu memoria y repasos</h2>
            <div className="p-4 border border-line bg-paper rounded-[var(--r-sm)] space-y-2.5">
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-ink">
                  Carga diaria de repasos (en ítems)
                </div>
                <p className="text-xs text-muted">
                  Ajusta el máximo recomendado de tarjetas vencidas por sesión según tu nivel.
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {REVIEW_LOAD_OPTIONS.map((option) => {
                  const isSelected = option.id === reviewLoad;
                  return (
                    <button
                      key={option.id}
                      type="button"
                      onClick={() => handleSelectReviewLoad(option.id)}
                      aria-pressed={isSelected}
                      className={`px-3 py-1.5 border rounded-[var(--r-sm)] text-xs font-semibold transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-brand text-brand-ink border-brand'
                          : 'bg-canvas text-ink border-line hover:border-ink'
                      }`}
                    >
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-4 border border-line bg-paper rounded-[var(--r-sm)] flex items-center justify-between gap-4">
              <div className="space-y-0.5">
                <div className="text-sm font-semibold text-ink">
                  Modo recuperación suave
                </div>
                <p className="text-xs text-muted">
                  Reduce la carga diaria de repasos ante atrasos.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={recoveryMode}
                aria-label="Modo recuperación suave"
                onClick={handleToggleRecoveryMode}
                className={`shrink-0 px-3 py-1.5 border rounded-[var(--r-sm)] text-xs font-semibold transition-colors cursor-pointer ${
                  recoveryMode
                    ? 'bg-brand text-brand-ink border-brand'
                    : 'bg-canvas text-ink border-line hover:border-ink'
                }`}
              >
                {recoveryMode ? 'Activado' : 'Desactivado'}
              </button>
            </div>
            {activeEventsCount === 0 ? (
              <p className="text-sm text-muted">
                Aún no hay práctica registrada en este perfil.
              </p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 border border-line bg-paper rounded-[var(--r-sm)]">
                  <div className="text-muted">Piezas en repaso</div>
                  <div className="text-base font-bold text-ink font-mono mt-0.5 tabular-nums">
                    {stats.fsrsCardsCount}
                  </div>
                </div>
                <div className="p-3 border border-line bg-paper rounded-[var(--r-sm)]">
                  <div className="text-muted">Por repasar hoy</div>
                  <div className="text-base font-bold text-ink font-mono mt-0.5 tabular-nums">
                    {stats.dueNowCount}
                  </div>
                </div>
                <div className="p-3 border border-line bg-paper rounded-[var(--r-sm)]">
                  <div className="text-muted">Próximos repasos</div>
                  <div className="text-base font-bold text-ink font-mono mt-0.5 tabular-nums">
                    {stats.upcomingCount}
                  </div>
                </div>
                <div className="p-3 border border-line bg-paper rounded-[var(--r-sm)]">
                  <div className="text-muted">Respuestas escritas</div>
                  <div className="text-base font-bold text-ink font-mono mt-0.5 tabular-nums">
                    {stats.attemptsCount}
                  </div>
                </div>
                <div className="p-3 border border-line bg-paper rounded-[var(--r-sm)]">
                  <div className="text-muted">Fichas vistas</div>
                  <div className="text-base font-bold text-ink font-mono mt-0.5 tabular-nums">
                    {stats.exposuresCount}
                  </div>
                </div>
                <div className="p-3 border border-line bg-paper rounded-[var(--r-sm)]">
                  <div className="text-muted">Pasos completados</div>
                  <div
                    className={`text-base font-bold font-mono mt-0.5 tabular-nums ${
                      stats.completedLessonsCount > 0 ? 'text-ok' : 'text-ink'
                    }`}
                  >
                    {stats.completedLessonsCount}
                  </div>
                </div>
              </div>
            )}
          </section>

          <section aria-label="Copia de seguridad y sincronización" className="pt-8 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-base font-bold text-ink">
                Copia de seguridad y sincronización
              </h2>
              <span className="text-xs text-muted">
                {configuredEndpoint ? 'Sincronización activa' : 'Solo en este dispositivo'}
                {activeEventsCount > 0 ? ` · ${activeEventsCount} registros` : ''}
              </span>
            </div>

            {lastSyncResult && (
              <p className="text-xs text-muted bg-paper border border-line rounded-[var(--r-sm)] px-3 py-2">
                {lastSyncResult.messageEs}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              {onSyncNow && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleTriggerSync}
                  className={`px-4 py-2 text-sm rounded-[var(--r-sm)] cursor-pointer disabled:opacity-50 ${
                    lastSyncResult?.mode === 'synced'
                      ? 'bg-paper text-ink border border-line hover:border-ink'
                      : 'bg-brand hover:bg-brand-hover text-brand-ink font-semibold'
                  }`}
                >
                  {isSyncing ? 'Sincronizando…' : 'Sincronizar ahora'}
                </button>
              )}
              <button
                type="button"
                onClick={handleExport}
                className="px-4 py-2 bg-paper text-ink border border-line hover:border-ink text-sm rounded-[var(--r-sm)] cursor-pointer"
              >
                Exportar respaldo
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2 bg-paper text-ink border border-line hover:border-ink text-sm rounded-[var(--r-sm)] cursor-pointer"
              >
                Importar respaldo
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="sr-only"
                aria-label="Importar archivo de respaldo"
              />
              {legacyDump && (
                <button
                  type="button"
                  onClick={handleExportLegacy}
                  className="px-4 py-2 bg-paper text-muted border border-line hover:text-ink text-xs rounded-[var(--r-sm)] cursor-pointer"
                >
                  Rescatar datos anteriores
                </button>
              )}
            </div>

            <div className="pt-4 mt-2 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-muted">Zona de peligro</span>
              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="px-4 py-2 bg-paper text-warn border border-line hover:border-warn text-sm rounded-[var(--r-sm)] cursor-pointer"
                >
                  Reiniciar progreso
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="px-4 py-2 bg-warn-soft text-warn border border-warn font-bold text-sm rounded-[var(--r-sm)] cursor-pointer"
                  >
                    Sí, borrar progreso
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="px-3 py-2 bg-paper text-muted border border-line text-sm rounded-[var(--r-sm)] cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            {statusMessage && (
              <p role="status" className="text-xs text-ink pt-2">
                {statusMessage}
              </p>
            )}
          </section>

          <section aria-label="Créditos y licencias" className="pt-8 mt-8 border-t border-line">
            <details className="group border border-line bg-paper rounded-[var(--r-sm)]">
              <summary className="px-4 py-3 text-sm font-semibold text-ink cursor-pointer select-none list-none flex items-center justify-between gap-2">
                <span>Créditos, licencias y aviso legal</span>
                <span className="text-xs text-muted group-open:hidden">Mostrar</span>
                <span className="text-xs text-muted hidden group-open:inline">Ocultar</span>
              </summary>
              <div className="px-4 pb-4 pt-2 border-t border-line space-y-3 text-xs text-muted leading-relaxed">
                <p>
                  <strong className="text-ink">Aviso legal (JLPT):</strong> Shirube es un proyecto
                  independiente sin afiliación ni respaldo de JEES ni de Japan Foundation. Las
                  bandas del curso no son requisitos oficiales y no garantizan la aprobación del
                  examen.
                </p>
                <ul className="space-y-1.5 list-disc pl-4">
                  <li>
                    <strong className="text-ink">Voz del curso:</strong> audio pre-generado
                    localmente con <strong>VOICEVOX</strong> (<Jp>九州そら</Jp> · Normal, 48 kHz,
                    Estudio Cálida), sin síntesis externa en tiempo de estudio.
                  </li>
                  <li>
                    <strong className="text-ink">Prosodia libre:</strong> UniDic 3.1.0 (NINJAL, New
                    BSD, sin sub-diccionarios CC BY-NC-SA), OpenJTalk / NAIST-JDIC (BSD-3-Clause) y
                    Wiktionary JA vía Kaikki.org (CC BY-SA 4.0).
                  </li>
                  <li>
                    <strong className="text-ink">Trazos y diccionarios:</strong> KanjiVG (CC BY-SA
                    3.0) y EDRDG JMdict / KANJIDIC2 / KRADFILE (CC BY-SA 4.0).
                  </li>
                  <li>
                    <strong className="text-ink">Distractores visuales:</strong> Lars Yencken
                    kanji-confusion (CC BY 3.0) y siikamiika/similar-kanji (MIT).
                  </li>
                  <li>
                    <strong className="text-ink">Interfaz y memoria:</strong> React 19, Tailwind CSS
                    v4, ts-fsrs (MIT), wanakana (MIT) y Lucide (ISC).
                  </li>
                </ul>
              </div>
            </details>
          </section>
      </div>
    </main>
  );
};

export default PreferencesLogScreen;
