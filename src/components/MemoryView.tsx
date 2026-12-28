import { useState } from 'react';
import { Layers } from 'lucide-react';
import { PROJECT_IMAGES } from '../data/assets';
import { formatBytes } from '../engine/reports';
import { BenchmarkSession } from '../types/bench';

interface MemoryViewProps {
  activeSession: BenchmarkSession;
}

export function MemoryView({ activeSession }: MemoryViewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const valid = activeSession.results.filter((r) => !r.skippedReason);
  const maxTotal = valid.reduce(
    (m, r) => Math.max(m, r.memory.totalEstimatedBytes),
    1024
  );

  const hasBrowserHeap = valid.some((r) => r.memory.source === 'browser_heap');

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#121519]">
          Analyse de la mémoire utilisée
        </h1>
        <p className="text-sm text-[#525B66] mt-1">
          Décomposition des données d’entrée, des buffers auxiliaires alloués et de la pile d’appels pour{' '}
          <span className="font-medium text-[#121519]">{activeSession.name}</span>.
        </p>
      </div>

      {/* Transparent measurement source banner */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <h2 className="font-display text-base font-semibold text-[#121519]">
              Méthode de profilage active
            </h2>
            <p className="text-sm leading-relaxed text-[#525B66]">
              {hasBrowserHeap
                ? 'Les valeurs ci-dessous croisent les allocations instrumentées (tampons typés Int32Array / Uint8Array créés pendant l’exécution) avec le delta brut de heap JS observé via performance.memory (ou process.memoryUsage() côté CLI).'
                : 'Ce navigateur ne publie pas performance.memory pour des raisons d’isolation. RustSpeed affiche donc les allocations exactes instrumentées (entrée, tampons auxiliaires, pile estimée) sans inventer de chiffre de heap.'}
            </p>
          </div>
          <div className="grid grid-cols-3 gap-4 pt-4 border-t border-[#EEF0F3]">
            <div>
              <p className="text-xs text-[#525B66]">Entrée fixe</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#121519] tabular-nums">
                {valid[0] ? formatBytes(valid[0].memory.inputBytes) : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#525B66]">Max auxiliaire</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#C2410C] tabular-nums">
                {valid.length
                  ? formatBytes(Math.max(...valid.map((r) => r.memory.auxiliaryBytes)))
                  : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#525B66]">Pic allocations</p>
              <p className="mt-1 font-mono text-lg font-semibold text-[#121519] tabular-nums">
                {valid.length
                  ? `${Math.max(...valid.map((r) => r.memory.peakAllocations))} obj.`
                  : '—'}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 bg-[#F6F7F8] border border-[#DFE3E8] rounded-xl overflow-hidden min-h-[220px]">
          {imgFailed ? (
            <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center text-[#525B66]">
              <Layers className="w-6 h-6 mb-2 opacity-60" />
              <p className="text-xs font-medium">{PROJECT_IMAGES.memory.title}</p>
            </div>
          ) : (
            <img
              src={PROJECT_IMAGES.memory.src}
              alt={PROJECT_IMAGES.memory.alt}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          )}
        </div>
      </div>

      {/* Stacked horizontal memory breakdown */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-base font-semibold text-[#121519]">
            Empreinte totale par algorithme
          </h2>
          <div className="flex flex-wrap items-center gap-4 text-xs text-[#525B66]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#334155]" aria-hidden="true" />
              Données d’entrée
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#C2410C]" aria-hidden="true" />
              Buffers auxiliaires
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-[#94A3B8]" aria-hidden="true" />
              Pile d’appels
            </span>
          </div>
        </div>

        <div className="space-y-4">
          {valid.map((r) => {
            const inW = (r.memory.inputBytes / maxTotal) * 100;
            const auxW = (r.memory.auxiliaryBytes / maxTotal) * 100;
            const stW = Math.max(0.5, (r.memory.stackBytes / maxTotal) * 100);
            return (
              <div key={r.algoId} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <span className="font-medium text-[#121519]">
                    {r.algoName}{' '}
                    <span className="text-xs font-mono text-[#747E8A] ml-1">
                      {r.spaceComplexity}
                    </span>
                  </span>
                  <span className="font-mono text-xs text-[#121519] tabular-nums">
                    {formatBytes(r.memory.totalEstimatedBytes)}
                  </span>
                </div>
                <div className="w-full h-5 bg-[#F6F7F8] rounded overflow-hidden flex">
                  <div
                    className="h-full bg-[#334155]"
                    style={{ width: `${inW}%` }}
                    title={`Entrée : ${formatBytes(r.memory.inputBytes)}`}
                  />
                  {r.memory.auxiliaryBytes > 0 && (
                    <div
                      className="h-full bg-[#C2410C]"
                      style={{ width: `${auxW}%` }}
                      title={`Auxiliaire : ${formatBytes(r.memory.auxiliaryBytes)}`}
                    />
                  )}
                  <div
                    className="h-full bg-[#94A3B8]"
                    style={{ width: `${stW}%` }}
                    title={`Pile : ${formatBytes(r.memory.stackBytes)}`}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Detailed memory table */}
      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-[#DFE3E8] bg-[#F6F7F8]/60 text-xs font-medium text-[#525B66]">
                <th className="py-3 px-6">Algorithme</th>
                <th className="py-3 px-4">Complexité</th>
                <th className="py-3 px-4 text-right">Entrée</th>
                <th className="py-3 px-4 text-right">Auxiliaire</th>
                <th className="py-3 px-4 text-right">Pile</th>
                <th className="py-3 px-4 text-right">Delta heap</th>
                <th className="py-3 px-6">Observation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EEF0F3]">
              {valid.map((r) => (
                <tr key={r.algoId} className="hover:bg-[#F6F7F8]/70">
                  <td className="py-3 px-6 font-medium text-[#121519]">{r.algoName}</td>
                  <td className="py-3 px-4 font-mono text-xs text-[#525B66]">
                    {r.spaceComplexity}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                    {formatBytes(r.memory.inputBytes)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-[#121519]">
                    {formatBytes(r.memory.auxiliaryBytes)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                    {formatBytes(r.memory.stackBytes)}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#525B66]">
                    {r.memory.heapDeltaBytes !== null
                      ? formatBytes(r.memory.heapDeltaBytes)
                      : 'N/A'}
                  </td>
                  <td className="py-3 px-6 text-xs text-[#525B66]">{r.memory.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
