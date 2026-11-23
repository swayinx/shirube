import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type FC,
  type ReactNode
} from 'react';
import {
  applyTheme,
  resolveTheme,
  themes as discoveredThemes,
  type ThemeDefinition
} from '../theme';
import { lessonFor, lessons } from '../course/catalog';
import { buildReviewQueue, type ReviewQueueSummary } from '../course/reviews';
import { freshSession } from '../course/session';
import {
  createLearnerProfile,
  loadProfileRegistry,
  type ProfileRegistry,
  switchActiveProfile
} from '../learning/profile-store';
import {
  appendStudyEvent,
  loadAllStudyEvents,
  registerPageVisibilityFlush,
  replayStudyEventsToState,
  STUDY_LOG_SCHEMA_VERSION,
  type ReplayedStudyState,
  type StudyAttemptEvent,
  type StudyExposureEvent,
  type StudyLogEvent,
  type StudySessionLifecycleEvent
} from '../learning/study-event-log';
import {
  broadcastLocalTabSync,
  resolveConfiguredSyncEndpoint,
  type StudySyncResult,
  subscribeToLocalTabSync,
  synchronizeProfileEvents
} from '../learning/study-sync';
import TodayScreen, { type ScreenId } from '../screens/TodayScreen';

const loadStudyStageScreen = () => import('../screens/StudyStageScreen');
const loadRouteTimelineScreen = () => import('../screens/RouteTimelineScreen');
const loadCoverageBarsScreen = () => import('../screens/CoverageBarsScreen');
const loadPreferencesLogScreen = () => import('../screens/PreferencesLogScreen');

const LazyStudyStageScreen = lazy(loadStudyStageScreen);
const LazyRouteTimelineScreen = lazy(loadRouteTimelineScreen);
const LazyCoverageBarsScreen = lazy(loadCoverageBarsScreen);
const LazyPreferencesLogScreen = lazy(loadPreferencesLogScreen);

const EMPTY_REVIEW_QUEUE: ReviewQueueSummary = {
  dueNow: [],
  dueSoon: [],
  stable: [],
  groups: []
};

function createEmptyReplayedState(): ReplayedStudyState {
  return {
    session: freshSession(),
    fsrsCards: {},
    attemptCountsByItem: {},
    lastConfusedByItem: {},
    lastExerciseByItem: {},
    exposedItemIds: {},
    weakPoints: [],
    validLatenciesByType: {
      kana: [],
      palabra: [],
      kanji: [],
      frase: []
    },
    validLatenciesByExercise: {}
  };
}

function sameEventLog(a: StudyLogEvent[], b: StudyLogEvent[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]?.id !== b[i]?.id) return false;
  }
  return true;
}

function resolveInitialTheme(): ThemeDefinition {
  if (typeof window !== 'undefined') {
    let stored: string | null = null;
    try {
      stored = window.localStorage?.getItem('shirube.theme.v1') ?? null;
    } catch {
      stored = null;
    }
    if (stored) {
      return resolveTheme(stored);
    }
    try {
      if (window.matchMedia?.('(prefers-color-scheme: dark)').matches) {
        return resolveTheme('sumi-oscuro');
      }
    } catch {
      // Ignorar errores de matchMedia
    }
  }
  return resolveTheme();
}

export function preloadScreen(screen: ScreenId): void {
  switch (screen) {
    case 'hoy':
      // TodayScreen forma parte del bundle inicial síncrono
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

const ScreenSkeleton: FC = () => (
  <div
    aria-busy="true"
    aria-label="Cargando vista"
    className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0"
  >
    <div className="sm:hidden flex items-center justify-between px-4 h-12 border-b border-line bg-canvas">
      <div className="h-5 w-24 rounded-[var(--r-sm)] skeleton-block" />
      <div className="h-7 w-7 rounded-[var(--r-sm)] skeleton-block" />
    </div>

    <div className="hidden sm:block w-full border-b border-line bg-canvas">
      <div className="max-w-2xl mx-auto px-6 h-14 flex items-center justify-between gap-4">
        <div className="h-6 w-7 rounded-[var(--r-sm)] skeleton-block" />
        <div className="flex items-center gap-6">
          <div className="h-4 w-9 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-11 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-16 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-12 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-5 w-5 rounded-full skeleton-block" />
        </div>
      </div>
    </div>

    <div className="flex-1 flex flex-col justify-center max-w-xl w-full mx-auto px-6 py-6">
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-[var(--r-sm)] border border-line shrink-0 skeleton-block" />
          <div className="space-y-2.5 flex-1 w-full max-w-sm">
            <div className="h-3 w-36 rounded-[var(--r-sm)] mx-auto sm:mx-0 skeleton-block" />
            <div className="h-7 w-4/5 rounded-[var(--r-sm)] mx-auto sm:mx-0 skeleton-block" />
            <div className="h-4 w-3/5 rounded-[var(--r-sm)] mx-auto sm:mx-0 skeleton-block" />
          </div>
        </div>

        <div className="space-y-3">
          <div className="h-14 w-full rounded-[var(--r-sm)] border border-line skeleton-block-accent" />
          <div className="flex flex-wrap items-center justify-center sm:justify-between gap-3">
            <div className="h-4 w-40 rounded-[var(--r-sm)] skeleton-block" />
            <div className="h-4 w-44 rounded-[var(--r-sm)] skeleton-block" />
          </div>
        </div>

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4">
          <div className="h-3.5 w-28 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-3.5 w-20 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-3.5 w-24 rounded-[var(--r-sm)] skeleton-block" />
        </div>
      </div>
    </div>

    <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-paper h-12 px-4 grid grid-cols-4 items-center gap-4">
      <div className="h-3.5 w-10 mx-auto rounded-[var(--r-sm)] skeleton-block" />
      <div className="h-3.5 w-10 mx-auto rounded-[var(--r-sm)] skeleton-block" />
      <div className="h-3.5 w-14 mx-auto rounded-[var(--r-sm)] skeleton-block" />
      <div className="h-3.5 w-12 mx-auto rounded-[var(--r-sm)] skeleton-block" />
    </div>
  </div>
);

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

class ScreenErrorBoundary extends Component<
  { onRetry: () => void; children: ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { onRetry: () => void; children: ReactNode }) {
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

export const OneThingShell: FC = () => {
  const themes = discoveredThemes;
  const [activeTheme, setActiveTheme] = useState<ThemeDefinition>(resolveInitialTheme);
  const [screen, setScreen] = useState<ScreenId>(resolveInitialScreenFromUrl);
  const [weakPointsOnlyMode, setWeakPointsOnlyMode] = useState(false);
  const [profileRegistry, setProfileRegistry] = useState<ProfileRegistry>(loadProfileRegistry);
  const activeProfileId = profileRegistry.activeProfileId;
  const [events, setEvents] = useState<StudyLogEvent[]>([]);
  const [hydratedProfileId, setHydratedProfileId] = useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] = useState<StudySyncResult | null>(null);
  const isHydrating = hydratedProfileId !== activeProfileId;

  useEffect(() => {
    applyTheme(activeTheme.id);
  }, [activeTheme]);

  useEffect(() => {
    if (screen !== 'hoy') {
      preloadScreen(screen);
    }
  }, [screen]);

  useEffect(() => {
    if (isHydrating || screen === 'estudio' || typeof window === 'undefined') return;
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof w.requestIdleCallback === 'function') {
      const idleId = w.requestIdleCallback(() => preloadScreen('estudio'), { timeout: 1200 });
      return () => w.cancelIdleCallback?.(idleId);
    }
    const timerId = window.setTimeout(() => preloadScreen('estudio'), 250);
    return () => window.clearTimeout(timerId);
  }, [isHydrating, screen]);

  useEffect(() => {
    let cancelled = false;
    registerPageVisibilityFlush();

    void loadAllStudyEvents(activeProfileId)
      .then((loaded) => {
        if (cancelled) return;
        setEvents((prev) => (sameEventLog(prev, loaded) ? prev : loaded));
        setHydratedProfileId(activeProfileId);

        if (resolveConfiguredSyncEndpoint()) {
          void synchronizeProfileEvents({ profileId: activeProfileId })
            .then((res) => {
              if (cancelled) return;
              setLastSyncResult(res);
              setEvents((prev) =>
                res.pulledCount === 0 && sameEventLog(prev, res.events) ? prev : res.events
              );
            })
            .catch(() => {
              // synchronizeProfileEvents gestiona offline-fallback internamente
            });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEvents([]);
          setHydratedProfileId(activeProfileId);
        }
      });

    const unsubscribe = subscribeToLocalTabSync((signal) => {
      if (signal.profileId === activeProfileId) {
        void loadAllStudyEvents(activeProfileId).then((reloaded) => {
          if (!cancelled) {
            setEvents((prev) => (sameEventLog(prev, reloaded) ? prev : reloaded));
          }
        });
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeProfileId]);

  const replayed = useMemo<ReplayedStudyState>(() => {
    if (events.length === 0) {
      return createEmptyReplayedState();
    }
    return replayStudyEventsToState(events);
  }, [events]);

  const currentLesson = useMemo(() => {
    return lessonFor(replayed.session.currentLessonId) ?? lessons[0]!;
  }, [replayed.session.currentLessonId]);

  const reviewQueue = useMemo<ReviewQueueSummary>(() => {
    if (isHydrating || replayed.session.attempts.length === 0) {
      return EMPTY_REVIEW_QUEUE;
    }
    return buildReviewQueue(replayed.session);
  }, [isHydrating, replayed.session]);

  const dueReviewsCount = reviewQueue.dueNow.length;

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
            setLastSyncResult(res);
            setEvents((prev) =>
              res.pulledCount === 0 && sameEventLog(prev, res.events) ? prev : res.events
            );
          });
        }
      });
    },
    [activeProfileId, currentLesson.id]
  );

  const handleSelectLessonFromMap = useCallback(
    (lessonId: string) => {
      const targetLesson = lessonFor(lessonId);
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

  const handleSwitchProfile = useCallback(
    (nextProfileId: string) => {
      const { registry } = switchActiveProfile(nextProfileId);
      if (registry.activeProfileId !== activeProfileId) {
        setHydratedProfileId(null);
        setEvents([]);
        setLastSyncResult(null);
      }
      setProfileRegistry(registry);
    },
    [activeProfileId]
  );

  const handleCreateProfile = useCallback(
    (name: string) => {
      const { registry } = createLearnerProfile(name);
      if (registry.activeProfileId !== activeProfileId) {
        setHydratedProfileId(null);
        setEvents([]);
        setLastSyncResult(null);
      }
      setProfileRegistry(registry);
    },
    [activeProfileId]
  );

  const handleSyncNow = useCallback(async (endpointOverride?: string) => {
    const res = await synchronizeProfileEvents({
      profileId: activeProfileId,
      endpointOverride
    });
    setLastSyncResult(res);
    setEvents((prev) =>
      res.pulledCount === 0 && sameEventLog(prev, res.events) ? prev : res.events
    );
    return res;
  }, [activeProfileId]);

  return (
    <ScreenErrorBoundary onRetry={() => handleNavigate('hoy')}>
      {isHydrating ? (
        <ScreenSkeleton />
      ) : (
        <Suspense fallback={<ScreenSkeleton />}>
          {screen === 'hoy' && (
            <TodayScreen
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
              onPreloadScreen={preloadScreen}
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
              onPreloadScreen={preloadScreen}
            />
          )}

          {screen === 'cobertura' && (
            <LazyCoverageBarsScreen
              session={replayed.session}
              currentLesson={currentLesson}
              activeThemeId={activeTheme.id}
              onToggleTheme={handleToggleTheme}
              onNavigate={handleNavigate}
              onPreloadScreen={preloadScreen}
            />
          )}

          {screen === 'ajustes' && (
            <LazyPreferencesLogScreen
              themes={themes}
              activeThemeId={activeTheme.id}
              onSelectTheme={handleSelectTheme}
              events={events}
              replayedState={replayed}
              reviewQueue={reviewQueue}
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
              onPreloadScreen={preloadScreen}
            />
          )}
        </Suspense>
      )}
    </ScreenErrorBoundary>
  );
};

export default OneThingShell;
