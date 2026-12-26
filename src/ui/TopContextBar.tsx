import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';
import { type Lesson } from '../course/catalog';
import { formatLocationWithinLevel } from '../course/frequency-coverage';
import { loadProfileRegistry } from '../learning/profile-store';
import {
  getSyncStatusSnapshot,
  subscribeSyncStatus,
  type SyncStatusSnapshot
} from '../learning/study-sync';
import Jp from './Jp';
import { resolveTheme } from '../theme';

export type ScreenId = 'hoy' | 'estudio' | 'mapa' | 'cobertura' | 'ajustes';

export interface TopContextBarProps {
  activeScreen: Exclude<ScreenId, 'estudio'>;
  currentLesson: Lesson;
  onNavigate: (screen: ScreenId) => void;
  onPreload?: (screen: ScreenId) => void;
  activeThemeId?: string;
  onToggleTheme?: () => void;
}

const NAV_DESTINATIONS: Array<{
  id: Exclude<ScreenId, 'estudio'>;
  labelEs: string;
}> = [
  { id: 'hoy', labelEs: 'Hoy' },
  { id: 'mapa', labelEs: 'Mapa' },
  { id: 'cobertura', labelEs: 'Cobertura' },
  { id: 'ajustes', labelEs: 'Ajustes' }
];

/**
 * Navegación visible con texto en Hoy, Mapa, Cobertura y Ajustes (NUNCA en Estudio):
 * - Cuatro destinos con etiqueta de texto: Hoy · Mapa · Cobertura · Ajustes (Parte 5.1).
 * - Escritorio (> 640px): barra superior con los cuatro destinos a tamaño de texto de cuerpo (1rem) y contraste >= 4.5:1.
 * - Móvil (<= 640px): barra inferior fija con los mismos cuatro destinos y objetivos táctiles >= 44x44 px.
 */
export const TopContextBar: React.FC<TopContextBarProps> = ({
  activeScreen,
  currentLesson,
  onNavigate,
  onPreload,
  activeThemeId,
  onToggleTheme
}) => {
  const locationLabel =
    activeScreen === 'hoy' ? null : formatLocationWithinLevel(currentLesson);
  const isDark = resolveTheme(activeThemeId).scheme === 'dark';

  const [syncStatus, setSyncStatus] = useState<SyncStatusSnapshot>(() =>
    getSyncStatusSnapshot(loadProfileRegistry().activeProfileId)
  );

  useEffect(() => {
    const refresh = () => {
      setSyncStatus(getSyncStatusSnapshot(loadProfileRegistry().activeProfileId));
    };
    refresh();
    return subscribeSyncStatus(refresh);
  }, []);

  const showPendingSyncChip = syncStatus.isOfflineOrDegraded && syncStatus.pending;
  const pendingSyncLabel =
    syncStatus.fallbackReason === 'auth_expired' ? 'Sesión pendiente' : 'Sync pendiente';

  return (
    <>
      {/* Móvil (<= 640px): Cabecera superior compacta con marca Shirube y botón de alternar tema */}
      <div className="sm:hidden flex items-center justify-between px-4 h-12 border-b border-line bg-canvas text-ink">
        <button
          type="button"
          onClick={() => onNavigate('hoy')}
          onTouchStart={() => onPreload?.('hoy')}
          aria-label="Shirube — Ir a Hoy"
          className="min-h-[44px] inline-flex items-center gap-1.5 text-ink hover:text-brand cursor-pointer transition-colors"
        >
          <Jp className="text-lg font-bold">標</Jp>
          <span className="text-xs font-bold tracking-wider uppercase text-muted">Shirube</span>
        </button>

        <div className="flex items-center gap-2">
          {showPendingSyncChip ? (
            <button
              type="button"
              data-sync-pending="true"
              onClick={() => onNavigate('ajustes')}
              title={syncStatus.messageEs ?? 'Cambios guardados localmente pendientes de sincronizar'}
              className="px-2 py-0.5 border border-warn bg-warn-soft text-warn rounded-[var(--r-sm)] text-[11px] font-semibold cursor-pointer"
            >
              {pendingSyncLabel}
            </button>
          ) : null}

          {onToggleTheme ? (
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
              className="min-h-[44px] min-w-[44px] inline-flex items-center justify-center -mr-2 text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors"
            >
              {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          ) : null}
        </div>
      </div>

      {/* Escritorio (> 640px): Barra superior visible con los 4 destinos con texto de cuerpo */}
      <header
        aria-label="Navegación principal escritorio"
        className="hidden sm:block w-full border-b border-line bg-canvas text-ink"
      >
        <div className="max-w-3xl mx-auto px-6 h-14 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4">
          <div className="flex items-center gap-3 min-w-0 overflow-hidden">
            <button
              type="button"
              onClick={() => onNavigate('hoy')}
              onMouseEnter={() => onPreload?.('hoy')}
              onFocus={() => onPreload?.('hoy')}
              aria-label="Shirube — Ir a Hoy"
              className="min-h-[44px] shrink-0 inline-flex items-center justify-center px-2 py-1 rounded-[var(--r-sm)] text-ink hover:text-brand cursor-pointer transition-colors"
            >
              <Jp className="text-lg font-bold">標</Jp>
            </button>

            {locationLabel ? (
              <span
                aria-label="Ubicación actual en el nivel"
                className="px-2.5 py-1 bg-paper border border-line rounded-[var(--r-sm)] text-xs text-ink font-semibold truncate max-w-[14rem]"
              >
                {locationLabel}
              </span>
            ) : null}

            {showPendingSyncChip ? (
              <button
                type="button"
                data-sync-pending="true"
                onClick={() => onNavigate('ajustes')}
                title={syncStatus.messageEs ?? 'Cambios guardados localmente pendientes de sincronizar'}
                className="px-2.5 py-1 border border-warn bg-warn-soft text-warn rounded-[var(--r-sm)] text-xs font-semibold shrink-0 cursor-pointer transition-colors"
              >
                {pendingSyncLabel}
              </button>
            ) : null}
          </div>

          <nav
            aria-label="Destinos principales"
            className="flex items-center gap-6 shrink-0"
          >
            {NAV_DESTINATIONS.map((dest) => {
              const isActive = activeScreen === dest.id;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => onNavigate(dest.id)}
                  onMouseEnter={() => onPreload?.(dest.id)}
                  onFocus={() => onPreload?.(dest.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`min-h-[44px] px-2 inline-grid place-items-center text-base cursor-pointer transition-colors ${
                    isActive
                      ? 'text-brand font-semibold underline decoration-2 underline-offset-8'
                      : 'text-ink hover:text-brand font-normal'
                  }`}
                >
                  <span
                    aria-hidden="true"
                    className="col-start-1 row-start-1 font-semibold invisible select-none pointer-events-none"
                  >
                    {dest.labelEs}
                  </span>
                  <span className="col-start-1 row-start-1">
                    {dest.labelEs}
                  </span>
                </button>
              );
            })}

            {onToggleTheme ? (
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
                className="min-h-[44px] min-w-[44px] shrink-0 inline-flex items-center justify-center text-muted hover:text-ink cursor-pointer rounded-[var(--r-sm)] transition-colors"
                title={isDark ? 'Tema claro' : 'Tema oscuro'}
              >
                {isDark ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
              </button>
            ) : (
              <span aria-hidden="true" className="w-[44px] h-[44px] shrink-0" />
            )}
          </nav>
        </div>
      </header>

      {/* Móvil (<= 640px): Barra inferior fija con los 4 destinos con texto y objetivos >= 44x44 px */}
      <nav
        aria-label="Destinos principales móvil"
        className="sm:hidden fixed bottom-0 left-0 right-0 z-30 border-t border-line bg-paper text-ink pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-4 max-w-md mx-auto">
          {NAV_DESTINATIONS.map((dest) => {
            const isActive = activeScreen === dest.id;
            return (
              <button
                key={dest.id}
                type="button"
                onClick={() => onNavigate(dest.id)}
                onTouchStart={() => onPreload?.(dest.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[48px] min-w-[48px] px-2 py-2 flex items-center justify-center text-sm cursor-pointer transition-colors ${
                  isActive
                    ? 'text-brand font-semibold border-t-2 border-brand bg-canvas'
                    : 'text-ink hover:text-brand font-normal'
                }`}
              >
                {dest.labelEs}
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
};

export default TopContextBar;
