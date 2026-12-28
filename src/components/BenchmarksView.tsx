import { useMemo } from 'react';
import { Play, Square, AlertCircle, CheckCircle2 } from 'lucide-react';
import { ALGORITHMS, DISTRIBUTIONS, SUITES } from '../engine/algorithms';
import { buildCliCommand } from '../engine/runner';
import { formatBytes, formatMs } from '../engine/reports';
import {
  BenchmarkConfig,
  BenchmarkSession,
  Distribution,
  RunProgress,
  SuiteId,
} from '../types/bench';

interface BenchmarksViewProps {
  config: BenchmarkConfig;
  onConfigChange: (next: BenchmarkConfig) => void;
  onStartRun: () => void;
  onStopRun: () => void;
  progress: RunProgress;
  activeSession: BenchmarkSession;
}

export function BenchmarksView({
  config,
  onConfigChange,
  onStartRun,
  onStopRun,
  progress,
  activeSession,
}: BenchmarksViewProps) {
  const currentSuite = SUITES.find((s) => s.id === config.suite) ?? SUITES[0];
  const suiteAlgos = useMemo(
    () => ALGORITHMS.filter((a) => a.suite === config.suite),
    [config.suite]
  );

  const cliPreview = useMemo(() => buildCliCommand(config), [config]);

  const handleSuiteSwitch = (suiteId: SuiteId) => {
    const def = SUITES.find((s) => s.id === suiteId)!;
    const defaultAlgos = ALGORITHMS.filter((a) => a.suite === suiteId && a.defaultSelected).map(
      (a) => a.id
    );
    onConfigChange({
      ...config,
      suite: suiteId,
      size: def.defaultSize,
      algoIds: defaultAlgos,
      label: '',
    });
  };

  const toggleAlgo = (id: string) => {
    const exists = config.algoIds.includes(id);
    if (exists && config.algoIds.length === 1) return; // keep at least one selected
    onConfigChange({
      ...config,
      algoIds: exists ? config.algoIds.filter((x) => x !== id) : [...config.algoIds, id],
    });
  };

  const validResults = activeSession.results.filter((r) => !r.skippedReason);
  const sortedResults = [...validResults].sort((a, b) => a.medianMs - b.medianMs);
  const maxMedian = sortedResults.reduce((m, r) => Math.max(m, r.medianMs), 0.001);
  const fastest = sortedResults[0]?.medianMs ?? 1;

  const progressPct =
    progress.totalAlgos > 0
      ? Math.min(
          100,
          Math.round(
            ((progress.completedAlgos +
              (progress.totalIters > 0 ? progress.currentIter / progress.totalIters : 0)) /
              progress.totalAlgos) *
              100
          )
        )
      : 0;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#121519]">
            Mesure du temps d’exécution
          </h1>
          <p className="text-sm text-[#525B66] mt-1">
            Configurez le jeu de données, les passes de chauffe et lancez une exécution réelle dans le navigateur.
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          {progress.active ? (
            <button
              onClick={onStopRun}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#B91C1C] hover:bg-[#991B1B] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Arrêter
            </button>
          ) : (
            <button
              onClick={onStartRun}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Play className="w-4 h-4 fill-current" />
              Exécuter la suite
            </button>
          )}
        </div>
      </div>

      {/* Suite selector segmented bar */}
      <div className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF0F3] rounded-lg w-fit">
        {SUITES.map((s) => (
          <button
            key={s.id}
            onClick={() => handleSuiteSwitch(s.id)}
            disabled={progress.active}
            className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 disabled:opacity-50 ${
              config.suite === s.id
                ? 'bg-[#FFFFFF] text-[#121519] shadow-xs'
                : 'text-[#525B66] hover:text-[#121519]'
            }`}
          >
            {s.shortLabel}
          </button>
        ))}
      </div>

      {/* Configuration & Algorithm Picker */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-5">
          <div>
            <h2 className="font-display text-base font-semibold text-[#121519]">
              Paramètres de campagne
            </h2>
            <p className="text-xs text-[#525B66] mt-1">{currentSuite.description}</p>
          </div>

          <div className="space-y-4">
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-[#525B66]">
                Nom du rapport (optionnel)
              </span>
              <input
                type="text"
                value={config.label ?? ''}
                onChange={(e) => onConfigChange({ ...config, label: e.target.value })}
                placeholder={`Ex. Test ${currentSuite.shortLabel} lundi`}
                disabled={progress.active}
                className="w-full px-3 py-2 text-sm bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] placeholder:text-[#747E8A] focus:bg-[#FFFFFF] focus:border-[#C2410C] outline-none"
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#525B66]">
                  Taille ({currentSuite.unitLabel})
                </span>
                <select
                  value={config.size}
                  onChange={(e) => onConfigChange({ ...config, size: Number(e.target.value) })}
                  disabled={progress.active}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
                >
                  {currentSuite.sizeOptions.map((n) => (
                    <option key={n} value={n}>
                      {n.toLocaleString('fr-FR')}
                    </option>
                  ))}
                </select>
              </label>

              {currentSuite.supportsDistribution && (
                <label className="block space-y-1.5">
                  <span className="text-xs font-medium text-[#525B66]">Distribution</span>
                  <select
                    value={config.distribution}
                    onChange={(e) =>
                      onConfigChange({ ...config, distribution: e.target.value as Distribution })
                    }
                    disabled={progress.active}
                    className="w-full px-3 py-2 text-sm bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
                  >
                    {DISTRIBUTIONS.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#525B66]">Passes warmup</span>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={config.warmupIters}
                  onChange={(e) =>
                    onConfigChange({
                      ...config,
                      warmupIters: Math.max(1, Math.min(20, Number(e.target.value) || 1)),
                    })
                  }
                  disabled={progress.active}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
                />
              </label>

              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-[#525B66]">Itérations mesurées</span>
                <input
                  type="number"
                  min={5}
                  max={60}
                  value={config.measureIters}
                  onChange={(e) =>
                    onConfigChange({
                      ...config,
                      measureIters: Math.max(5, Math.min(60, Number(e.target.value) || 5)),
                    })
                  }
                  disabled={progress.active}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
                />
              </label>
            </div>

            <div className="pt-2 border-t border-[#EEF0F3]">
              <p className="text-xs text-[#525B66] mb-1.5">Commande CLI équivalente</p>
              <code className="block font-mono text-[11px] leading-relaxed text-[#121519] bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg p-3 break-all">
                {cliPreview}
              </code>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EEF0F3] flex items-center justify-between gap-4">
            <h2 className="font-display text-base font-semibold text-[#121519]">
              Algorithmes sélectionnés ({config.algoIds.length}/{suiteAlgos.length})
            </h2>
            <button
              onClick={() =>
                onConfigChange({ ...config, algoIds: suiteAlgos.map((a) => a.id) })
              }
              disabled={progress.active}
              className="text-xs font-medium text-[#C2410C] hover:text-[#9A3412] disabled:opacity-50"
            >
              Tout sélectionner
            </button>
          </div>
          <ul className="divide-y divide-[#EEF0F3]">
            {suiteAlgos.map((algo) => {
              const checked = config.algoIds.includes(algo.id);
              const overLimit = Boolean(algo.safeMaxSize && config.size > algo.safeMaxSize);
              return (
                <li key={algo.id}>
                  <label className="flex items-start gap-4 px-6 py-3.5 hover:bg-[#F6F7F8]/70 transition-colors cursor-pointer">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={progress.active}
                      onChange={() => toggleAlgo(algo.id)}
                      className="mt-1 w-4 h-4 accent-[#C2410C] rounded"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold text-[#121519]">{algo.name}</span>
                        <span className="text-xs font-mono text-[#525B66] tabular-nums">
                          {algo.timeComplexity} · espace {algo.spaceComplexity}
                        </span>
                      </div>
                      <p className="text-xs text-[#525B66] mt-1 leading-relaxed">
                        {algo.description}
                      </p>
                      {overLimit && (
                        <p className="mt-1 inline-flex items-center gap-1 text-xs text-[#B45309]">
                          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                          Sera ignoré pour N={config.size.toLocaleString('fr-FR')} (plafond{' '}
                          {algo.safeMaxSize?.toLocaleString('fr-FR')}).
                        </p>
                      )}
                    </div>
                  </label>
                </li>
              );
            })}
          </ul>
        </div>
      </div>

      {/* Live Progress Bar */}
      {progress.active && (
        <div className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-[#121519]">
              {progress.phase === 'warmup' ? 'Chauffe' : 'Mesure'} : {progress.currentAlgoName} (
              {progress.currentIter}/{progress.totalIters})
            </span>
            <span className="font-mono text-xs text-[#525B66] tabular-nums">{progressPct}%</span>
          </div>
          <div className="w-full h-2 bg-[#EEF0F3] rounded-full overflow-hidden">
            <div
              className="h-full bg-[#C2410C] transition-[width] duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}

      {/* Results Visual + Table */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EEF0F3] flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#121519]">
              Résultats — {activeSession.name}
            </h2>
            <p className="text-xs text-[#525B66] mt-0.5">
              <span>{activeSession.displayDate}</span>
              <span aria-hidden="true" className="mx-2 text-[#B8C0CC]">·</span>
              <span>
                {activeSession.origin === 'baseline' ? 'Référence CLI initiale' : 'Mesure en direct'}
              </span>
              <span aria-hidden="true" className="mx-2 text-[#B8C0CC]">·</span>
              <span>
                {activeSession.config.warmupIters} warmup / {activeSession.config.measureIters}{' '}
                itérations
              </span>
            </p>
          </div>
        </div>

        {/* Horizontal SVG-like clean bar chart */}
        {sortedResults.length > 0 && (
          <div className="px-6 py-6 border-b border-[#EEF0F3] space-y-3.5">
            {sortedResults.map((res, idx) => {
              const pct = Math.max(2, (res.medianMs / maxMedian) * 100);
              const ratio = fastest > 0 ? res.medianMs / fastest : 1;
              return (
                <div key={res.algoId} className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2 sm:gap-4">
                  <div className="sm:col-span-3 flex items-center justify-between sm:justify-start gap-2 min-w-0">
                    <span className="text-sm font-medium text-[#121519] truncate">
                      {res.algoName}
                    </span>
                  </div>
                  <div className="sm:col-span-7 flex items-center gap-3">
                    <div className="flex-1 h-5 bg-[#F6F7F8] rounded overflow-hidden">
                      <div
                        className="h-full rounded transition-transform duration-200 origin-left"
                        style={{
                          width: `${pct}%`,
                          backgroundColor: idx === 0 ? '#C2410C' : idx === 1 ? '#334155' : '#64748B',
                        }}
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2 flex sm:justify-end items-baseline gap-2 font-mono text-xs tabular-nums">
                    <span className="font-semibold text-[#121519]">{formatMs(res.medianMs)}</span>
                    <span className="text-[#747E8A]">{ratio.toFixed(2)}×</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Dense data table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFE3E8] bg-[#F6F7F8]/60 text-xs font-medium text-[#525B66]">
                <th className="py-3 px-6">Algorithme</th>
                <th className="py-3 px-4 text-right">Médiane</th>
                <th className="py-3 px-4 text-right">Moyenne</th>
                <th className="py-3 px-4 text-right">p95</th>
                <th className="py-3 px-4 text-right">Écart-type</th>
                <th className="py-3 px-4 text-right">CV %</th>
                <th className="py-3 px-4 text-right">Débit</th>
                <th className="py-3 px-4 text-right">Mém. aux.</th>
                <th className="py-3 px-6 text-right">Contrôle</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F3] text-sm">
              {activeSession.results.map((r) => {
                if (r.skippedReason) {
                  return (
                    <tr key={r.algoId} className="text-[#747E8A]">
                      <td className="py-3 px-6 font-medium">{r.algoName}</td>
                      <td colSpan={8} className="py-3 px-4 text-xs">
                        Ignoré — {r.skippedReason}
                      </td>
                    </tr>
                  );
                }
                const stable = r.cvPercent < 8;
                return (
                  <tr key={r.algoId} className="hover:bg-[#F6F7F8]/70 transition-colors">
                    <td className="py-3 px-6">
                      <span className="font-medium text-[#121519]">{r.algoName}</span>
                      <span className="block text-xs font-mono text-[#747E8A]">
                        {r.timeComplexity} · {r.spaceComplexity}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#121519]">
                      {formatMs(r.medianMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                      {formatMs(r.meanMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                      {formatMs(r.p95Ms)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                      {formatMs(r.stdDevMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      <span className={stable ? 'text-[#15803D]' : 'text-[#B45309]'}>
                        {r.cvPercent.toFixed(1)} %
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                      {Math.round(r.opsPerSec).toLocaleString('fr-FR')} op/s
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                      {formatBytes(r.memory.auxiliaryBytes)}
                    </td>
                    <td className="py-3 px-6 text-right font-mono text-xs tabular-nums text-[#747E8A]">
                      <span className="inline-flex items-center gap-1 justify-end">
                        <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                        {r.checksum.toString(16).slice(-6)}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
