import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  applyTheme,
  resolveTheme,
  themes as discoveredThemes,
  ThemeDefinition
} from '../theme';
import { lessons } from '../course/catalog';
import { buildReviewQueue } from '../course/reviews';
import { freshSession } from '../course/session';
import type { ExerciseType } from '../learning/exercise-engine';
import {
  createLearnerProfile,
  loadProfileRegistry,
  ProfileRegistry,
  switchActiveProfile
} from '../learning/profile-store';
import {
  appendStudyEvent,
  loadAllStudyEvents,
  registerPageVisibilityFlush,
  replayStudyEventsToState,
  STUDY_LOG_SCHEMA_VERSION,
  StudyAttemptEvent,
  StudyExposureEvent,
  StudyLogEvent,
  StudyPieceType,
  StudySessionLifecycleEvent,
  WeakPointEntry
} from '../learning/study-event-log';
import {
  broadcastLocalTabSync,
  resolveConfiguredSyncEndpoint,
  StudySyncResult,
  subscribeToLocalTabSync,
  synchronizeProfileEvents
} from '../learning/study-sync';
import type { ScreenId } from '../screens/TodayScreen';

const loadTodayScreen = () => import('../screens/TodayScreen');
const loadStudyStageScreen = () => import('../screens/StudyStageScreen');
const loadRouteTimelineScreen = () => import('../screens/RouteTimelineScreen');
const loadCoverageBarsScreen = () => import('../screens/CoverageBarsScreen');
const loadPreferencesLogScreen = () => import('../screens/PreferencesLogScreen');

const LazyTodayScreen = React.lazy(loadTodayScreen);
const LazyStudyStageScreen = React.lazy(loadStudyStageScreen);
const LazyRouteTimelineScreen = React.lazy(loadRouteTimelineScreen);
const LazyCoverageBarsScreen = React.lazy(loadCoverageBarsScreen);
const LazyPreferencesLogScreen = React.lazy(loadPreferencesLogScreen);

export function preloadScreen(screen: ScreenId): void {
  switch (screen) {
    case 'hoy':
      void loadTodayScreen();
      break;
    case 'estudio':
      void loadStudyStageScreen();
      break;
    case 'mapa':
      void loadRouteTimelineScreen();
      break;
    case 'cobertura':
      void loadCoverageBarsScreen();
      break;
    case 'ajustes':
      void loadPreferencesLogScreen();
      break;
  }
}

const ScreenSkeleton: React.FC = () => (
  <div
    aria-busy="true"
    aria-label="Cargando vista"
    className="min-h-dvh bg-canvas text-ink flex flex-col justify-between px-6 py-8 max-w-[640px] mx-auto"
  >
    <div className="h-4 w-28 bg-paper border border-line" />
    <div className="space-y-4 my-auto">
      <div className="h-8 w-3/4 bg-paper border border-line" />
      <div className="h-12 w-44 bg-paper border border-line" />
    </div>
    <div className="h-4 w-48 bg-paper border border-line" />
  </div>
);

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ScreenErrorBoundary extends React.Component<
  { onRetry: () => void; children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { onRetry: () => void; children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: unknown): ErrorBoundaryState {
    return {
      hasError: true,
      message: error instanceof Error ? error.message : 'Error al cargar la pantalla.'
    };
  }

  override render() {
    if (this.state.hasError) {
      return (
        <main className="min-h-dvh bg-canvas text-ink flex flex-col items-start justify-center px-6 max-w-[640px] mx-auto gap-4">
          <h1 className="text-h1 text-ink">No se pudo mostrar esta vista</h1>
          <p className="text-body text-muted">{this.state.message}</p>
          <button
            type="button"
            onClick={() => {
              this.setState({ hasError: false, message: '' });
              this.props.onRetry();
            }}
            className="px-5 py-2.5 bg-brand text-brand-ink font-semibold text-body cursor-pointer"
          >
            Reintentar
          </button>
        </main>
      );
    }
    return this.props.children;
  }
}

function resolveInitialScreenFromUrl(): ScreenId {
  if (typeof window === 'undefined') return 'hoy';
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') return 'estudio';
  const view = params.get('view');
  if (view === 'estudio' || view === 'mapa' || view === 'cobertura' || view === 'ajustes') {
    return view;
  }
  return 'hoy';
}

export const OneThingShell: React.FC = () => {
  const themes = useMemo<ThemeDefinition[]>(() => discoveredThemes, []);
  const [activeTheme, setActiveTheme] = useState<ThemeDefinition>(() => resolveTheme());
  const [screen, setScreen] = useState<ScreenId>(() => resolveInitialScreenFromUrl());
  const [weakPointsOnlyMode, setWeakPointsOnlyMode] = useState(false);
  const [profileRegistry, setProfileRegistry] = useState<ProfileRegistry>(() =>
    loadProfileRegistry()
  );
  const activeProfileId = profileRegistry.activeProfileId;
  const [events, setEvents] = useState<StudyLogEvent[]>([]);
  const [lastSyncResult, setLastSyncResult] = useState<StudySyncResult | null>(null);

  useEffect(() => {
    applyTheme(activeTheme.id);
  }, [activeTheme]);

  useEffect(() => {
    let cancelled = false;
    void loadAllStudyEvents(activeProfileId).then((loaded) => {
      if (!cancelled) {
        setEvents(loaded);
      }
      if (resolveConfiguredSyncEndpoint()) {
        void synchronizeProfileEvents({ profileId: activeProfileId }).then((res) => {
          if (!cancelled) {
            setEvents(res.events);
            setLastSyncResult(res);
          }
        });
      }
    });

    registerPageVisibilityFlush();
    preloadScreen('estudio');

    const unsubscribe = subscribeToLocalTabSync((signal) => {
      if (signal.profileId === activeProfileId) {
        void loadAllStudyEvents(activeProfileId).then((reloaded) => {
          if (!cancelled) {
            setEvents(reloaded);
          }
        });
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeProfileId]);

  const replayed = useMemo(() => {
    if (events.length === 0) {
      const emptyLatencies: Record<StudyPieceType, number[]> = {
        kana: [],
        palabra: [],
        kanji: [],
        frase: []
      };
      return {
        session: freshSession(),
        fsrsCards: {},
        attemptCountsByItem: {} as Record<string, number>,
        lastConfusedByItem: {} as Record<string, string>,
        lastExerciseByItem: {} as Record<string, ExerciseType>,
        exposedItemIds: {} as Record<string, boolean>,
        weakPoints: [] as WeakPointEntry[],
        validLatenciesByType: emptyLatencies,
        validLatenciesByExercise: {} as Record<string, number[]>
      };
    }
    return replayStudyEventsToState(events);
  }, [events]);

  const currentLesson = useMemo(() => {
    return (
      lessons.find((l) => l.id === replayed.session.currentLessonId) ?? lessons[0]!
    );
  }, [replayed.session.currentLessonId]);

  const dueReviewsCount = useMemo(() => {
    return buildReviewQueue(replayed.session).dueNow.length;
  }, [replayed.session]);

  const handleNavigate = useCallback((target: ScreenId) => {
    if (target !== 'estudio') {
      setWeakPointsOnlyMode(false);
    }
    setScreen(target);
  }, []);

  const handleRecordExposureEvent = useCallback(
    (partial: Omit<StudyExposureEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>) => {
      const ev: StudyExposureEvent = {
        ...partial,
        id: `evt-exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: activeProfileId,
        at: new Date().toISOString()
      };
      setEvents((prev) => [...prev, ev]);
      void appendStudyEvent(ev).then(() => broadcastLocalTabSync(activeProfileId));
    },
    [activeProfileId]
  );

  const handleRecordAttemptEvent = useCallback(
    (partial: Omit<StudyAttemptEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>) => {
      const ev: StudyAttemptEvent = {
        ...partial,
        id: `evt-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: activeProfileId,
        at: new Date().toISOString()
      };
      setEvents((prev) => [...prev, ev]);
      void appendStudyEvent(ev).then(() => broadcastLocalTabSync(activeProfileId));
    },
    [activeProfileId]
  );

  const handleSessionLifecycle = useCallback(
    (
      action: 'start' | 'complete' | 'exit_midway',
      cardsCompleted: number,
      totalCardsPlanned: number
    ) => {
      const ev: StudySessionLifecycleEvent = {
        id: `evt-ses-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'session_lifecycle',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: activeProfileId,
        lessonId: currentLesson.id,
        action,
        cardsCompleted,
        totalCardsPlanned,
        at: new Date().toISOString()
      };
      setEvents((prev) => [...prev, ev]);
      void appendStudyEvent(ev).then(() => {
        broadcastLocalTabSync(activeProfileId);
        if (action === 'complete' && resolveConfiguredSyncEndpoint()) {
          void synchronizeProfileEvents({ profileId: activeProfileId }).then((res) => {
            setEvents(res.events);
            setLastSyncResult(res);
          });
        }
      });
    },
    [activeProfileId, currentLesson.id]
  );

  const handleSelectLessonFromMap = useCallback(
    (lessonId: string) => {
      const targetLesson = lessons.find((l) => l.id === lessonId);
      const estCards = (targetLesson?.itemIds.length ?? 5) * 3;
      const ev: StudySessionLifecycleEvent = {
        id: `evt-sel-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        kind: 'session_lifecycle',
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: activeProfileId,
        lessonId,
        action: 'start',
        cardsCompleted: 0,
        totalCardsPlanned: estCards,
        at: new Date().toISOString()
      };
      setEvents((prev) => [...prev, ev]);
      void appendStudyEvent(ev).then(() => broadcastLocalTabSync(activeProfileId));
      setWeakPointsOnlyMode(false);
      setScreen('estudio');
    },
    [activeProfileId]
  );

  const handleStartWeakPointsBatch = useCallback(() => {
    setWeakPointsOnlyMode(true);
    setScreen('estudio');
  }, []);

  const handleSelectTheme = useCallback(
    (themeId: string) => {
      const next = themes.find((t) => t.id === themeId);
      if (next) {
        setActiveTheme(next);
      }
    },
    [themes]
  );

  const handleToggleTheme = useCallback(() => {
    const nextThemeId = activeTheme.id === 'washi-claro' ? 'sumi-oscuro' : 'washi-claro';
    const next = themes.find((t) => t.id === nextThemeId);
    if (next) {
      setActiveTheme(next);
    }
  }, [activeTheme.id, themes]);

  const handleSwitchProfile = useCallback((nextProfileId: string) => {
    const { registry } = switchActiveProfile(nextProfileId);
    setProfileRegistry(registry);
  }, []);

  const handleCreateProfile = useCallback((name: string) => {
    const { registry } = createLearnerProfile(name);
    setProfileRegistry(registry);
  }, []);

  const handleSyncNow = useCallback(async (endpointOverride?: string) => {
    const res = await synchronizeProfileEvents({
      profileId: activeProfileId,
      endpointOverride
    });
    setEvents(res.events);
    setLastSyncResult(res);
    return res;
  }, [activeProfileId]);

  return (
    <ScreenErrorBoundary onRetry={() => handleNavigate('hoy')}>
      <Suspense fallback={<ScreenSkeleton />}>
        {screen === 'hoy' && (
          <LazyTodayScreen
            session={replayed.session}
            lesson={currentLesson}
            dueReviewsCount={dueReviewsCount}
            weakPoints={replayed.weakPoints}
            exposedItemIds={replayed.exposedItemIds}
            activeThemeId={activeTheme.id}
            onToggleTheme={handleToggleTheme}
            onStartStudy={() => {
              setWeakPointsOnlyMode(false);
              setScreen('estudio');
            }}
            onNavigate={handleNavigate}
            onPreloadScreen={(target) => preloadScreen(target)}
          />
        )}

        {screen === 'estudio' && (
          <LazyStudyStageScreen
            session={replayed.session}
            lesson={currentLesson}
            weakPoints={replayed.weakPoints}
            exposedItemIds={replayed.exposedItemIds}
            lastExerciseByItem={replayed.lastExerciseByItem}
            validLatenciesByExercise={replayed.validLatenciesByExercise}
            validLatenciesByType={replayed.validLatenciesByType}
            weakPointsOnly={weakPointsOnlyMode}
            attemptCountsByItem={replayed.attemptCountsByItem}
            lastConfusedByItem={replayed.lastConfusedByItem}
            activeThemeId={activeTheme.id}
            onToggleTheme={handleToggleTheme}
            onRecordExposureEvent={handleRecordExposureEvent}
            onRecordAttemptEvent={handleRecordAttemptEvent}
            onSessionLifecycle={handleSessionLifecycle}
            onExit={() => handleNavigate('hoy')}
          />
        )}

        {screen === 'mapa' && (
          <LazyRouteTimelineScreen
            session={replayed.session}
            currentLesson={currentLesson}
            fsrsCards={replayed.fsrsCards}
            weakPoints={replayed.weakPoints}
            activeThemeId={activeTheme.id}
            onToggleTheme={handleToggleTheme}
            onSelectLesson={handleSelectLessonFromMap}
            onStartWeakPointsBatch={handleStartWeakPointsBatch}
            onNavigate={handleNavigate}
            onPreloadScreen={(target) => preloadScreen(target)}
          />
        )}

        {screen === 'cobertura' && (
          <LazyCoverageBarsScreen
            session={replayed.session}
            currentLesson={currentLesson}
            activeThemeId={activeTheme.id}
            onToggleTheme={handleToggleTheme}
            onNavigate={handleNavigate}
            onPreloadScreen={(target) => preloadScreen(target)}
          />
        )}

        {screen === 'ajustes' && (
          <LazyPreferencesLogScreen
            themes={themes}
            activeThemeId={activeTheme.id}
            onSelectTheme={handleSelectTheme}
            events={events}
            onEventsImported={(nextEvents) => {
              setEvents(nextEvents);
              broadcastLocalTabSync(activeProfileId);
            }}
            currentLesson={currentLesson}
            profileRegistry={profileRegistry}
            lastSyncResult={lastSyncResult}
            onSwitchProfile={handleSwitchProfile}
            onCreateProfile={handleCreateProfile}
            onSyncNow={handleSyncNow}
            onNavigate={handleNavigate}
            onPreloadScreen={(target) => preloadScreen(target)}
          />
        )}
      </Suspense>
    </ScreenErrorBoundary>
  );
};

export default OneThingShell;
