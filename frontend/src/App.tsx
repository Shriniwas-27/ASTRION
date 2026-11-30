import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, CircleUserRound, Database, Orbit } from 'lucide-react';
import { MobileTopBar, NAV_ITEMS, Sidebar } from './components/Sidebar';
import { AsteroidInfoPage } from './pages/AsteroidInfoPage';
import { AsteroidSearchPage } from './pages/AsteroidSearchPage';
import { DataSourcesAboutPage } from './pages/DataSourcesAboutPage';
import { ExplainableAIPage } from './pages/ExplainableAIPage';
import { HazardClassificationPage } from './pages/HazardClassificationPage';
import { ModelPerformancePage } from './pages/ModelPerformancePage';
import { OrbitalVisualizationPage } from './pages/OrbitalVisualizationPage';
import { OverviewPage } from './pages/OverviewPage';
import { UncertaintyAnalysisPage } from './pages/UncertaintyAnalysisPage';
import { PROJECT_DISCLAIMER } from './data/researchMetadata';
import {
  parseNeoCsvBuffer,
  tryLoadStaticDatasetCsv,
} from './services/datasetService';
import {
  DatasetProvenance,
  PageId,
  RawNeoObservation,
  SelectedRecordState,
  UniqueAsteroidIdentity,
} from './types/astrion';

const INITIAL_PROVENANCE: DatasetProvenance = {
  fileName: null,
  fileSizeBytes: null,
  sha256: null,
  loadedFrom: null,
  importStatus: 'not_loaded',
  errorMessage: null,
  totalObservations: null,
  uniqueAsteroidCount: null,
  hazardousObservations: null,
  nonHazardousObservations: null,
  conflictingIdCount: null,
  loadedAtIso: null,
};

export function App() {
  const isDashboard = new URLSearchParams(window.location.search).get('view') === 'dashboard';
  const readPageFromHash = (): PageId => {
    const page = window.location.hash.slice(1) as PageId;
    return NAV_ITEMS.some((item) => item.id === page) ? page : 'overview';
  };
  const [activePage, setActivePage] = useState<PageId>(readPageFromHash);
  const [mobileOpen, setMobileOpen] = useState(false);

  const [asteroids, setAsteroids] = useState<UniqueAsteroidIdentity[]>([]);
  const [provenance, setProvenance] = useState<DatasetProvenance>(INITIAL_PROVENANCE);
  const [selection, setSelection] = useState<SelectedRecordState>({
    selectedAsteroid: null,
    selectedObservation: null,
  });

  const navigateToPage = useCallback((page: PageId) => {
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    setActivePage(page);
  }, []);

  useEffect(() => {
    const syncPage = () => setActivePage(readPageFromHash());
    window.addEventListener('popstate', syncPage);
    window.addEventListener('hashchange', syncPage);
    return () => {
      window.removeEventListener('popstate', syncPage);
      window.removeEventListener('hashchange', syncPage);
    };
  }, []);

  // Attempt automatic load if `public/data/neo.csv` is staged
  useEffect(() => {
    if (!isDashboard) return;
    let cancelled = false;
    const init = async () => {
      const result = await tryLoadStaticDatasetCsv();
      if (!cancelled && result) {
        setAsteroids(result.asteroids);
        setProvenance(result.provenance);
      }
    };
    void init();
    return () => {
      cancelled = true;
    };
  }, [isDashboard]);

  const handleUploadFile = useCallback(async (file: File) => {
    setProvenance((prev) => ({
      ...prev,
      importStatus: 'loading',
      errorMessage: null,
    }));

    try {
      const buffer = await file.arrayBuffer();
      const parsed = await parseNeoCsvBuffer(buffer, file.name, 'local-file');
      setAsteroids(parsed.asteroids);
      setProvenance(parsed.provenance);
      setSelection({ selectedAsteroid: null, selectedObservation: null });
    } catch (err) {
      setProvenance({
        ...INITIAL_PROVENANCE,
        importStatus: 'error',
        errorMessage:
          err instanceof Error ? err.message : 'Unable to parse CSV file.',
      });
    }
  }, []);

  const handleSelectRecord = useCallback(
    (asteroid: UniqueAsteroidIdentity, observation: RawNeoObservation) => {
      setSelection({
        selectedAsteroid: asteroid,
        selectedObservation: observation,
      });
    },
    []
  );

  const handleClearSelection = useCallback(() => {
    setSelection({ selectedAsteroid: null, selectedObservation: null });
  }, []);

  const activeNavLabel = NAV_ITEMS.find((item) => item.id === activePage)?.label ?? 'Overview';

  const renderPage = () => {
    switch (activePage) {
      case 'overview':
        return (
          <OverviewPage
            provenance={provenance}
            selection={selection}
            onUploadFile={handleUploadFile}
            onNavigate={navigateToPage}
          />
        );
      case 'search':
        return (
          <AsteroidSearchPage
            asteroids={asteroids}
            provenance={provenance}
            selection={selection}
            onUploadFile={handleUploadFile}
            onSelectRecord={handleSelectRecord}
            onClearSelection={handleClearSelection}
            onNavigate={navigateToPage}
          />
        );
      case 'info':
        return (
          <AsteroidInfoPage
            provenance={provenance}
            selection={selection}
            onSelectObservation={handleSelectRecord}
            onNavigate={navigateToPage}
          />
        );
      case 'classification':
        return (
          <HazardClassificationPage
            selection={selection}
            onNavigate={navigateToPage}
          />
        );
      case 'explainability':
        return (
          <ExplainableAIPage
            selection={selection}
            onNavigate={navigateToPage}
          />
        );
      case 'performance':
        return <ModelPerformancePage provenance={provenance} />;
      case 'orbital':
        return (
          <OrbitalVisualizationPage
            provenance={provenance}
            selection={selection}
          />
        );
      case 'uncertainty':
        return <UncertaintyAnalysisPage provenance={provenance} />;
      case 'about':
        return <DataSourcesAboutPage provenance={provenance} />;
      default:
        return null;
    }
  };

  if (!isDashboard) {
    return (
      <iframe
        title="ASTRION cinematic landing experience"
        src="/landing-sequence.html"
        className="fixed inset-0 h-full w-full border-0"
      />
    );
  }

  return (
    <div className="stitch-dashboard min-h-screen text-slate-100">
      <header className="stitch-topbar">
        <a className="stitch-wordmark" href="/?view=dashboard#overview" aria-label="ASTRION research suite">
          <span className="stitch-mark"><Orbit size={17} /></span>
          <span>ASTRION</span>
        </a>
        <div className="stitch-telemetry">
          <span className="stitch-telemetry-label">// TELEMETRY_FEED</span>
          <span className="stitch-chip">NEO-INDEX: {provenance.totalObservations?.toLocaleString('en-US') ?? 'AWAITING CSV'}</span>
          <span className="stitch-chip stitch-chip-active"><i /> LEAKAGE CHECK: ACTIVE</span>
          <span className="stitch-chip stitch-chip-muted">BACKEND: DISCONNECTED (PROTOTYPE)</span>
        </div>
        <nav className="stitch-topnav" aria-label="ASTRION suite">
          <a href="/?view=landing">Cinematic Landing</a>
          <a href="/?view=dashboard#overview" aria-current="page">Research Suite</a>
        </nav>
        <div className="stitch-clock"><span>◷</span> UTC {new Date().toISOString().slice(11, 19)}</div>
        <span className="stitch-avatar" aria-hidden="true"><CircleUserRound size={17} /></span>
      </header>

      <div className="stitch-subbar">
        <div className="stitch-subtitle"><strong>⌁ ASTRION</strong><span>//</span> RESEARCH WORKSTATION [SYS_NODE: ALPHA-7] <span>//</span> <em>ORBITAL DATA: NOT INTEGRATED</em></div>
        <div className="stitch-subtitle stitch-dataset-state"><Database size={13} /> DATASET: NEO.CSV — {provenance.importStatus === 'loaded' ? 'LOADED' : 'AWAITING FILE'} <span>//</span> <strong>LEAKAGE CONTROL: ACTIVE</strong></div>
        <div className="stitch-subbar-actions">
          <a href="/?view=landing"><ArrowLeft size={14} /> Cinematic Landing</a>
          <span><i /> FRONTEND PROTOTYPE ACTIVE</span>
        </div>
      </div>

      <div className="stitch-workspace">
        <Sidebar
          activePage={activePage}
          onNavigate={navigateToPage}
          provenance={provenance}
          selection={selection}
          onClearSelection={handleClearSelection}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
        />

        <div className="stitch-content flex min-w-0 flex-1 flex-col">
          <MobileTopBar
            activePageLabel={activeNavLabel}
            onOpenMenu={() => setMobileOpen(true)}
            selection={selection}
          />

          <main className="stitch-main w-full min-w-0 flex-1 px-4 py-4 sm:px-5 lg:px-5 lg:py-5">
            {renderPage()}
          </main>
        </div>
      </div>
      <footer className="stitch-footer">
        <span>© 2026 ASTRION ASTROPHYSICAL INTELLIGENCE ARCHIVE // RESEARCH PROTOTYPE</span>
        <span><b>SYS_NODE: ALPHA-7</b> <strong>STATUS: NOMINAL</strong></span>
        <p className="stitch-footer-disclaimer">{PROJECT_DISCLAIMER}</p>
      </footer>
    </div>
  );
}

export default App;
