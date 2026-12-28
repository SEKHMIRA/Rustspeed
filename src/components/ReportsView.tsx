import { useMemo, useState } from 'react';
import { Download, Printer, Trash2, Copy, Check } from 'lucide-react';
import {
  exportSessionCsv,
  exportSessionMarkdown,
  formatBytes,
  formatMs,
  triggerFileDownload,
} from '../engine/reports';
import { BenchmarkSession } from '../types/bench';

interface ReportsViewProps {
  sessions: BenchmarkSession[];
  activeSession: BenchmarkSession;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  onUpdateNotes: (id: string, notes: string) => void;
}

export function ReportsView({
  sessions,
  activeSession,
  onSelectSession,
  onDeleteSession,
  onUpdateNotes,
}: ReportsViewProps) {
  const [copied, setCopied] = useState(false);
  const [formatPreview, setFormatPreview] = useState<'formatted' | 'markdown' | 'json'>(
    'formatted'
  );

  const mdContent = useMemo(() => exportSessionMarkdown(activeSession), [activeSession]);
  const jsonContent = useMemo(() => JSON.stringify(activeSession, null, 2), [activeSession]);

  const handleCopy = async () => {
    const text = formatPreview === 'json' ? jsonContent : mdContent;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 no-print">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#121519]">
            Rapports de performances
          </h1>
          <p className="text-sm text-[#525B66] mt-1">
            Historique conservé localement dans ce navigateur. Exportez chaque campagne en Markdown, CSV ou JSON.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() =>
              triggerFileDownload(mdContent, `${activeSession.id}.md`, 'text/markdown;charset=utf-8')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#121519] bg-[#FFFFFF] hover:bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            Markdown
          </button>
          <button
            onClick={() =>
              triggerFileDownload(
                exportSessionCsv(activeSession),
                `${activeSession.id}.csv`,
                'text/csv;charset=utf-8'
              )
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#121519] bg-[#FFFFFF] hover:bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            CSV
          </button>
          <button
            onClick={() =>
              triggerFileDownload(jsonContent, `${activeSession.id}.json`, 'application/json')
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#121519] bg-[#FFFFFF] hover:bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            JSON
          </button>
          <button
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg whitespace-nowrap shrink-0"
          >
            <Printer className="w-3.5 h-3.5" />
            Imprimer
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Session History List */}
        <aside className="lg:col-span-4 bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden no-print">
          <div className="px-5 py-3.5 border-b border-[#EEF0F3]">
            <h2 className="font-display text-sm font-semibold text-[#121519]">
              Campagnes enregistrées ({sessions.length})
            </h2>
          </div>
          <ul className="divide-y divide-[#EEF0F3] max-h-[540px] overflow-y-auto">
            {sessions.map((s) => {
              const selected = s.id === activeSession.id;
              return (
                <li key={s.id} className={selected ? 'bg-[#FFF7ED]' : 'hover:bg-[#F6F7F8]/70'}>
                  <div className="flex items-start justify-between gap-2 p-4">
                    <button
                      onClick={() => onSelectSession(s.id)}
                      className="text-left flex-1 min-w-0"
                    >
                      <p
                        className={`text-sm font-medium truncate ${
                          selected ? 'text-[#9A3412]' : 'text-[#121519]'
                        }`}
                      >
                        {s.name}
                      </p>
                      <p className="text-xs text-[#525B66] mt-0.5 truncate">{s.displayDate}</p>
                      <p className="text-xs font-mono text-[#747E8A] mt-1 tabular-nums">
                        {s.config.suite} · N={s.config.size.toLocaleString('fr-FR')} ·{' '}
                        {s.origin === 'baseline' ? 'référence' : 'direct'}
                      </p>
                    </button>
                    {s.origin !== 'baseline' && (
                      <button
                        onClick={() => onDeleteSession(s.id)}
                        title="Supprimer cette session"
                        aria-label={`Supprimer ${s.name}`}
                        className="p-1.5 text-[#747E8A] hover:text-[#B91C1C] rounded transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Active Report Preview */}
        <article className="lg:col-span-8 bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-[#EEF0F3] flex flex-wrap items-center justify-between gap-3 no-print">
            <div className="flex items-center gap-1 p-1 bg-[#EEF0F3] rounded-lg">
              {(['formatted', 'markdown', 'json'] as const).map((tab) => (
                <button
                  key={tab}
                  onClick={() => setFormatPreview(tab)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                    formatPreview === tab
                      ? 'bg-[#FFFFFF] text-[#121519] shadow-xs'
                      : 'text-[#525B66] hover:text-[#121519]'
                  }`}
                >
                  {tab === 'formatted' ? 'Aperçu' : tab === 'markdown' ? 'Markdown' : 'JSON'}
                </button>
              ))}
            </div>

            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#525B66] hover:text-[#121519]"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-[#15803D]" /> Copié
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" /> Copier
                </>
              )}
            </button>
          </div>

          {formatPreview === 'formatted' ? (
            <div className="p-6 space-y-6">
              <div className="border-b border-[#EEF0F3] pb-5">
                <p className="text-xs font-mono text-[#747E8A]">
                  Rapport RustSpeed · {activeSession.id}
                </p>
                <h2 className="mt-1 font-display text-2xl font-bold text-[#121519]">
                  {activeSession.name}
                </h2>
                <p className="mt-2 text-xs text-[#525B66]">
                  <span>{activeSession.displayDate}</span>
                  <span aria-hidden="true" className="mx-2 text-[#B8C0CC]">·</span>
                  <span>
                    {activeSession.environment.platform} ({activeSession.environment.cores} cœurs)
                  </span>
                  <span aria-hidden="true" className="mx-2 text-[#B8C0CC]">·</span>
                  <span>
                    {activeSession.config.warmupIters} warmup / {activeSession.config.measureIters}{' '}
                    itérations
                  </span>
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#DFE3E8] text-xs font-medium text-[#525B66]">
                      <th className="py-2 pr-4">Algorithme</th>
                      <th className="py-2 px-3 text-right">Médiane</th>
                      <th className="py-2 px-3 text-right">p95</th>
                      <th className="py-2 px-3 text-right">CV %</th>
                      <th className="py-2 pl-3 text-right">Mém. aux.</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#EEF0F3]">
                    {activeSession.results.map((r) => (
                      <tr key={r.algoId}>
                        <td className="py-2.5 pr-4 font-medium text-[#121519]">{r.algoName}</td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                          {r.skippedReason ? 'ignoré' : formatMs(r.medianMs)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#525B66]">
                          {r.skippedReason ? '—' : formatMs(r.p95Ms)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#525B66]">
                          {r.skippedReason ? '—' : `${r.cvPercent.toFixed(1)} %`}
                        </td>
                        <td className="py-2.5 pl-3 text-right font-mono tabular-nums text-[#525B66]">
                          {r.skippedReason ? '—' : formatBytes(r.memory.auxiliaryBytes)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="space-y-2">
                <p className="text-xs font-medium text-[#525B66]">Commande de reproduction</p>
                <code className="block font-mono text-xs bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg p-3 text-[#121519] break-all">
                  {activeSession.cliCommand}
                </code>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-medium text-[#525B66]">
                  Observations et conclusion d’ingénierie
                </label>
                <textarea
                  rows={3}
                  value={activeSession.notes ?? ''}
                  onChange={(e) => onUpdateNotes(activeSession.id, e.target.value)}
                  placeholder="Consignez le contexte matériel, les hypothèses ou les suites à donner…"
                  className="w-full px-3 py-2 text-sm bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg text-[#121519] focus:bg-[#FFFFFF] focus:border-[#C2410C] outline-none"
                />
              </div>
            </div>
          ) : (
            <pre className="p-6 text-xs font-mono leading-relaxed text-[#121519] bg-[#F6F7F8] overflow-x-auto max-h-[540px]">
              {formatPreview === 'markdown' ? mdContent : jsonContent}
            </pre>
          )}
        </article>
      </div>
    </div>
  );
}
