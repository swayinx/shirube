import React, { useMemo, useRef, useState } from 'react';
import type { Lesson } from '../course/catalog';
import { buildReviewQueue } from '../course/reviews';
import { ThemeDefinition } from '../theme';
import profileContract from '../learning/profile-contract.json';
import type { ProfileRegistry } from '../learning/profile-store';
import {
  clearAllStudyEvents,
  importStudyLogFromJson,
  readLegacyLocalStorageDump,
  replayStudyEventsToState,
  resolveDefaultProfileId,
  serializeStudyLogToJson,
  StudyLogEvent
} from '../learning/study-event-log';
import {
  resolveConfiguredSyncEndpoint,
  type StudySyncResult
} from '../learning/study-sync';
import TopContextBar from '../ui/TopContextBar';
import type { ScreenId } from './TodayScreen';

export interface PreferencesLogScreenProps {
  themes: ThemeDefinition[];
  activeThemeId: string;
  onSelectTheme: (themeId: string) => void;
  events: StudyLogEvent[];
  onEventsImported: (nextEvents: StudyLogEvent[]) => void;
  currentLesson: Lesson;
  profileRegistry?: ProfileRegistry;
  lastSyncResult?: StudySyncResult | null;
  onSwitchProfile?: (profileId: string) => void;
  onCreateProfile?: (name: string) => void;
  onSyncNow?: (endpointOverride?: string) => Promise<StudySyncResult>;
  onNavigate: (screen: ScreenId) => void;
  onPreloadScreen?: (screen: ScreenId) => void;
}

export const PreferencesLogScreen: React.FC<PreferencesLogScreenProps> = ({
  themes,
  activeThemeId,
  onSelectTheme,
  events,
  onEventsImported,
  currentLesson,
  profileRegistry,
  lastSyncResult,
  onSwitchProfile,
  onCreateProfile,
  onSyncNow,
  onNavigate,
  onPreloadScreen
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [confirmingReset, setConfirmingReset] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const legacyDump = readLegacyLocalStorageDump();

  const activeProfileId =
    profileRegistry?.activeProfileId ?? resolveDefaultProfileId();
  const configuredEndpoint = resolveConfiguredSyncEndpoint();

  const stats = useMemo(() => {
    const replayed = replayStudyEventsToState(events);
    const queue = buildReviewQueue(replayed.session);
    const attemptsCount = events.filter((e) => e.kind === 'attempt').length;
    const exposuresCount = events.filter((e) => e.kind === 'exposure').length;
    const fsrsCardsCount = Object.keys(replayed.fsrsCards).length;
    return {
      attemptsCount,
      exposuresCount,
      fsrsCardsCount,
      dueNowCount: queue.dueNow.length,
      upcomingCount: queue.dueSoon.length + queue.stable.length,
      completedLessonsCount: replayed.session.completedLessonIds.length
    };
  }, [events]);

  const handleExport = () => {
    try {
      const json = serializeStudyLogToJson(events, activeProfileId);
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `shirube-eventos-${activeProfileId}-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setStatusMessage(`Registro de «${activeProfileId}» exportado en JSON (esquema v1).`);
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : 'No se pudo exportar el registro.'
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
      setStatusMessage(`Registro actualizado (${updatedEvents.length} eventos en «${activeProfileId}»).`);
    } catch (error) {
      setStatusMessage(
        error instanceof Error ? error.message : 'Archivo JSON inválido.'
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
    anchor.download = 'shirube-rescate-localstorage.json';
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    URL.revokeObjectURL(url);
    setStatusMessage('Respaldo anterior exportado.');
  };

  const handleConfirmReset = async () => {
    const cleared = await clearAllStudyEvents(activeProfileId);
    onEventsImported(cleared);
    setConfirmingReset(false);
    setStatusMessage(`Progreso local de «${activeProfileId}» reiniciado correctamente.`);
  };

  const handleAddProfile = (e: React.FormEvent) => {
    e.preventDefault();
    if (!onCreateProfile) return;
    try {
      onCreateProfile(newProfileName);
      setNewProfileName('');
      setStatusMessage('Nuevo perfil creado y activado.');
    } catch (err) {
      setStatusMessage(err instanceof Error ? err.message : 'No se pudo crear el perfil.');
    }
  };

  const handleTriggerSync = async () => {
    if (!onSyncNow) return;
    setIsSyncing(true);
    try {
      const res = await onSyncNow('/api/v1/events');
      setStatusMessage(res.messageEs);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0">
      <TopContextBar
        activeScreen="ajustes"
        currentLesson={currentLesson}
        onNavigate={onNavigate}
        onPreload={onPreloadScreen}
      />

      <main className="flex-1 px-6 py-8">
        <div className="max-w-[640px] mx-auto">
          <header className="border-b border-line pb-4 mb-8">
            <h1 className="text-h1 text-ink">Ajustes</h1>
          </header>

          <section aria-label="Tema visual" className="pb-8 border-b border-line">
            <h2 className="text-h2 text-ink mb-4">Tema</h2>
            <div className="flex flex-wrap gap-3">
              {themes.map((theme) => {
                const isSelected = theme.id === activeThemeId;
                return (
                  <button
                    key={theme.id}
                    type="button"
                    onClick={() => onSelectTheme(theme.id)}
                    aria-pressed={isSelected}
                    className={`px-4 py-2.5 border text-body transition-colors cursor-pointer ${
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

          <section aria-label="Perfiles de estudio" className="py-8 border-b border-line space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-h2 text-ink">Perfil activo</h2>
              <span className="text-meta text-muted font-mono">
                {activeProfileId} · máx. {profileContract.maxProfiles} perfiles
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
                      className={`px-3.5 py-2 border text-xs transition-colors cursor-pointer ${
                        isCurrent
                          ? 'bg-brand text-brand-ink border-brand font-semibold'
                          : 'bg-paper text-ink border-line hover:border-ink'
                      }`}
                    >
                      {p.name} ({p.id})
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
                    className="px-3 py-1.5 bg-paper border border-line text-xs text-ink focus:outline-none focus:border-brand"
                  />
                  <button
                    type="submit"
                    className="px-3 py-1.5 bg-paper text-ink border border-line hover:border-ink text-xs font-semibold cursor-pointer"
                  >
                    + Añadir perfil
                  </button>
                </form>
              )}
          </section>

          <section aria-label="Estado de memoria FSRS" className="py-8 border-b border-line space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-h2 text-ink">Motor de repaso espaciado (FSRS)</h2>
              <span className="text-meta text-muted font-mono">ts-fsrs · retención 90%</span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 border border-line bg-paper">
                <div className="text-muted">Tarjetas FSRS activas</div>
                <div className="text-base font-bold text-ink font-mono mt-0.5">
                  {stats.fsrsCardsCount}
                </div>
              </div>
              <div className="p-3 border border-line bg-paper">
                <div className="text-muted">Repasos vencidos hoy</div>
                <div className="text-base font-bold text-brand font-mono mt-0.5">
                  {stats.dueNowCount}
                </div>
              </div>
              <div className="p-3 border border-line bg-paper">
                <div className="text-muted">Repasos estables / próximos</div>
                <div className="text-base font-bold text-ink font-mono mt-0.5">
                  {stats.upcomingCount}
                </div>
              </div>
              <div className="p-3 border border-line bg-paper">
                <div className="text-muted">Intentos escritos</div>
                <div className="text-base font-bold text-ink font-mono mt-0.5">
                  {stats.attemptsCount}
                </div>
              </div>
              <div className="p-3 border border-line bg-paper">
                <div className="text-muted">Exposiciones vistas</div>
                <div className="text-base font-bold text-ink font-mono mt-0.5">
                  {stats.exposuresCount}
                </div>
              </div>
              <div className="p-3 border border-line bg-paper">
                <div className="text-muted">Pasos completados</div>
                <div className="text-base font-bold text-ok font-mono mt-0.5">
                  {stats.completedLessonsCount}
                </div>
              </div>
            </div>
          </section>

          <section aria-label="Sincronización y registro de eventos" className="pt-8 space-y-4">
            <div className="flex items-baseline justify-between">
              <h2 className="text-h2 text-ink">Datos y sincronización ({events.length})</h2>
              <span className="text-meta text-muted font-mono">
                IndexedDB · {configuredEndpoint ? configuredEndpoint : 'BroadcastChannel local'}
              </span>
            </div>

            {lastSyncResult && (
              <p className="text-xs text-muted bg-paper border border-line px-3 py-2">
                {lastSyncResult.messageEs}
              </p>
            )}

            <div className="flex flex-wrap gap-3">
              {onSyncNow && (
                <button
                  type="button"
                  disabled={isSyncing}
                  onClick={handleTriggerSync}
                  className="px-4 py-2.5 bg-brand text-brand-ink font-semibold text-body cursor-pointer disabled:opacity-50"
                >
                  {isSyncing ? 'Sincronizando…' : 'Sincronizar ahora'}
                </button>
              )}
              <button
                type="button"
                onClick={handleExport}
                className="px-4 py-2.5 bg-paper text-ink border border-line hover:border-ink text-body cursor-pointer"
              >
                Exportar JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-2.5 bg-paper text-ink border border-line hover:border-ink text-body cursor-pointer"
              >
                Importar JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleImportFile}
                className="sr-only"
                aria-label="Importar archivo JSON de eventos"
              />
              {legacyDump && (
                <button
                  type="button"
                  onClick={handleExportLegacy}
                  className="px-4 py-2.5 bg-paper text-muted border border-line hover:text-ink text-meta cursor-pointer"
                >
                  Rescatar datos previos
                </button>
              )}
              {!confirmingReset ? (
                <button
                  type="button"
                  onClick={() => setConfirmingReset(true)}
                  className="px-4 py-2.5 bg-paper text-warn border border-line hover:border-warn text-body cursor-pointer"
                >
                  Reiniciar progreso local
                </button>
              ) : (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleConfirmReset}
                    className="px-4 py-2.5 bg-warn-soft text-warn border border-warn font-bold text-body cursor-pointer"
                  >
                    Confirmar borrado
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmingReset(false)}
                    className="px-3 py-2.5 bg-paper text-muted border border-line text-body cursor-pointer"
                  >
                    Cancelar
                  </button>
                </div>
              )}
            </div>

            {statusMessage && (
              <p role="status" className="text-meta text-ink pt-2">
                {statusMessage}
              </p>
            )}
          </section>
        </div>
      </main>
    </div>
  );
};

export default PreferencesLogScreen;
