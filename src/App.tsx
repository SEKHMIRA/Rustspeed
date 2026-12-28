import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  BookOpen,
  Cpu,
  FileText,
  Gauge,
  Menu,
  Play,
  Terminal,
  X,
} from 'lucide-react';
import { BenchmarksView } from './components/BenchmarksView';
import { CliView } from './components/CliView';
import { CompareView } from './components/CompareView';
import { MemoryView } from './components/MemoryView';
import { OverviewView } from './components/OverviewView';
import { RecommendationsView } from './components/RecommendationsView';
import { ReportsView } from './components/ReportsView';
import { ALGORITHMS, PROJECT_DATE_LABEL, SUITES } from './engine/algorithms';
import { BASELINE_SESSIONS } from './engine/reports';
import { runBenchmarkSession } from './engine/runner';
import { BenchmarkConfig, BenchmarkSession, NavSection, RunProgress } from './types/bench';

const STORAGE_KEY = 'rustspeed_sessions_v1';

const NAV_ITEMS: { id: NavSection; label: string; icon: typeof Gauge }[] = [
  { id: 'overview', label: 'Aperçu & images', icon: Gauge },
  { id: 'benchmarks', label: 'Benchmarks', icon: Activity },
  { id: 'compare', label: 'Comparaison', icon: BarChart3 },
  { id: 'memory', label: 'Analyse mémoire', icon: Cpu },
  { id: 'reports', label: 'Rapports', icon: FileText },
  { id: 'cli', label: 'Interface CLI', icon: Terminal },
  { id: 'recommendations', label: 'Recommandations', icon: BookOpen },
];

function loadSessions(): BenchmarkSession[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return BASELINE_SESSIONS;
    const parsed = JSON.parse(raw) as BenchmarkSession[];
    if (!Array.isArray(parsed) || parsed.length === 0) return BASELINE_SESSIONS;
    // Always preserve baselines at the end if missing
    const existingIds = new Set(parsed.map((s) => s.id));
    const missing = BASELINE_SESSIONS.filter((b) => !existingIds.has(b.id));
    return [...parsed, ...missing];
  } catch {
    return BASELINE_SESSIONS;
  }
}

export default function App() {
  const [section, setSection] = useState<NavSection>('overview');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [sessions, setSessions] = useState<BenchmarkSession[]>(() => loadSessions());
  const [activeSessionId, setActiveSessionId] = useState<string>(() => loadSessions()[0].id);

  const [config, setConfig] = useState<BenchmarkConfig>({
    suite: 'sort',
    algoIds: ALGORITHMS.filter((a) => a.suite === 'sort' && a.defaultSelected).map((a) => a.id),
    size: SUITES[0].defaultSize,
    distribution: 'random',
    warmupIters: 4,
    measureIters: 20,
    label: '',
  });

  const [progress, setProgress] = useState<RunProgress>({
    active: false,
    currentAlgoName: '',
    completedAlgos: 0,
    totalAlgos: 0,
    currentIter: 0,
    totalIters: 0,
    phase: 'idle',
  });

  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // ignore quota errors
    }
  }, [sessions]);

  const activeSession = useMemo(
    () => sessions.find((s) => s.id === activeSessionId) ?? sessions[0],
    [sessions, activeSessionId]
  );

  const handleSessionCreated = (session: BenchmarkSession) => {
    setSessions((prev) => [session, ...prev]);
    setActiveSessionId(session.id);
  };

  const handleStartRun = async () => {
    if (progress.active) return;
    setSection('benchmarks');
    const controller = new AbortController();
    abortRef.current = controller;
    try {
      const result = await runBenchmarkSession(config, setProgress, controller.signal);
      if (result.results.length > 0 && !controller.signal.aborted) {
        handleSessionCreated(result);
      }
    } finally {
      abortRef.current = null;
      setProgress((p) => ({ ...p, active: false, phase: 'idle' }));
    }
  };

  const handleStopRun = () => {
    abortRef.current?.abort();
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const next = prev.filter((s) => s.id !== id);
      if (activeSessionId === id && next.length > 0) {
        setActiveSessionId(next[0].id);
      }
      return next.length > 0 ? next : BASELINE_SESSIONS;
    });
  };

  const handleUpdateNotes = (id: string, notes: string) => {
    setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, notes } : s)));
  };

  const currentNav = NAV_ITEMS.find((n) => n.id === section) ?? NAV_ITEMS[0];

  const navigate = (next: NavSection) => {
    setSection(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'auto' });
  };

  return (
    <div className="min-h-screen bg-[#F6F7F8] text-[#121519] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-[#FFFFFF] border-r border-[#DFE3E8] sticky top-0 h-screen">
        <div className="px-6 h-16 flex items-center border-b border-[#EEF0F3]">
          <button
            onClick={() => navigate('overview')}
            className="font-display text-xl font-bold tracking-tight text-[#121519] whitespace-nowrap shrink-0"
          >
            RustSpeed
          </button>
        </div>

        <nav className="flex-1 px-3 py-5 space-y-1 overflow-y-auto" aria-label="Navigation principale">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                onClick={() => navigate(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2.5 text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-[#FFF7ED] text-[#9A3412]'
                    : 'text-[#525B66] hover:bg-[#F6F7F8] hover:text-[#121519]'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${active ? 'text-[#C2410C]' : 'text-[#747E8A]'}`}
                  strokeWidth={1.75}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="px-6 py-4 border-t border-[#EEF0F3] text-xs text-[#747E8A] space-y-1">
          <p className="font-medium text-[#525B66]">Édition du lundi 21 déc. 2026</p>
          <p>Benchmarks locaux · CLI incluse</p>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#121519]/40"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-[#FFFFFF] h-full flex flex-col border-r border-[#DFE3E8]">
            <div className="px-5 h-14 flex items-center justify-between border-b border-[#EEF0F3]">
              <span className="font-display text-lg font-bold text-[#121519]">RustSpeed</span>
              <button
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Fermer le menu"
                className="p-2 text-[#525B66]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 p-3 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = section === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => navigate(item.id)}
                    className={`w-full flex items-center gap-3 px-3 py-3 text-sm font-medium rounded-lg ${
                      active ? 'bg-[#FFF7ED] text-[#9A3412]' : 'text-[#525B66]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 bg-[#FFFFFF]/95 backdrop-blur-sm border-b border-[#DFE3E8] px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Ouvrir le menu"
              className="lg:hidden p-2 -ml-2 text-[#525B66] hover:text-[#121519] rounded-lg shrink-0"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0">
              <span className="font-display font-bold text-[#121519] lg:hidden whitespace-nowrap shrink-0">
                RustSpeed
              </span>
              <span className="hidden sm:inline text-[#747E8A] whitespace-nowrap shrink-0">
                RustSpeed
              </span>
              <span className="hidden sm:inline text-[#B8C0CC]" aria-hidden="true">
                /
              </span>
              <span className="font-medium text-[#121519] truncate">{currentNav.label}</span>
            </div>
          </div>

          <button
            onClick={() => void handleStartRun()}
            disabled={progress.active}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>{progress.active ? 'Mesure en cours…' : 'Lancer un test'}</span>
          </button>
        </header>

        <main className="flex-1 px-4 sm:px-8 py-8 max-w-[1220px] w-full mx-auto">
          {section === 'overview' && (
            <OverviewView
              activeSession={activeSession}
              sessionsCount={sessions.length}
              onNavigate={navigate}
              onQuickRun={() => void handleStartRun()}
            />
          )}
          {section === 'benchmarks' && (
            <BenchmarksView
              config={config}
              onConfigChange={setConfig}
              onStartRun={() => void handleStartRun()}
              onStopRun={handleStopRun}
              progress={progress}
              activeSession={activeSession}
            />
          )}
          {section === 'compare' && (
            <CompareView
              sessions={sessions}
              activeSession={activeSession}
              onSelectSession={setActiveSessionId}
            />
          )}
          {section === 'memory' && <MemoryView activeSession={activeSession} />}
          {section === 'reports' && (
            <ReportsView
              sessions={sessions}
              activeSession={activeSession}
              onSelectSession={setActiveSessionId}
              onDeleteSession={handleDeleteSession}
              onUpdateNotes={handleUpdateNotes}
            />
          )}
          {section === 'cli' && (
            <CliView
              sessions={sessions}
              activeSession={activeSession}
              onSessionCreated={handleSessionCreated}
            />
          )}
          {section === 'recommendations' && <RecommendationsView />}
        </main>

        <footer className="px-4 sm:px-8 py-6 border-t border-[#DFE3E8] text-xs text-[#747E8A] flex flex-wrap items-center justify-between gap-2 max-w-[1220px] w-full mx-auto no-print">
          <span>RustSpeed · {PROJECT_DATE_LABEL}</span>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate('cli')}
              className="hover:text-[#121519] transition-colors"
            >
              Documentation CLI
            </button>
            <button
              onClick={() => navigate('recommendations')}
              className="hover:text-[#121519] transition-colors"
            >
              Recommandations
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
