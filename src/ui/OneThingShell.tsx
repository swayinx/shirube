import {
  Component,
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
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
import { ArrowLeft } from 'lucide-react';
import {
  getStageForLessonId,
  isCatalogStageLoaded,
  lessonFor,
  lessons,
  onCatalogHydrated
} from '../course/catalog';
import {
  ensureStageReady,
  ensureStagesForEvents,
  schedulePrefetchNextStage
} from '../course/stage-loader';
import { buildReviewQueueFromCards, type ReviewQueueSummary } from '../course/reviews';
import { evaluateLessonEligibility } from '../course/eligibility';
import {
  isLocalDevPreviewEnabled,
  readDevPreviewParams
} from '../learning/dev-preview';
import type { TextPracticeAttemptInput } from '../course/texts-loader';
import {
  createLearnerProfile,
  loadProfileRegistry,
  type ProfileRegistry,
  switchActiveProfile
} from '../learning/profile-store';
import {
  appendStudyEvent,
  applyStudyEventToState,
  countActiveStudyEvents,
  createEmptyReplayedState,
  ensureFireEdgesLoaded,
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
  markProfileSyncPending,
  registerAutoOnlineSync,
  resolveConfiguredSyncEndpoint,
  type StudySyncResult,
  subscribeToLocalTabSync,
  synchronizeProfileEvents
} from '../learning/study-sync';
import TodayScreen, { type ScreenId } from '../screens/TodayScreen';
import TopContextBar from './TopContextBar';

const loadStudyStageScreen = () => import('../screens/StudyStageScreen');
const loadRouteTimelineScreen = () => import('../screens/RouteTimelineScreen');
const loadCoverageBarsScreen = () => import('../screens/CoverageBarsScreen');
const loadPreferencesLogScreen = () => import('../screens/PreferencesLogScreen');
const loadTextsPracticeScreen = () => import('../screens/TextsPracticeScreen');
const loadGrammarLabScreen = () => import('../screens/GrammarLabScreen');
const loadPitchDiscriminationExercise = () => import('./PitchDiscriminationExercise');
const loadJlptMockScreen = () => import('../screens/JlptMockScreen');
const loadGuidedOutputPanel = () => import('./GuidedOutputPanel');
const loadWritingLabScreen = () => import('../screens/WritingLabScreen');

const LazyStudyStageScreen = lazy(loadStudyStageScreen);
const LazyRouteTimelineScreen = lazy(loadRouteTimelineScreen);
const LazyCoverageBarsScreen = lazy(loadCoverageBarsScreen);
const LazyPreferencesLogScreen = lazy(loadPreferencesLogScreen);
const LazyTextsPracticeScreen = lazy(loadTextsPracticeScreen);
const LazyGrammarLabScreen = lazy(loadGrammarLabScreen);
const LazyPitchDiscriminationExercise = lazy(loadPitchDiscriminationExercise);
const LazyJlptMockScreen = lazy(loadJlptMockScreen);
const LazyGuidedOutputPanel = lazy(loadGuidedOutputPanel);
const LazyWritingLabScreen = lazy(loadWritingLabScreen);

export type PracticeSubView =
  | 'none'
  | 'textos'
  | 'contrastes'
  | 'pitch'
  | 'jlpt'
  | 'output'
  | 'trazos';

const TEXT_ATTEMPTS_STORAGE_KEY = 'shirube.text-attempts.v1';

function recordTextPracticeAttempt(attempt: TextPracticeAttemptInput): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const raw = window.localStorage.getItem(TEXT_ATTEMPTS_STORAGE_KEY);
    const prev: Array<TextPracticeAttemptInput & { at: string }> = raw ? JSON.parse(raw) : [];
    const list = Array.isArray(prev) ? prev : [];
    list.push({ ...attempt, at: new Date().toISOString() });
    const bounded = list.length > 1000 ? list.slice(-1000) : list;
    window.localStorage.setItem(TEXT_ATTEMPTS_STORAGE_KEY, JSON.stringify(bounded));
  } catch (_err) {
    // Registro separado de textos; nunca contamina study-event-log ni FSRS.
  }
}

const EMPTY_REVIEW_QUEUE: ReviewQueueSummary = {
  dueNow: [],
  dueSoon: [],
  stable: [],
  groups: []
};

function sameEventLog(a: StudyLogEvent[], b: StudyLogEvent[]): boolean {
  if (a === b) return true;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (a[i]?.id !== b[i]?.id) return false;
  }
  return true;
}

function resolveInitialTheme(): ThemeDefinition {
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

const SkeletonTopBarPlaceholder: FC = () => (
  <>
    <div className="sm:hidden flex items-center justify-between px-4 h-12 border-b border-line bg-canvas">
      <div className="h-5 w-24 rounded-[var(--r-sm)] skeleton-block" />
      <div className="h-7 w-7 rounded-[var(--r-sm)] skeleton-block" />
    </div>

    <div className="hidden sm:block w-full border-b border-line bg-canvas">
      <div className="max-w-3xl mx-auto px-6 h-14 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="h-6 w-7 rounded-[var(--r-sm)] skeleton-block shrink-0" />
        </div>
        <div className="flex items-center gap-6 shrink-0">
          <div className="h-4 w-9 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-11 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-16 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-12 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-5 w-5 mx-2.5 rounded-full skeleton-block" />
        </div>
      </div>
    </div>
  </>
);

const SkeletonMobileBottomNav: FC = () => (
  <div className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-paper h-12 px-4 grid grid-cols-4 items-center gap-4">
    <div className="h-3.5 w-10 mx-auto rounded-[var(--r-sm)] skeleton-block" />
    <div className="h-3.5 w-10 mx-auto rounded-[var(--r-sm)] skeleton-block" />
    <div className="h-3.5 w-14 mx-auto rounded-[var(--r-sm)] skeleton-block" />
    <div className="h-3.5 w-12 mx-auto rounded-[var(--r-sm)] skeleton-block" />
  </div>
);

const TodaySkeletonBody: FC = () => (
  <main className="flex-1 flex flex-col justify-center max-w-xl w-full mx-auto px-6 py-6">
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
  </main>
);

const MapaSkeletonBody: FC = () => (
  <main className="flex-1 max-w-3xl w-full mx-auto px-6 py-6 space-y-6">
    <section className="border border-line bg-paper rounded-[var(--r-sm)] p-4 space-y-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div className="space-y-1.5">
          <div className="h-5 w-40 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-3 w-64 rounded-[var(--r-sm)] skeleton-block" />
        </div>
        <div className="flex items-center gap-4">
          <div className="h-3.5 w-28 rounded-[var(--r-sm)] skeleton-block-accent" />
          <div className="h-3.5 w-24 rounded-[var(--r-sm)] skeleton-block" />
        </div>
      </div>
      <div className="divide-y divide-line border-t border-line">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="py-2 flex items-center justify-between gap-4">
            <div className="h-3.5 w-24 rounded-[var(--r-sm)] skeleton-block" />
            <div className="h-3.5 w-28 rounded-[var(--r-sm)] skeleton-block" />
          </div>
        ))}
      </div>
    </section>

    <section className="border border-line bg-paper rounded-[var(--r-sm)] p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="h-3 w-44 rounded-[var(--r-sm)] skeleton-block" />
        <div className="h-3 w-28 rounded-[var(--r-sm)] skeleton-block" />
      </div>
      <div className="flex flex-wrap gap-2">
        <div className="h-7 w-16 rounded-[var(--r-sm)] skeleton-block-accent" />
        <div className="h-7 w-24 rounded-[var(--r-sm)] skeleton-block" />
        <div className="h-7 w-20 rounded-[var(--r-sm)] skeleton-block" />
        <div className="h-7 w-20 rounded-[var(--r-sm)] skeleton-block" />
        <div className="h-7 w-24 rounded-[var(--r-sm)] skeleton-block" />
      </div>
      <div className="h-9 w-full rounded-[var(--r-sm)] skeleton-block" />
    </section>

    <div className="space-y-3">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="border border-line bg-paper rounded-[var(--r-sm)] p-4 space-y-3"
        >
          <div className="flex items-center justify-between gap-4">
            <div className="h-5 w-36 rounded-[var(--r-sm)] skeleton-block" />
            <div className="h-4 w-20 rounded-[var(--r-sm)] skeleton-block" />
          </div>
          <div className="h-1.5 w-full rounded-full bg-line overflow-hidden">
            <div className="h-full w-1/3 rounded-full skeleton-block-accent" />
          </div>
        </div>
      ))}
    </div>
  </main>
);

const CoberturaSkeletonBody: FC = () => (
  <main className="flex-1 px-6 py-6">
    <div className="max-w-[640px] mx-auto">
      <header className="border-b border-line pb-3 mb-6">
        <div className="h-6 w-36 rounded-[var(--r-sm)] skeleton-block" />
      </header>

      <div className="divide-y divide-line border-b border-line">
        {['w-1/4', 'w-1/6', 'w-2/5'].map((barWidth, i) => (
          <div key={i} className="py-5 space-y-2.5">
            <div className="flex items-baseline justify-between gap-4">
              <div className="h-5 w-20 rounded-[var(--r-sm)] skeleton-block" />
              <div className="flex items-baseline gap-4">
                <div className="h-4 w-36 rounded-[var(--r-sm)] skeleton-block" />
                <div className="h-3.5 w-14 rounded-[var(--r-sm)] skeleton-block" />
              </div>
            </div>
            <div className="h-1.5 w-full bg-line rounded-full overflow-hidden">
              <div className={`h-full ${barWidth} rounded-full skeleton-block-accent`} />
            </div>
          </div>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <div className="h-3.5 w-40 rounded-[var(--r-sm)] skeleton-block" />
        <div className="h-3.5 w-24 rounded-[var(--r-sm)] skeleton-block" />
      </div>
    </div>
  </main>
);

const AjustesSkeletonBody: FC = () => (
  <main className="flex-1 px-6 py-8">
    <div className="max-w-[640px] mx-auto">
      <header className="border-b border-line pb-4 mb-8">
        <div className="h-6 w-24 rounded-[var(--r-sm)] skeleton-block" />
      </header>

      <section className="pb-8 border-b border-line space-y-4">
        <div className="h-5 w-16 rounded-[var(--r-sm)] skeleton-block" />
        <div className="flex flex-wrap gap-3">
          <div className="h-9 w-28 rounded-[var(--r-sm)] skeleton-block-accent" />
          <div className="h-9 w-28 rounded-[var(--r-sm)] skeleton-block" />
        </div>
      </section>

      <section className="py-8 border-b border-line space-y-4">
        <div className="flex items-baseline justify-between gap-2">
          <div className="h-5 w-28 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-3.5 w-12 rounded-[var(--r-sm)] skeleton-block" />
        </div>
        <div className="flex flex-wrap gap-2">
          <div className="h-8 w-24 rounded-[var(--r-sm)] skeleton-block-accent" />
          <div className="h-8 w-24 rounded-[var(--r-sm)] skeleton-block" />
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          <div className="h-8 w-44 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-8 w-28 rounded-[var(--r-sm)] skeleton-block" />
        </div>
      </section>

      <section className="py-8 border-b border-line space-y-3">
        <div className="h-5 w-40 rounded-[var(--r-sm)] skeleton-block" />
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {[0, 1, 2, 3, 4, 5].map((i) => (
            <div
              key={i}
              className="p-3 border border-line bg-paper rounded-[var(--r-sm)] space-y-2"
            >
              <div className="h-3 w-24 rounded-[var(--r-sm)] skeleton-block" />
              <div className="h-5 w-10 rounded-[var(--r-sm)] skeleton-block" />
            </div>
          ))}
        </div>
      </section>

      <section className="pt-8 space-y-4">
        <div className="h-5 w-52 rounded-[var(--r-sm)] skeleton-block" />
        <div className="flex flex-wrap gap-3">
          <div className="h-9 w-36 rounded-[var(--r-sm)] skeleton-block-accent" />
          <div className="h-9 w-32 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-9 w-32 rounded-[var(--r-sm)] skeleton-block" />
        </div>
      </section>
    </div>
  </main>
);

const StudySkeleton: FC = () => (
  <div
    aria-busy="true"
    aria-label="Cargando sesión de estudio"
    className="min-h-dvh bg-canvas text-ink"
  >
    <main className="study-viewport-grid max-w-3xl mx-auto px-4 sm:px-6">
      <div className="flex items-center justify-between gap-3 h-[40px]">
        <div className="h-6 w-14 rounded-[var(--r-sm)] skeleton-block" />
        <div className="flex-1 h-1.5 rounded-full bg-line overflow-hidden max-w-md mx-auto">
          <div className="h-full w-1/5 rounded-full skeleton-block-accent" />
        </div>
        <div className="h-4 w-12 rounded-[var(--r-sm)] skeleton-block" />
      </div>

      <div className="my-auto w-full max-w-2xl mx-auto flex flex-col justify-center gap-3 pb-[7dvh] sm:pb-[9dvh] pt-2">
        <div className="ficha-papel w-full px-6 py-6 sm:px-8 flex flex-col items-center justify-center gap-4 min-h-[190px] sm:min-h-[210px]">
          <div className="h-3 w-28 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-12 w-36 rounded-[var(--r-sm)] skeleton-block" />
          <div className="h-4 w-44 rounded-[var(--r-sm)] skeleton-block" />
        </div>

        <div className="max-w-2xl w-full mx-auto py-3 border-b-2 border-line">
          <div className="h-6 w-40 rounded-[var(--r-sm)] skeleton-block" />
        </div>

        <div className="feedback-slot max-w-2xl mx-auto w-full px-5 py-3 border border-line bg-paper flex items-center">
          <div className="h-4 w-48 rounded-[var(--r-sm)] skeleton-block" />
        </div>
      </div>
    </main>
  </div>
);

const ScreenSkeleton: FC<{ screen: ScreenId; bodyOnly?: boolean }> = ({
  screen,
  bodyOnly = false
}) => {
  if (screen === 'estudio') {
    return <StudySkeleton />;
  }

  const body = (
    <>
      {screen === 'mapa' && <MapaSkeletonBody />}
      {screen === 'cobertura' && <CoberturaSkeletonBody />}
      {screen === 'ajustes' && <AjustesSkeletonBody />}
      {screen === 'hoy' && <TodaySkeletonBody />}
    </>
  );

  if (bodyOnly) {
    return body;
  }

  return (
    <div
      aria-busy="true"
      aria-label={`Cargando ${screen}`}
      className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0"
    >
      <SkeletonTopBarPlaceholder />
      {body}
      <SkeletonMobileBottomNav />
    </div>
  );
};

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
  const [activeSubView, setActiveSubView] = useState<PracticeSubView>('none');
  const [writingLabInitialItemId, setWritingLabInitialItemId] = useState<string | null>(null);
  const [weakPointsOnlyMode, setWeakPointsOnlyMode] = useState(false);
  const [profileRegistry, setProfileRegistry] = useState<ProfileRegistry>(loadProfileRegistry);
  const activeProfileId = profileRegistry.activeProfileId;
  const [events, setEvents] = useState<StudyLogEvent[]>([]);
  const [replayed, setReplayed] = useState<ReplayedStudyState>(() => createEmptyReplayedState());
  const eventsRef = useRef(events);
  eventsRef.current = events;
  const profileEpochRef = useRef(0);
  const lessonNavEpochRef = useRef(0);
  const activeProfileIdRef = useRef(activeProfileId);
  if (activeProfileIdRef.current !== activeProfileId) {
    activeProfileIdRef.current = activeProfileId;
    profileEpochRef.current += 1;
    lessonNavEpochRef.current += 1;
  }
  const [lessonLoadError, setLessonLoadError] = useState<string | null>(null);
  const [devPreviewLessonId, setDevPreviewLessonId] = useState<string | null>(null);
  const [isLoadingDevPreview, setIsLoadingDevPreview] = useState<boolean>(() => {
    if (!isLocalDevPreviewEnabled()) return false;
    const params = readDevPreviewParams();
    return Boolean(params.lesson || params.stage);
  });
  const [hydratedProfileId, setHydratedProfileId] = useState<string | null>(null);
  const [lastSyncResult, setLastSyncResult] = useState<StudySyncResult | null>(null);
  const [authenticatedEmail, setAuthenticatedEmail] = useState<string | null>(null);
  const [catalogRevision, setCatalogRevision] = useState(0);
  const [resetEpoch, setResetEpoch] = useState(0);
  const isHydrating = hydratedProfileId !== activeProfileId || isLoadingDevPreview;

  useEffect(() => {
    return onCatalogHydrated(() => {
      setCatalogRevision((prev) => prev + 1);
    });
  }, []);

  useEffect(() => {
    if (!resolveConfiguredSyncEndpoint()) return;
    let cancelled = false;
    const unsubAutoOnline = registerAutoOnlineSync({
      getProfileId: () => activeProfileId,
      onSyncResult: async (res) => {
        if (cancelled) return;
        setLastSyncResult(res);
        const changed = !(res.pulledCount === 0 && sameEventLog(eventsRef.current, res.events));
        if (changed) {
          await ensureStagesForEvents(res.events, 'Fundamentos');
          if (cancelled) return;
          if (countActiveStudyEvents(res.events) === 0) {
            setResetEpoch((prev) => prev + 1);
          }
          setEvents(res.events);
          setReplayed(
            res.events.length === 0
              ? createEmptyReplayedState()
              : replayStudyEventsToState(res.events)
          );
        }
      }
    });
    return () => {
      cancelled = true;
      unsubAutoOnline();
    };
  }, [activeProfileId]);

  useEffect(() => {
    applyTheme(activeTheme.id, { persist: false });
  }, [activeTheme]);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const onStorage = (ev: StorageEvent) => {
      if (ev.key === 'shirube.theme.v1' && ev.newValue) {
        const next = themes.find((t) => t.id === ev.newValue);
        if (next) {
          applyTheme(next.id, { persist: false });
          setActiveTheme(next);
        }
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [themes]);

  useEffect(() => {
    if (!isLocalDevPreviewEnabled()) {
      setIsLoadingDevPreview(false);
      return;
    }
    const { stage, lesson } = readDevPreviewParams();
    if (!stage && !lesson) {
      setIsLoadingDevPreview(false);
      return;
    }
    let cancelled = false;
    const targetStage = (lesson ? getStageForLessonId(lesson) : undefined) ?? stage ?? 'Fundamentos';

    const resolveTarget = () => {
      if (cancelled) return;
      if (lesson && lessonFor(lesson)) {
        setDevPreviewLessonId(lesson);
      } else if (stage) {
        const firstInStage = lessons.find((l) => l.stage === stage);
        if (firstInStage) {
          setDevPreviewLessonId(firstInStage.id);
        }
      }
      setIsLoadingDevPreview(false);
    };

    if (!isCatalogStageLoaded(targetStage)) {
      void ensureStageReady(targetStage)
        .then(resolveTarget)
        .catch(() => {
          if (!cancelled) {
            setIsLoadingDevPreview(false);
          }
        });
    } else {
      resolveTarget();
    }

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!resolveConfiguredSyncEndpoint()) return;
    let cancelled = false;
    void fetch('/api/v1/me', {
      credentials: 'same-origin',
      cache: 'no-store',
      redirect: 'error',
      headers: { 'X-Requested-With': 'XMLHttpRequest' }
    })
      .then(async (res) => {
        if (cancelled || !res.ok) return;
        const contentType = res.headers.get('Content-Type') ?? '';
        if (!contentType.startsWith('application/json')) return;
        const data = (await res.json()) as { email?: unknown };
        if (!cancelled && typeof data.email === 'string' && data.email.trim()) {
          setAuthenticatedEmail(data.email.trim());
        }
      })
      .catch(() => {
        // Ignorar en dev local o sin conexión; el estado permanece null.
      });
    return () => {
      cancelled = true;
    };
  }, []);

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

    void Promise.all([loadAllStudyEvents(activeProfileId), ensureFireEdgesLoaded()])
      .then(async ([loaded]) => {
        if (cancelled) return;
        await ensureStagesForEvents(loaded, 'Fundamentos');
        if (cancelled) return;
        const nextReplayed =
          loaded.length === 0 ? createEmptyReplayedState() : replayStudyEventsToState(loaded);
        setEvents((prev) => (sameEventLog(prev, loaded) ? prev : loaded));
        setReplayed(nextReplayed);
        setHydratedProfileId(activeProfileId);

        if (resolveConfiguredSyncEndpoint()) {
          void synchronizeProfileEvents({ profileId: activeProfileId })
            .then(async (res) => {
              if (cancelled) return;
              setLastSyncResult(res);
              const changed = !(res.pulledCount === 0 && sameEventLog(eventsRef.current, res.events));
              if (changed) {
                await ensureStagesForEvents(res.events, 'Fundamentos');
                if (cancelled) return;
                if (countActiveStudyEvents(res.events) === 0) {
                  setResetEpoch((prev) => prev + 1);
                }
                setEvents(res.events);
                setReplayed(
                  res.events.length === 0
                    ? createEmptyReplayedState()
                    : replayStudyEventsToState(res.events)
                );
              }
            })
            .catch(() => {
              // synchronizeProfileEvents gestiona offline-fallback internamente
            });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setEvents([]);
          setReplayed(createEmptyReplayedState());
          setHydratedProfileId(activeProfileId);
        }
      });

    const unsubscribe = subscribeToLocalTabSync((signal) => {
      if (signal.profileId === activeProfileId) {
        void loadAllStudyEvents(activeProfileId).then(async (reloaded) => {
          if (!cancelled && !sameEventLog(eventsRef.current, reloaded)) {
            await ensureStagesForEvents(reloaded, 'Fundamentos');
            if (cancelled) return;
            if (countActiveStudyEvents(reloaded) === 0) {
              setResetEpoch((prev) => prev + 1);
            }
            setEvents(reloaded);
            setReplayed(
              reloaded.length === 0
                ? createEmptyReplayedState()
                : replayStudyEventsToState(reloaded)
            );
          }
        });
      }
    });

    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [activeProfileId]);

  const effectiveLessonId =
    isLocalDevPreviewEnabled() && devPreviewLessonId
      ? devPreviewLessonId
      : replayed.session.currentLessonId;

  const currentLesson = useMemo(() => {
    void catalogRevision;
    return lessonFor(effectiveLessonId) ?? lessons[0]!;
  }, [catalogRevision, effectiveLessonId]);

  const isEphemeralDevPreview =
    isLocalDevPreviewEnabled() &&
    devPreviewLessonId !== null &&
    currentLesson.id === devPreviewLessonId;

  useEffect(() => {
    if (isHydrating) return;
    return schedulePrefetchNextStage(currentLesson.stage ?? 'Fundamentos');
  }, [isHydrating, currentLesson.stage]);

  const reviewQueue = useMemo<ReviewQueueSummary>(() => {
    void catalogRevision;
    if (isHydrating || replayed.session.attempts.length === 0) {
      return EMPTY_REVIEW_QUEUE;
    }
    return buildReviewQueueFromCards(replayed.session, replayed.fsrsCardsByItemModality);
  }, [catalogRevision, isHydrating, replayed.session, replayed.fsrsCardsByItemModality]);

  const dueReviewsCount = reviewQueue.dueNow.length;

  const handleNavigate = useCallback((target: ScreenId) => {
    if (target !== 'estudio') {
      setWeakPointsOnlyMode(false);
    }
    setActiveSubView('none');
    setScreen(target);
  }, []);

  const handleRecordExposureEvent = useCallback(
    (partial: Omit<StudyExposureEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>) => {
      if (isEphemeralDevPreview) return;
      const ev: StudyExposureEvent = {
        ...partial,
        id: `evt-exp-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: activeProfileId,
        at: new Date().toISOString()
      };
      setEvents((prev) => [...prev, ev]);
      setReplayed((prev) => applyStudyEventToState(prev, ev));
      void appendStudyEvent(ev).then(() => {
        if (resolveConfiguredSyncEndpoint()) {
          markProfileSyncPending(activeProfileId, 1);
        }
        broadcastLocalTabSync(activeProfileId);
      });
    },
    [activeProfileId, isEphemeralDevPreview]
  );

  const handleRecordAttemptEvent = useCallback(
    (partial: Omit<StudyAttemptEvent, 'id' | 'schemaVersion' | 'profileId' | 'at'>) => {
      if (isEphemeralDevPreview) return;
      const ev: StudyAttemptEvent = {
        ...partial,
        id: `evt-att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        schemaVersion: STUDY_LOG_SCHEMA_VERSION,
        profileId: activeProfileId,
        at: new Date().toISOString()
      };
      setEvents((prev) => [...prev, ev]);
      setReplayed((prev) => applyStudyEventToState(prev, ev));
      void appendStudyEvent(ev).then(() => {
        if (resolveConfiguredSyncEndpoint()) {
          markProfileSyncPending(activeProfileId, 1);
        }
        broadcastLocalTabSync(activeProfileId);
      });
    },
    [activeProfileId, isEphemeralDevPreview]
  );

  const handleSessionLifecycle = useCallback(
    (
      action: 'start' | 'complete' | 'exit_midway',
      cardsCompleted: number,
      totalCardsPlanned: number
    ) => {
      if (isEphemeralDevPreview) return;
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
      setReplayed((prev) => applyStudyEventToState(prev, ev));
      void appendStudyEvent(ev).then(() => {
        broadcastLocalTabSync(activeProfileId);
        if (resolveConfiguredSyncEndpoint()) {
          markProfileSyncPending(activeProfileId, 1);
        }
        if ((action === 'complete' || action === 'exit_midway') && resolveConfiguredSyncEndpoint()) {
          const syncEpoch = profileEpochRef.current;
          void synchronizeProfileEvents({ profileId: activeProfileId }).then(async (res) => {
            if (syncEpoch !== profileEpochRef.current) return;
            setLastSyncResult(res);
            const changed = !(res.pulledCount === 0 && sameEventLog(eventsRef.current, res.events));
            if (changed) {
              await ensureStagesForEvents(res.events, 'Fundamentos');
              if (syncEpoch !== profileEpochRef.current) return;
              setEvents(res.events);
              setReplayed(
                res.events.length === 0
                  ? createEmptyReplayedState()
                  : replayStudyEventsToState(res.events)
              );
            }
          });
        }
      });
    },
    [activeProfileId, currentLesson.id, isEphemeralDevPreview]
  );

  const handleSelectLessonFromMap = useCallback(
    (lessonId: string) => {
      const targetLessonPre = lessonFor(lessonId);
      const isLockedLesson = targetLessonPre
        ? evaluateLessonEligibility(replayed.session, targetLessonPre).status === 'locked'
        : false;
      const devPreview = isLocalDevPreviewEnabled();
      if (isLockedLesson && !devPreview) {
        setLessonLoadError('Completa primero las bases requeridas antes de abrir esta lección.');
        return;
      }

      const navEpoch = ++lessonNavEpochRef.current;
      const profileEpoch = profileEpochRef.current;
      setLessonLoadError(null);
      const openLesson = () => {
        if (navEpoch !== lessonNavEpochRef.current || profileEpoch !== profileEpochRef.current) return;
        const targetLesson = lessonFor(lessonId);
        const lockedNow = targetLesson
          ? evaluateLessonEligibility(replayed.session, targetLesson).status === 'locked'
          : false;
        if (lockedNow && !devPreview) {
          setLessonLoadError('Completa primero las bases requeridas antes de abrir esta lección.');
          return;
        }
        if (!lockedNow) {
          setDevPreviewLessonId(null);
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
          setReplayed((prev) => applyStudyEventToState(prev, ev));
          void appendStudyEvent(ev).then(() => broadcastLocalTabSync(activeProfileId));
        } else if (devPreview) {
          setDevPreviewLessonId(lessonId);
        }
        setWeakPointsOnlyMode(false);
        setActiveSubView('none');
        setScreen('estudio');
      };

      const targetStage = getStageForLessonId(lessonId) ?? 'Fundamentos';
      if (!isCatalogStageLoaded(targetStage)) {
        void ensureStageReady(targetStage)
          .then(openLesson)
          .catch(() => {
            if (navEpoch !== lessonNavEpochRef.current || profileEpoch !== profileEpochRef.current) return;
            setLessonLoadError('No se pudo cargar el contenido de esa lección. Verifica tu conexión e inténtalo de nuevo.');
          });
      } else {
        openLesson();
      }
    },
    [activeProfileId, replayed.session]
  );

  const handleStartWeakPointsBatch = useCallback(() => {
    setWeakPointsOnlyMode(true);
    setActiveSubView('none');
    setScreen('estudio');
  }, []);

  const handleSelectTheme = useCallback(
    (themeId: string) => {
      const next = themes.find((t) => t.id === themeId);
      if (next) {
        applyTheme(next.id, { persist: true });
        setActiveTheme(next);
      }
    },
    [themes]
  );

  const handleToggleTheme = useCallback(() => {
    const next = themes.find((t) => t.scheme !== activeTheme.scheme);
    if (next) {
      applyTheme(next.id, { persist: true });
      setActiveTheme(next);
    }
  }, [activeTheme.scheme, themes]);

  const handleSwitchProfile = useCallback(
    (nextProfileId: string) => {
      const { registry } = switchActiveProfile(nextProfileId);
      if (registry.activeProfileId !== activeProfileId) {
        setDevPreviewLessonId(null);
        setHydratedProfileId(null);
        setEvents([]);
        setReplayed(createEmptyReplayedState());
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
        setDevPreviewLessonId(null);
        setHydratedProfileId(null);
        setEvents([]);
        setReplayed(createEmptyReplayedState());
        setLastSyncResult(null);
      }
      setProfileRegistry(registry);
    },
    [activeProfileId]
  );

  const handleSyncNow = useCallback(async (endpointOverride?: string) => {
    const syncEpoch = profileEpochRef.current;
    const res = await synchronizeProfileEvents({
      profileId: activeProfileId,
      endpointOverride
    });
    if (syncEpoch !== profileEpochRef.current) return res;
    setLastSyncResult(res);
    const changed = !(res.pulledCount === 0 && sameEventLog(eventsRef.current, res.events));
    if (changed) {
      await ensureStagesForEvents(res.events, 'Fundamentos');
      if (syncEpoch !== profileEpochRef.current) return res;
      if (countActiveStudyEvents(res.events) === 0) {
        setResetEpoch((prev) => prev + 1);
      }
      setEvents(res.events);
      setReplayed(
        res.events.length === 0
          ? createEmptyReplayedState()
          : replayStudyEventsToState(res.events)
      );
    }
    return res;
  }, [activeProfileId]);

  const handleSignOut = useCallback(async () => {
    if (typeof window === 'undefined') return;
    if ('caches' in window) {
      try {
        const keys = await window.caches.keys();
        await Promise.all(
          keys
            .filter((key) => key.startsWith('shirube'))
            .map((key) => window.caches.delete(key))
        );
      } catch (_err) {
        // Continuar al cierre de sesión oficial aunque Cache API no esté disponible.
      }
    }
    window.location.assign('/cdn-cgi/access/logout');
  }, []);

  return (
    <ScreenErrorBoundary
      onRetry={() => {
        setActiveSubView('none');
        handleNavigate('hoy');
      }}
    >
      {isHydrating ? (
        <ScreenSkeleton screen={screen} />
      ) : activeSubView !== 'none' ? (
        <Suspense
          fallback={
            <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
              <div className="mx-auto w-full max-w-2xl">
                <div className="h-8 w-40 rounded-[var(--r-sm)] skeleton-block" />
              </div>
            </div>
          }
        >
          {activeSubView === 'textos' && (
            <LazyTextsPracticeScreen
              onBack={() => setActiveSubView('none')}
              exposedItemIds={replayed.exposedItemIds}
              onRecordTextAttempt={recordTextPracticeAttempt}
            />
          )}

          {activeSubView === 'contrastes' && (
            <LazyGrammarLabScreen onBack={() => setActiveSubView('none')} />
          )}

          {activeSubView === 'pitch' && (
            <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
              <div className="mx-auto w-full max-w-2xl space-y-6">
                <header className="flex items-center justify-between gap-4">
                  <button
                    type="button"
                    onClick={() => setActiveSubView('none')}
                    className="inline-flex items-center gap-2 text-sm text-muted hover:text-ink transition-colors cursor-pointer"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Volver</span>
                  </button>
                </header>
                <h1 className="text-2xl font-bold text-ink">Acento tonal</h1>
                <LazyPitchDiscriminationExercise />
              </div>
            </div>
          )}

          {activeSubView === 'jlpt' && (
            <LazyJlptMockScreen onBack={() => setActiveSubView('none')} />
          )}

          {activeSubView === 'output' && (
            <div className="min-h-dvh bg-canvas text-ink px-4 py-6 sm:px-6">
              <LazyGuidedOutputPanel onBack={() => setActiveSubView('none')} />
            </div>
          )}

          {activeSubView === 'trazos' && (
            <LazyWritingLabScreen
              session={replayed.session}
              currentLesson={currentLesson}
              exposedItemIds={replayed.exposedItemIds}
              fsrsCardsByItemModality={replayed.fsrsCardsByItemModality}
              initialItemId={writingLabInitialItemId}
              returnLabelEs={screen === 'estudio' ? 'Volver a Estudio' : 'Volver'}
              onRecordAttemptEvent={handleRecordAttemptEvent}
              onBack={() => {
                setWritingLabInitialItemId(null);
                setActiveSubView('none');
              }}
            />
          )}
        </Suspense>
      ) : screen === 'estudio' ? (
        <Suspense fallback={<ScreenSkeleton screen="estudio" />}>
          <LazyStudyStageScreen
            key={`${activeProfileId}:${resetEpoch}`}
            session={replayed.session}
            lesson={currentLesson}
            weakPoints={replayed.weakPoints}
            exposedItemIds={replayed.exposedItemIds}
            fsrsCardsByItemModality={replayed.fsrsCardsByItemModality}
            fireImplicitCredits={replayed.fireImplicitCredits}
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
            onOpenWritingLab={(itemId) => {
              setWritingLabInitialItemId(itemId ?? null);
              setActiveSubView('trazos');
            }}
            onAdvanceToLesson={handleSelectLessonFromMap}
            onExit={() => handleNavigate('hoy')}
          />
        </Suspense>
      ) : (
        <div className="min-h-dvh flex flex-col bg-canvas text-ink pb-16 sm:pb-0">
          <TopContextBar
            activeScreen={screen}
            currentLesson={currentLesson}
            onNavigate={handleNavigate}
            onPreload={preloadScreen}
            activeThemeId={activeTheme.id}
            onToggleTheme={handleToggleTheme}
          />

          {lessonLoadError && (
            <div
              role="alert"
              className="mx-auto my-2 max-w-2xl px-4 py-2 border border-danger bg-danger-soft text-danger text-xs rounded-[var(--r-sm)] flex items-center justify-between gap-3"
            >
              <span>{lessonLoadError}</span>
              <button
                type="button"
                onClick={() => setLessonLoadError(null)}
                className="underline font-semibold cursor-pointer shrink-0"
              >
                Cerrar
              </button>
            </div>
          )}

          <Suspense fallback={<ScreenSkeleton screen={screen} bodyOnly />}>
            {screen === 'hoy' && (
              <TodayScreen
                session={replayed.session}
                lesson={currentLesson}
                dueReviewsCount={dueReviewsCount}
                weakPoints={replayed.weakPoints}
                exposedItemIds={replayed.exposedItemIds}
                fsrsCardsByItemModality={replayed.fsrsCardsByItemModality}
                fireImplicitCredits={replayed.fireImplicitCredits}
                onStartStudy={() => {
                  setWeakPointsOnlyMode(false);
                  setScreen('estudio');
                }}
                onNavigate={handleNavigate}
                onPreloadScreen={preloadScreen}
              />
            )}

            {screen === 'mapa' && (
              <LazyRouteTimelineScreen
                session={replayed.session}
                currentLesson={currentLesson}
                fsrsCards={replayed.fsrsCards}
                weakPoints={replayed.weakPoints}
                onSelectLesson={handleSelectLessonFromMap}
                onStartWeakPointsBatch={handleStartWeakPointsBatch}
                onOpenPracticeLab={setActiveSubView}
              />
            )}

            {screen === 'cobertura' && (
              <LazyCoverageBarsScreen
                session={replayed.session}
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
                  const importEpoch = profileEpochRef.current;
                  const importProfileId = activeProfileId;
                  if (countActiveStudyEvents(nextEvents) === 0) {
                    setResetEpoch((prev) => prev + 1);
                  }
                  void ensureStagesForEvents(nextEvents, 'Fundamentos').then(() => {
                    if (importEpoch !== profileEpochRef.current) return;
                    setEvents(nextEvents);
                    setReplayed(
                      nextEvents.length === 0
                        ? createEmptyReplayedState()
                        : replayStudyEventsToState(nextEvents)
                    );
                    broadcastLocalTabSync(importProfileId);
                  });
                }}
                profileRegistry={profileRegistry}
                lastSyncResult={lastSyncResult}
                authenticatedEmail={authenticatedEmail}
                onSwitchProfile={handleSwitchProfile}
                onCreateProfile={handleCreateProfile}
                onSyncNow={handleSyncNow}
                onSignOut={handleSignOut}
              />
            )}
          </Suspense>
        </div>
      )}
    </ScreenErrorBoundary>
  );
};

export default OneThingShell;
