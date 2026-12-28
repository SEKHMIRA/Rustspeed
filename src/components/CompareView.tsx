import { useState } from 'react';
import { formatBytes, formatMs } from '../engine/reports';
import { BenchmarkSession } from '../types/bench';

interface CompareViewProps {
  sessions: BenchmarkSession[];
  activeSession: BenchmarkSession;
  onSelectSession: (id: string) => void;
}

export function CompareView({
  sessions,
  activeSession,
  onSelectSession,
}: CompareViewProps) {
  const valid = activeSession.results.filter((r) => !r.skippedReason);
  const [baselineAlgoId, setBaselineAlgoId] = useState<string>(valid[0]?.algoId ?? '');
  const [secondSessionId, setSecondSessionId] = useState<string>(
    sessions.find((s) => s.id !== activeSession.id)?.id ?? ''
  );

  const effectiveBaseline =
    valid.find((r) => r.algoId === baselineAlgoId) ?? valid[0] ?? null;

  const secondSession = sessions.find((s) => s.id === secondSessionId) ?? null;

  const maxObserved = valid.reduce((m, r) => Math.max(m, r.maxMs), 0.001);
  const chartWidth = 680;
  const chartLeft = 170;
  const plotWidth = chartWidth - chartLeft - 36;
  const rowHeight = 46;
  const chartHeight = Math.max(180, valid.length * rowHeight + 48);

  const scaleX = (val: number) => chartLeft + Math.min(1, val / maxObserved) * plotWidth;

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#121519]">
            Comparaison d’algorithmes
          </h1>
          <p className="text-sm text-[#525B66] mt-1">
            Visualisez les plages min / médiane / p95 / max et mesurez les écarts face à une référence.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#525B66]">
            <span>Session :</span>
            <select
              value={activeSession.id}
              onChange={(e) => {
                onSelectSession(e.target.value);
                setBaselineAlgoId('');
              }}
              className="px-3 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>

          {valid.length > 0 && (
            <label className="flex items-center gap-2 text-xs text-[#525B66]">
              <span>Référence :</span>
              <select
                value={effectiveBaseline?.algoId ?? ''}
                onChange={(e) => setBaselineAlgoId(e.target.value)}
                className="px-3 py-2 text-xs font-medium bg-[#FFFFFF] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
              >
                {valid.map((r) => (
                  <option key={r.algoId} value={r.algoId}>
                    {r.algoName}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
      </div>

      {/* Distribution Whisker Chart (SVG) */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="font-display text-base font-semibold text-[#121519]">
              Dispersion des latences (min – médiane – p95 – max)
            </h2>
            <p className="text-xs text-[#525B66] mt-0.5">
              Un trait fin long signale une variabilité élevée (GC, charge CPU ou prédiction de branche).
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-[#525B66]">
            <span>Trait fin : min–max</span>
            <span>Barre : médiane–p95</span>
            <span className="text-[#C2410C] font-medium">Repère : médiane</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox={`0 0 ${chartWidth} ${chartHeight}`}
            className="w-full min-w-[540px] h-auto"
            role="img"
            aria-label="Diagramme de dispersion min, médiane, p95 et max des algorithmes"
          >
            {/* Axis ticks */}
            {[0, 0.25, 0.5, 0.75, 1].map((t) => {
              const x = chartLeft + t * plotWidth;
              return (
                <g key={t}>
                  <line
                    x1={x}
                    y1={16}
                    x2={x}
                    y2={chartHeight - 28}
                    stroke="#EEF0F3"
                    strokeWidth={1}
                  />
                  <text
                    x={x}
                    y={chartHeight - 10}
                    textAnchor="middle"
                    fill="#747E8A"
                    fontSize={10}
                    fontFamily="JetBrains Mono, monospace"
                  >
                    {formatMs(maxObserved * t)}
                  </text>
                </g>
              );
            })}

            {valid.map((r, i) => {
              const y = 34 + i * rowHeight;
              const xMin = scaleX(r.minMs);
              const xMed = scaleX(r.medianMs);
              const xP95 = scaleX(r.p95Ms);
              const xMax = scaleX(r.maxMs);
              const isBase = effectiveBaseline?.algoId === r.algoId;

              return (
                <g key={r.algoId}>
                  <text
                    x={chartLeft - 14}
                    y={y + 4}
                    textAnchor="end"
                    fill={isBase ? '#C2410C' : '#121519'}
                    fontSize={12}
                    fontWeight={isBase ? 600 : 500}
                    fontFamily="DM Sans, sans-serif"
                  >
                    {r.algoName}
                  </text>
                  {/* Min-Max whisker */}
                  <line
                    x1={xMin}
                    y1={y}
                    x2={xMax}
                    y2={y}
                    stroke="#94A3B8"
                    strokeWidth={1.5}
                  />
                  <line x1={xMin} y1={y - 5} x2={xMin} y2={y + 5} stroke="#64748B" strokeWidth={1.5} />
                  <line x1={xMax} y1={y - 5} x2={xMax} y2={y + 5} stroke="#64748B" strokeWidth={1.5} />
                  {/* Median-P95 box */}
                  <rect
                    x={Math.min(xMed, xP95)}
                    y={y - 8}
                    width={Math.max(3, Math.abs(xP95 - xMed))}
                    height={16}
                    rx={3}
                    fill={isBase ? '#FED7AA' : '#CBD5E1'}
                    stroke={isBase ? '#C2410C' : '#475569'}
                    strokeWidth={1}
                  />
                  {/* Median marker */}
                  <line
                    x1={xMed}
                    y1={y - 10}
                    x2={xMed}
                    y2={y + 10}
                    stroke={isBase ? '#C2410C' : '#121519'}
                    strokeWidth={2.5}
                  />
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Relative Delta Matrix */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EEF0F3]">
          <h2 className="font-display text-base font-semibold text-[#121519]">
            Écarts relatifs face à {effectiveBaseline?.algoName ?? '—'}
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#DFE3E8] bg-[#F6F7F8]/60 text-xs font-medium text-[#525B66]">
                <th className="py-3 px-6">Algorithme</th>
                <th className="py-3 px-4 text-right">Temps médian</th>
                <th className="py-3 px-4 text-right">Facteur vitesse</th>
                <th className="py-3 px-4 text-right">Delta %</th>
                <th className="py-3 px-6 text-right">Delta mémoire aux.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F3] text-sm">
              {valid.map((r) => {
                const baseTime = effectiveBaseline?.medianMs || r.medianMs;
                const factor = baseTime > 0 ? r.medianMs / baseTime : 1;
                const pct = baseTime > 0 ? ((r.medianMs - baseTime) / baseTime) * 100 : 0;
                const memDiff =
                  r.memory.auxiliaryBytes - (effectiveBaseline?.memory.auxiliaryBytes ?? 0);
                const isBase = effectiveBaseline?.algoId === r.algoId;

                return (
                  <tr key={r.algoId} className={isBase ? 'bg-[#FFF7ED]/70' : 'hover:bg-[#F6F7F8]/70'}>
                    <td className="py-3 px-6 font-medium text-[#121519]">
                      {r.algoName}
                      {isBase && (
                        <span className="ml-2 text-xs font-normal text-[#C2410C]">référence</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#121519]">
                      {formatMs(r.medianMs)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-[#121519]">
                      {factor.toFixed(2)}×
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {isBase ? (
                        <span className="text-[#747E8A]">0,0 %</span>
                      ) : pct < 0 ? (
                        <span className="text-[#15803D]">{pct.toFixed(1)} % (plus rapide)</span>
                      ) : (
                        <span className="text-[#B91C1C]">+{pct.toFixed(1)} % (plus lent)</span>
                      )}
                    </td>
                    <td className="py-3 px-6 text-right font-mono tabular-nums text-[#525B66]">
                      {memDiff === 0
                        ? 'identique'
                        : memDiff > 0
                        ? `+${formatBytes(memDiff)}`
                        : `-${formatBytes(Math.abs(memDiff))}`}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Session vs Session Diff */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold text-[#121519]">
              Comparaison inter-sessions
            </h2>
            <p className="text-xs text-[#525B66] mt-0.5">
              Détectez une régression ou une amélioration entre deux campagnes enregistrées.
            </p>
          </div>
          <select
            value={secondSessionId}
            onChange={(e) => setSecondSessionId(e.target.value)}
            className="px-3 py-2 text-xs font-medium bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] outline-none focus:border-[#C2410C]"
          >
            <option value="">Choisir une session à comparer</option>
            {sessions
              .filter((s) => s.id !== activeSession.id)
              .map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.displayDate})
                </option>
              ))}
          </select>
        </div>

        {secondSession ? (
          <div className="overflow-x-auto border border-[#EEF0F3] rounded-lg">
            <table className="w-full text-left border-collapse text-sm">
              <thead>
                <tr className="border-b border-[#DFE3E8] bg-[#F6F7F8]/60 text-xs font-medium text-[#525B66]">
                  <th className="py-2.5 px-4">Algorithme commun</th>
                  <th className="py-2.5 px-4 text-right">{activeSession.name}</th>
                  <th className="py-2.5 px-4 text-right">{secondSession.name}</th>
                  <th className="py-2.5 px-4 text-right">Variation</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EEF0F3]">
                {valid
                  .map((r) => ({
                    a: r,
                    b: secondSession.results.find((x) => x.algoId === r.algoId && !x.skippedReason),
                  }))
                  .filter((pair) => Boolean(pair.b))
                  .map(({ a, b }) => {
                    const delta = ((a.medianMs - b!.medianMs) / b!.medianMs) * 100;
                    return (
                      <tr key={a.algoId}>
                        <td className="py-2.5 px-4 font-medium text-[#121519]">{a.algoName}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          {formatMs(a.medianMs)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#525B66]">
                          {formatMs(b!.medianMs)}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">
                          <span className={delta <= 0 ? 'text-[#15803D]' : 'text-[#B91C1C]'}>
                            {delta > 0 ? `+${delta.toFixed(1)}` : delta.toFixed(1)} %
                          </span>
                        </td>
                      </tr>
                    );
                  })}
              </tbody>
            </table>
            {valid.filter((r) => secondSession.results.some((x) => x.algoId === r.algoId)).length === 0 && (
              <p className="p-4 text-xs text-[#525B66]">
                Aucun algorithme commun entre ces deux suites ({activeSession.config.suite} vs{' '}
                {secondSession.config.suite}). Lancez une deuxième mesure sur la même suite pour comparer l’évolution.
              </p>
            )}
          </div>
        ) : (
          <p className="text-xs text-[#747E8A]">
            Sélectionnez une autre session enregistrée pour afficher la table des écarts.
          </p>
        )}
      </section>
    </div>
  );
}
