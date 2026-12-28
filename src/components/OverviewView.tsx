import { useState } from 'react';
import { ArrowRight, BarChart3, Cpu, FileText, Terminal } from 'lucide-react';
import { PROJECT_IMAGES, ProjectImageAsset } from '../data/assets';
import { PROJECT_DATE_LABEL } from '../engine/algorithms';
import { formatBytes, formatMs } from '../engine/reports';
import { BenchmarkSession, NavSection } from '../types/bench';

interface OverviewViewProps {
  activeSession: BenchmarkSession;
  sessionsCount: number;
  onNavigate: (section: NavSection) => void;
  onQuickRun: () => void;
}

function ImageFrame({
  asset,
  className = '',
}: {
  asset: ProjectImageAsset;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  if (failed) {
    return (
      <div
        className={`flex flex-col items-center justify-center bg-[#EEF0F3] text-[#525B66] p-6 text-center ${className}`}
      >
        <Cpu className="w-7 h-7 mb-2 opacity-60" strokeWidth={1.5} />
        <p className="text-sm font-medium text-[#121519]">{asset.title}</p>
        <p className="text-xs mt-1 max-w-xs">{asset.caption}</p>
      </div>
    );
  }

  return (
    <img
      src={asset.src}
      alt={asset.alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className={`w-full h-full object-cover ${className}`}
    />
  );
}

export function OverviewView({
  activeSession,
  sessionsCount,
  onNavigate,
  onQuickRun,
}: OverviewViewProps) {
  const valid = activeSession.results.filter((r) => !r.skippedReason);
  const fastest = valid.length
    ? valid.reduce((a, b) => (a.medianMs < b.medianMs ? a : b))
    : null;
  const slowest = valid.length
    ? valid.reduce((a, b) => (a.medianMs > b.medianMs ? a : b))
    : null;
  const lowestAux = valid.length
    ? valid.reduce((a, b) => (a.memory.auxiliaryBytes < b.memory.auxiliaryBytes ? a : b))
    : null;
  const spreadRatio =
    fastest && slowest && fastest.medianMs > 0
      ? slowest.medianMs / fastest.medianMs
      : 1;

  const gallery = [PROJECT_IMAGES.cpu, PROJECT_IMAGES.memory, PROJECT_IMAGES.cli];

  return (
    <div className="space-y-10">
      {/* 2-column balanced Hero Split */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-between bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-8">
          <div className="space-y-5">
            <p className="text-xs font-medium text-[#525B66] tracking-wide">
              <span>{PROJECT_DATE_LABEL}</span>
              <span aria-hidden="true" className="mx-2 text-[#B8C0CC]">·</span>
              <span>Banc web et CLI</span>
            </p>
            <h1 className="font-display text-[clamp(2rem,3.4vw,3rem)] font-bold leading-[1.08] tracking-tight text-[#121519] text-balance">
              Mesurez vos algorithmes avec méthode et rigueur
            </h1>
            <p className="text-[15px] leading-relaxed text-[#525B66] max-w-[54ch]">
              RustSpeed chronomètre l’exécution réelle, isole les allocations mémoire auxiliaires,
              calcule la dispersion statistique (médiane, p95, écart-type) et génère des rapports
              exploitables depuis le navigateur ou la ligne de commande.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-8">
            <button
              onClick={onQuickRun}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#C2410C] hover:bg-[#9A3412] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <span>Lancer un benchmark</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={() => onNavigate('cli')}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#121519] bg-[#F6F7F8] hover:bg-[#EEF0F3] border border-[#DFE3E8] rounded-lg transition-colors whitespace-nowrap shrink-0"
            >
              <Terminal className="w-4 h-4" />
              <span>Ouvrir la CLI</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-6 overflow-hidden rounded-xl border border-[#DFE3E8] bg-[#EEF0F3] min-h-[280px]">
          <ImageFrame asset={PROJECT_IMAGES.hero} />
        </div>
      </section>

      {/* Full-width 4-column metric strip derived from active session */}
      <section
        aria-label="Synthèse de la session active"
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl divide-y sm:divide-y-0 sm:divide-x divide-[#DFE3E8]"
      >
        <div className="p-5">
          <p className="text-xs text-[#525B66]">Plus rapide ({activeSession.config.suite})</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#121519] tabular-nums">
            {fastest ? formatMs(fastest.medianMs) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#525B66] truncate">{fastest?.algoName ?? 'Aucune mesure'}</p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#525B66]">Écart min / max observé</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#121519] tabular-nums">
            {spreadRatio.toFixed(2)}×
          </p>
          <p className="mt-1 text-xs text-[#525B66] truncate">
            {slowest ? `vs ${slowest.algoName}` : '—'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#525B66]">Empreinte auxiliaire min.</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#121519] tabular-nums">
            {lowestAux ? formatBytes(lowestAux.memory.auxiliaryBytes) : '—'}
          </p>
          <p className="mt-1 text-xs text-[#525B66] truncate">
            {lowestAux ? `${lowestAux.algoName} (${lowestAux.spaceComplexity})` : '—'}
          </p>
        </div>

        <div className="p-5">
          <p className="text-xs text-[#525B66]">Sessions enregistrées</p>
          <p className="mt-2 font-mono text-2xl font-semibold text-[#121519] tabular-nums">
            {sessionsCount}
          </p>
          <p className="mt-1 text-xs text-[#525B66] truncate">
            {activeSession.origin === 'baseline' ? 'Référence initiale' : 'Mesure locale en direct'}
          </p>
        </div>
      </section>

      {/* Core Modules navigation grid */}
      <section className="space-y-4">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#121519]">
              Modules du banc de mesure
            </h2>
            <p className="text-sm text-[#525B66] mt-1">
              Accédez directement aux outils de comparaison, de profilage mémoire et d’export.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              id: 'benchmarks' as NavSection,
              num: '01',
              title: 'Temps d’exécution',
              desc: 'Warmup automatique, lots adaptatifs et calcul médiane, p95, p99 et CV %.',
              icon: Cpu,
            },
            {
              id: 'compare' as NavSection,
              num: '02',
              title: 'Comparaison',
              desc: 'Ratio face à une référence, diagramme en moustaches et confrontation entre sessions.',
              icon: BarChart3,
            },
            {
              id: 'memory' as NavSection,
              num: '03',
              title: 'Analyse mémoire',
              desc: 'Répartition entrée, tampons auxiliaires, pile et delta heap lorsqu’exposé.',
              icon: Cpu,
            },
            {
              id: 'reports' as NavSection,
              num: '04',
              title: 'Rapports & exports',
              desc: 'Historique local persistant, export Markdown, JSON, CSV et version imprimable.',
              icon: FileText,
            },
          ].map((item) => (
            <button
              key={item.id}
              onClick={() => onNavigate(item.id)}
              className="group text-left bg-[#FFFFFF] border border-[#DFE3E8] hover:border-[#C2410C]/60 rounded-xl p-5 transition-colors flex flex-col justify-between gap-4"
            >
              <div>
                <p className="font-mono text-xs text-[#747E8A] tabular-nums">{item.num}.</p>
                <h3 className="mt-2 font-display text-base font-semibold text-[#121519] group-hover:text-[#C2410C] transition-colors">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-[#525B66]">{item.desc}</p>
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#121519] group-hover:text-[#C2410C] transition-colors">
                Ouvrir <ArrowRight className="w-3.5 h-3.5" />
              </span>
            </button>
          ))}
        </div>
      </section>

      {/* Project Visual Documentation Gallery */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#121519]">
              Visuels et architecture documentée
            </h2>
            <p className="text-sm text-[#525B66] mt-1">
              Illustrations incluses dans <span className="font-mono text-xs">src/assets/images/</span> et référencées par le README du dépôt.
            </p>
          </div>
          <button
            onClick={() => onNavigate('recommendations')}
            className="text-sm font-medium text-[#C2410C] hover:text-[#9A3412] underline underline-offset-4 whitespace-nowrap shrink-0"
          >
            Lire le guide de recommandations
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {gallery.map((asset) => (
            <figure
              key={asset.id}
              className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl overflow-hidden flex flex-col"
            >
              <div className="aspect-[4/3] bg-[#EEF0F3] overflow-hidden">
                <ImageFrame asset={asset} />
              </div>
              <figcaption className="p-4 flex-1 flex flex-col gap-1">
                <p className="font-display text-sm font-semibold text-[#121519]">{asset.title}</p>
                <p className="text-xs leading-relaxed text-[#525B66]">{asset.caption}</p>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
