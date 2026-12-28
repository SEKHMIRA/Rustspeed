import { FormEvent, useEffect, useRef, useState } from 'react';
import { ALGORITHMS, PROJECT_DATE_LABEL, SUITES } from '../engine/algorithms';
import { exportSessionMarkdown, formatBytes, formatMs } from '../engine/reports';
import { runBenchmarkSession } from '../engine/runner';
import { BenchmarkSession, Distribution, SuiteId } from '../types/bench';

interface CliViewProps {
  sessions: BenchmarkSession[];
  activeSession: BenchmarkSession;
  onSessionCreated: (session: BenchmarkSession) => void;
}

interface CliLine {
  id: number;
  kind: 'cmd' | 'out' | 'err' | 'muted';
  text: string;
}

const INITIAL_LINES: CliLine[] = [
  {
    id: 1,
    kind: 'muted',
    text: `RustSpeed CLI · interface interactive · version initiale du ${PROJECT_DATE_LABEL}`,
  },
  {
    id: 2,
    kind: 'out',
    text: 'Tapez "help" pour voir les commandes disponibles ou essayez un exemple ci-dessous.',
  },
];

const QUICK_COMMANDS = [
  'help',
  'list',
  'bench --suite sort --size 6000 --iters 12',
  'bench --suite hash --size 40000 --iters 10',
  'mem',
  'history',
  'report --format md',
];

function parseCliFlags(tokens: string[]): Record<string, string> {
  const flags: Record<string, string> = {};
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.startsWith('--')) {
      const k = t.slice(2);
      const next = tokens[i + 1];
      if (next && !next.startsWith('--')) {
        flags[k] = next;
        i++;
      } else {
        flags[k] = 'true';
      }
    }
  }
  return flags;
}

export function CliView({ sessions, activeSession, onSessionCreated }: CliViewProps) {
  const [lines, setLines] = useState<CliLine[]>(INITIAL_LINES);
  const [input, setInput] = useState('');
  const [cmdHistory, setCmdHistory] = useState<string[]>([]);
  const [historyIdx, setHistoryIdx] = useState(-1);
  const [running, setRunning] = useState(false);
  const nextId = useRef(10);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [lines]);

  const append = (kind: CliLine['kind'], text: string) => {
    setLines((prev) => [...prev, { id: nextId.current++, kind, text }]);
  };

  const executeCommand = async (raw: string) => {
    const trimmed = raw.trim();
    if (!trimmed) return;
    append('cmd', `$ rustspeed ${trimmed}`);
    setCmdHistory((prev) => [trimmed, ...prev.slice(0, 30)]);
    setHistoryIdx(-1);

    const parts = trimmed.split(/\s+/);
    const cmd = parts[0].toLowerCase();
    const flags = parseCliFlags(parts.slice(1));

    if (cmd === 'clear') {
      setLines(INITIAL_LINES);
      return;
    }

    if (cmd === 'help') {
      append(
        'out',
        [
          'Commandes disponibles :',
          '  help                                          Affiche cette aide',
          '  list [--suite sort|search|hash|graph]         Liste les algorithmes',
          '  bench --suite <s> [--size N] [--iters K]      Exécute une suite en direct',
          '        [--algos a,b] [--dist random|reversed]',
          '  mem                                           Empreinte mémoire de la session active',
          '  history                                       Liste les campagnes enregistrées',
          '  report [--format md|json]                     Exporte la session active en sortie',
          '  date                                          Affiche la date de référence du projet',
          '  clear                                         Efface le terminal',
        ].join('\n')
      );
      return;
    }

    if (cmd === 'date') {
      append('out', `Date de référence du dépôt : ${PROJECT_DATE_LABEL} (2026-12-21T09:14:22+01:00)`);
      return;
    }

    if (cmd === 'list') {
      const targetSuite = flags.suite as SuiteId | undefined;
      const suites = targetSuite ? SUITES.filter((s) => s.id === targetSuite) : SUITES;
      if (suites.length === 0) {
        append('err', `Suite inconnue : ${targetSuite}`);
        return;
      }
      const out = suites
        .map((s) => {
          const algos = ALGORITHMS.filter((a) => a.suite === s.id)
            .map((a) => `  - ${a.id.padEnd(22)} ${a.timeComplexity.padEnd(14)} ${a.name}`)
            .join('\n');
          return `${s.label} (${s.id})\n${algos}`;
        })
        .join('\n\n');
      append('out', out);
      return;
    }

    if (cmd === 'history') {
      const out = sessions
        .map(
          (s, idx) =>
            `${String(idx + 1).padStart(2, ' ')}. ${s.id.padEnd(20)} ${s.config.suite.padEnd(7)} N=${String(s.config.size).padEnd(7)} ${s.name}`
        )
        .join('\n');
      append('out', out);
      return;
    }

    if (cmd === 'mem') {
      const rows = activeSession.results
        .filter((r) => !r.skippedReason)
        .map(
          (r) =>
            `${r.algoName.padEnd(24)} ${r.spaceComplexity.padEnd(10)} entree=${formatBytes(r.memory.inputBytes).padEnd(9)} aux=${formatBytes(r.memory.auxiliaryBytes).padEnd(9)} total=${formatBytes(r.memory.totalEstimatedBytes)}`
        )
        .join('\n');
      append('out', `Session active : ${activeSession.name}\n${rows}`);
      return;
    }

    if (cmd === 'report') {
      const fmt = flags.format || 'md';
      if (fmt === 'json') {
        append('out', JSON.stringify(activeSession, null, 2).slice(0, 1800) + '\n…');
      } else {
        append('out', exportSessionMarkdown(activeSession));
      }
      return;
    }

    if (cmd === 'bench') {
      const suite = (flags.suite || 'sort') as SuiteId;
      const suiteDef = SUITES.find((s) => s.id === suite);
      if (!suiteDef) {
        append('err', `Suite invalide "${suite}". Valeurs acceptées : sort, search, hash, graph.`);
        return;
      }
      const size = Math.max(100, Math.min(100000, Number(flags.size || suiteDef.defaultSize)));
      const iters = Math.max(5, Math.min(40, Number(flags.iters || 12)));
      const warmup = Math.max(1, Math.min(10, Number(flags.warmup || 3)));
      const dist = (flags.dist || 'random') as Distribution;
      const algoIds = flags.algos
        ? flags.algos.split(',').map((s) => s.trim())
        : ALGORITHMS.filter((a) => a.suite === suite && a.defaultSelected).map((a) => a.id);

      const validIds = algoIds.filter((id) =>
        ALGORITHMS.some((a) => a.id === id && a.suite === suite)
      );
      if (validIds.length === 0) {
        append('err', `Aucun algorithme valide pour la suite ${suite}.`);
        return;
      }

      setRunning(true);
      append(
        'muted',
        `Exécution : suite=${suite} N=${size} warmup=${warmup} iters=${iters} algos=${validIds.join(',')}`
      );
      try {
        const session = await runBenchmarkSession(
          {
            suite,
            algoIds: validIds,
            size,
            distribution: dist,
            warmupIters: warmup,
            measureIters: iters,
            label: `CLI ${suite} · N=${size.toLocaleString('fr-FR')}`,
          },
          () => {}
        );
        onSessionCreated(session);
        const validRes = session.results.filter((r) => !r.skippedReason);
        const fastest = validRes.reduce(
          (a, b) => (a.medianMs < b.medianMs ? a : b),
          validRes[0]
        );
        const table = [
          'Algorithme               Médiane      Moyenne      p95          CV %    Ratio   Mém. aux.',
          '---------------------------------------------------------------------------------------',
          ...session.results.map((r) => {
            if (r.skippedReason) return `${r.algoName.padEnd(24)} ignoré (${r.skippedReason})`;
            const ratio = fastest ? `${(r.medianMs / fastest.medianMs).toFixed(2)}x` : '1.00x';
            return `${r.algoName.padEnd(24)} ${formatMs(r.medianMs).padEnd(12)} ${formatMs(r.meanMs).padEnd(12)} ${formatMs(r.p95Ms).padEnd(12)} ${(r.cvPercent.toFixed(1) + '%').padEnd(7)} ${ratio.padEnd(7)} ${formatBytes(r.memory.auxiliaryBytes)}`;
          }),
          '',
          `Session enregistrée sous ${session.id}.`,
        ].join('\n');
        append('out', table);
      } catch (err) {
        append('err', `Erreur d’exécution : ${err instanceof Error ? err.message : String(err)}`);
      } finally {
        setRunning(false);
      }
      return;
    }

    append('err', `Commande inconnue : "${cmd}". Tapez "help" pour la liste complète.`);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (running) return;
    const val = input;
    setInput('');
    void executeCommand(val);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowUp' && cmdHistory.length > 0) {
      e.preventDefault();
      const next = Math.min(cmdHistory.length - 1, historyIdx + 1);
      setHistoryIdx(next);
      setInput(cmdHistory[next]);
    } else if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (historyIdx <= 0) {
        setHistoryIdx(-1);
        setInput('');
      } else {
        const next = historyIdx - 1;
        setHistoryIdx(next);
        setInput(cmdHistory[next]);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#121519]">
          Interface CLI
        </h1>
        <p className="text-sm text-[#525B66] mt-1">
          Exécutez les mêmes commandes que le script autonome <span className="font-mono text-xs">cli/rustspeed.mjs</span> directement depuis le navigateur.
        </p>
      </div>

      {/* Quick command buttons */}
      <div className="flex flex-wrap items-center gap-2">
        {QUICK_COMMANDS.map((c) => (
          <button
            key={c}
            disabled={running}
            onClick={() => void executeCommand(c)}
            className="px-3 py-1.5 font-mono text-xs text-[#121519] bg-[#FFFFFF] hover:bg-[#FFF7ED] hover:text-[#9A3412] border border-[#DFE3E8] rounded-md transition-colors disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            {c}
          </button>
        ))}
      </div>

      {/* Terminal viewport */}
      <div className="rounded-xl overflow-hidden border border-[#1E293B] bg-[#11151B] text-[#E2E8F0]">
        <div className="px-4 py-2.5 border-b border-[#1E293B] flex items-center justify-between text-xs font-mono text-[#94A3B8]">
          <span>rustspeed — shell local</span>
          <span>{running ? 'exécution en cours…' : 'prêt'}</span>
        </div>

        <div className="p-5 font-mono text-xs leading-relaxed h-[430px] overflow-y-auto space-y-3">
          {lines.map((line) => (
            <pre
              key={line.id}
              className={`whitespace-pre-wrap break-words ${
                line.kind === 'cmd'
                  ? 'text-[#FB923C] font-medium'
                  : line.kind === 'err'
                  ? 'text-[#F87171]'
                  : line.kind === 'muted'
                  ? 'text-[#94A3B8]'
                  : 'text-[#E2E8F0]'
              }`}
            >
              {line.text}
            </pre>
          ))}
          <div ref={endRef} />
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex items-center gap-2 px-5 py-3 border-t border-[#1E293B] bg-[#0D1015]"
        >
          <span className="font-mono text-xs text-[#FB923C] shrink-0">rustspeed$</span>
          <input
            type="text"
            value={input}
            disabled={running}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="bench --suite sort --size 12000 --iters 15"
            className="flex-1 bg-transparent font-mono text-xs text-[#F8FAFC] placeholder:text-[#475569] outline-none"
            aria-label="Commande CLI RustSpeed"
          />
          <button
            type="submit"
            disabled={running || !input.trim()}
            className="px-3 py-1 text-xs font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded disabled:opacity-40 whitespace-nowrap shrink-0"
          >
            Exécuter
          </button>
        </form>
      </div>

      {/* Local Node.js CLI instructions */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-3">
        <h2 className="font-display text-base font-semibold text-[#121519]">
          Utilisation hors navigateur (Node.js)
        </h2>
        <p className="text-sm text-[#525B66]">
          Le dépôt inclut <span className="font-mono text-xs">cli/rustspeed.mjs</span> sans aucune dépendance externe pour lancer vos mesures depuis un terminal Linux, macOS ou Windows.
        </p>
        <pre className="p-4 rounded-lg bg-[#F6F7F8] border border-[#DFE3E8] font-mono text-xs text-[#121519] overflow-x-auto leading-relaxed">
{`node cli/rustspeed.mjs list
node cli/rustspeed.mjs bench --suite sort --size 20000 --dist reversed --iters 25
node cli/rustspeed.mjs bench --suite sort --algos quicksort,mergesort --format md --output rapport.md`}
        </pre>
      </section>
    </div>
  );
}
