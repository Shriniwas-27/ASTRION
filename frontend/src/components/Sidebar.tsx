import React from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  Database,
  FileSearch,
  Gauge,
  LayoutDashboard,
  Menu,
  Orbit,
  Search,
  ShieldAlert,
  Sparkles,
  X,
} from 'lucide-react';
import { BackendConnectionStatus, DatasetProvenance, PageId, SelectedRecordState } from '../types/astrion';

export interface NavItem {
  id: PageId;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: '1. Overview Deck', icon: LayoutDashboard },
  { id: 'search', label: '2. Asteroid Search', icon: Search },
  { id: 'info', label: '3. Astrometric Target', icon: FileSearch },
  { id: 'classification', label: '4. Hazard Classifier', icon: ShieldAlert },
  { id: 'explainability', label: '5. Explainable AI (SHAP)', icon: Sparkles },
  { id: 'performance', label: '6. Model Performance', icon: BarChart3 },
  { id: 'orbital', label: '7. Orbital Telemetry', icon: Orbit },
  { id: 'uncertainty', label: '8. Uncertainty / Brier', icon: Gauge },
  { id: 'about', label: '9. Sources & Team', icon: BookOpen },
];

const NAV_TAGS: Record<PageId, string> = {
  overview: 'ACTIVE', search: 'QUERY', info: 'INDEX', classification: 'LEAK_OFF',
  explainability: 'MATH', performance: 'EVAL_0', orbital: 'J2000', uncertainty: 'H(p)', about: 'CORPUS',
};

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  provenance: DatasetProvenance;
  selection: SelectedRecordState;
  backendAsteroidId: number | null;
  backendAsteroidName: string | null;
  onClearSelection: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  backendStatus: BackendConnectionStatus;
}

export const Sidebar: React.FC<SidebarProps> = ({
  activePage,
  onNavigate,
  provenance,
  selection,
  backendAsteroidId,
  backendAsteroidName,
  onClearSelection,
  mobileOpen,
  onCloseMobile,
  backendStatus,
}) => {
  const isDatasetLoaded = provenance.importStatus === 'loaded';

  const sidebarContent = (
    <div className="stitch-sidebar-inner flex h-full flex-col border-r border-slate-800/80 bg-[#100e0b]">
      {/* ASTRION Brand Header */}
      <div className="stitch-sidebar-heading flex items-center justify-between px-3 pb-2 pt-3">
        <div className="font-mono-tabular text-[10px] tracking-widest text-slate-400 uppercase">Tactical Modules</div>
        <span className="font-mono-tabular text-[10px] text-amber-400">9 Channels</span>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      {/* Navigation Links */}
      <nav aria-label="Primary navigation" className="stitch-nav flex-1 space-y-1 overflow-y-auto px-3 py-2">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                onNavigate(item.id);
                onCloseMobile();
              }}
              className={`stitch-nav-button group flex w-full items-center gap-2 rounded px-2 py-2 text-left text-xs font-medium transition-all duration-150 ${
                isActive
                  ? 'is-active border border-amber-500/25 bg-slate-800 text-amber-400 shadow-sm'
                  : 'border border-transparent text-slate-300 hover:border-slate-800 hover:bg-slate-800/40 hover:text-slate-100'
              }`}
            >
              <Icon
                className={`h-4 w-4 shrink-0 transition-colors ${
                  isActive ? 'text-amber-400' : 'text-slate-400 group-hover:text-slate-200'
                }`}
              />
              <span className="truncate">{item.label}</span>
              <span className={`stitch-nav-tag font-mono-tabular ml-auto text-[9px] ${isActive ? 'text-amber-300' : 'text-slate-500'}`}>{NAV_TAGS[item.id]}</span>
            </button>
          );
        })}
      </nav>

      {/* Independent local CSV and backend catalogue selections */}
      <div className="stitch-selection border-t border-slate-800/80 px-3 py-3">
        <div className="rounded border border-slate-800 bg-slate-900/60 p-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
              Local CSV selection
            </span>
            {selection.selectedAsteroid && (
              <button
                type="button"
                onClick={onClearSelection}
                className="text-[10px] font-medium text-cyan-400 hover:text-cyan-300"
              >
                Clear
              </button>
            )}
          </div>
          {selection.selectedAsteroid ? (
            <div className="mt-1.5 space-y-0.5">
              <p className="truncate text-xs font-semibold text-slate-100">
                {selection.selectedAsteroid.name}
              </p>
              <p className="font-mono-tabular text-[11px] text-slate-400">
                ID: {selection.selectedAsteroid.id}
              </p>
              {selection.selectedObservation && (
                <p className="font-mono-tabular text-[11px] text-cyan-300/90">
                  CSV Row #{selection.selectedObservation.sourceRowIndex}
                </p>
              )}
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">
              No local CSV observation selected.
            </p>
          )}
        </div>
        <div className="mt-2 rounded border border-slate-800 bg-slate-900/60 p-2.5">
          <span className="text-[10px] font-semibold tracking-wider text-slate-400 uppercase">
            Backend catalogue selection
          </span>
          {backendAsteroidId !== null ? (
            <div className="mt-1.5 space-y-0.5">
              <p className="truncate text-xs font-semibold text-slate-100">
                {backendAsteroidName || 'Name unavailable'}
              </p>
              <p className="font-mono-tabular text-[11px] text-cyan-300/90">
                Asteroid ID: {backendAsteroidId}
              </p>
            </div>
          ) : (
            <p className="mt-1 text-[11px] text-slate-500">No backend asteroid selected.</p>
          )}
        </div>
      </div>

      {/* System Status Footer */}
      <div className="stitch-sidebar-status border-t border-slate-800/80 px-3 py-3.5">
        <div className="flex items-start gap-2.5">
          <span
            className={`mt-1 h-2 w-2 shrink-0 rounded-full ${
              isDatasetLoaded ? 'bg-emerald-400' : 'bg-amber-400'
            }`}
          />
          <div className="min-w-0">
            <p className="text-[11px] font-medium leading-snug text-slate-300">
              {backendStatus === 'checking' ? 'Checking local backend connection' : backendStatus === 'connected' ? 'Backend connected · E_no_diameter serving model' : 'Backend unavailable · local CSV remains usable'}
            </p>
            <div className="mt-1.5 flex items-center gap-3 text-[10px] text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Database className="h-3 w-3" />
                {isDatasetLoaded ? 'CSV loaded' : 'CSV optional'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Cpu className="h-3 w-3" />
                {backendStatus === 'connected' ? 'Model ready' : backendStatus === 'checking' ? 'Checking' : 'Model offline'}
              </span>
              <span className="inline-flex items-center gap-1">
                <Activity className="h-3 w-3" />
                Prototype
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent left sidebar */}
      <aside className="hidden w-64 shrink-0 lg:block">{sidebarContent}</aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            onClick={onCloseMobile}
          />
          <aside className="relative z-10 w-72 max-w-[85vw]">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
};

export const MobileTopBar: React.FC<{
  activePageLabel: string;
  onOpenMenu: () => void;
  selection: SelectedRecordState;
}> = ({ activePageLabel, onOpenMenu, selection }) => (
  <header className="stitch-mobilebar sticky top-0 z-30 flex items-center justify-between border-b border-slate-800/80 bg-[#100e0b] px-4 py-3 lg:hidden">
    <div className="flex items-center gap-3">
      <button
        type="button"
        onClick={onOpenMenu}
        aria-label="Open navigation menu"
          className="rounded border border-slate-800 bg-slate-900/80 p-2 text-slate-200 hover:border-slate-700"
      >
        <Menu className="h-4 w-4" />
      </button>
      <div>
        <p className="text-xs font-bold tracking-[0.16em] text-amber-400">ASTRION</p>
        <p className="text-xs font-medium text-slate-200">{activePageLabel}</p>
      </div>
    </div>
    {selection.selectedAsteroid && (
      <span className="font-mono-tabular max-w-[140px] truncate rounded-full border border-cyan-500/30 bg-cyan-500/10 px-2.5 py-1 text-[10px] text-cyan-200">
        {selection.selectedAsteroid.id}
      </span>
    )}
  </header>
);
