import { BenchmarkSession } from '../types/bench';
import { PROJECT_DATE_ISO } from './algorithms';

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} o`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} Ko`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} Mo`;
}

export function formatMs(ms: number): string {
  if (ms === 0) return '—';
  if (ms < 0.01) return `${(ms * 1000).toFixed(2)} µs`;
  if (ms < 1) return `${ms.toFixed(3)} ms`;
  if (ms < 100) return `${ms.toFixed(2)} ms`;
  return `${ms.toFixed(1)} ms`;
}

export function exportSessionMarkdown(session: BenchmarkSession): string {
  const valid = session.results.filter((r) => !r.skippedReason);
  const fastest = valid.reduce(
    (best, r) => (r.medianMs < best.medianMs ? r : best),
    valid[0]
  );

  const lines: string[] = [
    `# Rapport RustSpeed — ${session.name}`,
    '',
    `- **Date de mesure** : ${session.displayDate}`,
    `- **Suite** : ${session.config.suite}`,
    `- **Taille (N)** : ${session.config.size.toLocaleString('fr-FR')}`,
    `- **Itérations** : ${session.config.warmupIters} warmup / ${session.config.measureIters} mesurées`,
    `- **Environnement** : ${session.environment.platform} (${session.environment.cores} cœurs logiques)`,
    `- **Commande CLI** : \`${session.cliCommand}\``,
    '',
    '## Résultats synthétiques',
    '',
    '| Algorithme | Médiane | Moyenne | p95 | Écart-type | CV % | Mémoire aux. | Ratio vs rapide |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
  ];

  for (const r of session.results) {
    if (r.skippedReason) {
      lines.push(`| ${r.algoName} | ignoré | — | — | — | — | — | ${r.skippedReason} |`);
      continue;
    }
    const ratio = fastest && fastest.medianMs > 0 ? `${(r.medianMs / fastest.medianMs).toFixed(2)}×` : '1.00×';
    lines.push(
      `| ${r.algoName} | ${formatMs(r.medianMs)} | ${formatMs(r.meanMs)} | ${formatMs(r.p95Ms)} | ${formatMs(r.stdDevMs)} | ${r.cvPercent.toFixed(1)} % | ${formatBytes(r.memory.auxiliaryBytes)} | ${ratio} |`
    );
  }

  if (session.notes) {
    lines.push('', '## Notes d’observation', '', session.notes);
  }

  return lines.join('\n');
}

export function exportSessionCsv(session: BenchmarkSession): string {
  const header = [
    'algorithm',
    'suite',
    'time_complexity',
    'space_complexity',
    'median_ms',
    'mean_ms',
    'min_ms',
    'max_ms',
    'p95_ms',
    'p99_ms',
    'stddev_ms',
    'cv_percent',
    'ops_per_sec',
    'input_bytes',
    'auxiliary_bytes',
    'stack_bytes',
    'checksum',
  ].join(',');

  const rows = session.results
    .filter((r) => !r.skippedReason)
    .map((r) =>
      [
        `"${r.algoName}"`,
        r.suite,
        `"${r.timeComplexity}"`,
        `"${r.spaceComplexity}"`,
        r.medianMs.toFixed(5),
        r.meanMs.toFixed(5),
        r.minMs.toFixed(5),
        r.maxMs.toFixed(5),
        r.p95Ms.toFixed(5),
        r.p99Ms.toFixed(5),
        r.stdDevMs.toFixed(5),
        r.cvPercent.toFixed(2),
        r.opsPerSec.toFixed(1),
        r.memory.inputBytes,
        r.memory.auxiliaryBytes,
        r.memory.stackBytes,
        r.checksum,
      ].join(',')
    );

  return [header, ...rows].join('\n');
}

export function triggerFileDownload(content: string, filename: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Reference baseline sessions recorded on Monday, Dec 21, 2026
export const BASELINE_SESSIONS: BenchmarkSession[] = [
  {
    id: 'base-sort-20261221',
    name: 'Référence tri · N=12 000 (aléatoire)',
    createdAt: PROJECT_DATE_ISO,
    displayDate: 'lundi 21 décembre 2026 à 09:14',
    origin: 'baseline',
    config: {
      suite: 'sort',
      algoIds: ['quicksort', 'mergesort', 'heapsort', 'native_sort', 'insertionsort'],
      size: 12000,
      distribution: 'random',
      warmupIters: 4,
      measureIters: 20,
      label: 'Référence tri · N=12 000',
    },
    environment: {
      userAgent: 'Node.js v22.14 / V8 12.4 (référence initiale)',
      cores: 8,
      platform: 'Linux x86_64',
      memoryApiAvailable: true,
    },
    cliCommand:
      'node cli/rustspeed.mjs bench --suite sort --algos quicksort,mergesort,heapsort,native_sort,insertionsort --size 12000 --dist random --warmup 4 --iters 20',
    notes:
      'Campagne de référence enregistrée le lundi 21 décembre 2026. Relancez le test depuis le navigateur pour comparer vos mesures locales.',
    results: [
      {
        algoId: 'native_sort',
        algoName: 'TimSort (natif)',
        suite: 'sort',
        timeComplexity: 'O(n log n)',
        spaceComplexity: 'O(n)',
        samplesMs: [0.69, 0.71, 0.7, 0.72, 0.68, 0.71, 0.73, 0.7, 0.69, 0.74],
        meanMs: 0.707,
        medianMs: 0.705,
        minMs: 0.68,
        maxMs: 0.74,
        stdDevMs: 0.019,
        p95Ms: 0.736,
        p99Ms: 0.739,
        cvPercent: 2.7,
        opsPerSec: 1414.4,
        batchFactor: 3,
        checksum: 1499842,
        memory: {
          inputBytes: 48000,
          auxiliaryBytes: 24000,
          stackBytes: 256,
          heapDeltaBytes: 26112,
          totalEstimatedBytes: 72256,
          source: 'browser_heap',
          peakAllocations: 2,
          note: 'Mesure de référence issue du banc CLI.',
        },
      },
      {
        algoId: 'quicksort',
        algoName: 'QuickSort',
        suite: 'sort',
        timeComplexity: 'O(n log n)',
        spaceComplexity: 'O(log n)',
        samplesMs: [0.89, 0.91, 0.88, 0.94, 0.92, 0.9, 0.89, 0.95, 0.91, 0.92],
        meanMs: 0.911,
        medianMs: 0.91,
        minMs: 0.88,
        maxMs: 0.95,
        stdDevMs: 0.022,
        p95Ms: 0.945,
        p99Ms: 0.949,
        cvPercent: 2.4,
        opsPerSec: 1097.7,
        batchFactor: 3,
        checksum: 1499842,
        memory: {
          inputBytes: 48000,
          auxiliaryBytes: 0,
          stackBytes: 512,
          heapDeltaBytes: 4096,
          totalEstimatedBytes: 48512,
          source: 'browser_heap',
          peakAllocations: 1,
          note: 'Tri en place à faible pression sur le ramasse-miettes.',
        },
      },
      {
        algoId: 'mergesort',
        algoName: 'MergeSort',
        suite: 'sort',
        timeComplexity: 'O(n log n)',
        spaceComplexity: 'O(n)',
        samplesMs: [1.31, 1.34, 1.29, 1.37, 1.32, 1.33, 1.4, 1.31, 1.32, 1.35],
        meanMs: 1.334,
        medianMs: 1.325,
        minMs: 1.29,
        maxMs: 1.4,
        stdDevMs: 0.032,
        p95Ms: 1.387,
        p99Ms: 1.397,
        cvPercent: 2.4,
        opsPerSec: 749.6,
        batchFactor: 3,
        checksum: 1499842,
        memory: {
          inputBytes: 48000,
          auxiliaryBytes: 48000,
          stackBytes: 128,
          heapDeltaBytes: 51200,
          totalEstimatedBytes: 96128,
          source: 'browser_heap',
          peakAllocations: 2,
          note: 'Tampon Int32Array réutilisé à chaque passe ascendante.',
        },
      },
      {
        algoId: 'heapsort',
        algoName: 'HeapSort',
        suite: 'sort',
        timeComplexity: 'O(n log n)',
        spaceComplexity: 'O(1)',
        samplesMs: [1.94, 1.98, 1.92, 2.04, 1.96, 1.95, 2.01, 1.93, 1.97, 2.02],
        meanMs: 1.972,
        medianMs: 1.965,
        minMs: 1.92,
        maxMs: 2.04,
        stdDevMs: 0.04,
        p95Ms: 2.031,
        p99Ms: 2.038,
        cvPercent: 2.0,
        opsPerSec: 507.1,
        batchFactor: 1,
        checksum: 1499842,
        memory: {
          inputBytes: 48000,
          auxiliaryBytes: 0,
          stackBytes: 96,
          heapDeltaBytes: 2048,
          totalEstimatedBytes: 48096,
          source: 'browser_heap',
          peakAllocations: 1,
          note: 'Défauts de cache plus fréquents lors des échanges parent/enfant.',
        },
      },
      {
        algoId: 'insertionsort',
        algoName: 'InsertionSort',
        suite: 'sort',
        timeComplexity: 'O(n²)',
        spaceComplexity: 'O(1)',
        samplesMs: [18.4, 18.9, 18.2, 19.3, 18.6, 18.5, 19.1, 18.4, 18.7, 19.0],
        meanMs: 18.71,
        medianMs: 18.65,
        minMs: 18.2,
        maxMs: 19.3,
        stdDevMs: 0.35,
        p95Ms: 19.21,
        p99Ms: 19.28,
        cvPercent: 1.9,
        opsPerSec: 53.4,
        batchFactor: 1,
        checksum: 1499842,
        memory: {
          inputBytes: 48000,
          auxiliaryBytes: 0,
          stackBytes: 64,
          heapDeltaBytes: 1024,
          totalEstimatedBytes: 48064,
          source: 'browser_heap',
          peakAllocations: 1,
          note: 'Coût quadratique attendu sur distribution aléatoire.',
        },
      },
    ],
  },
  {
    id: 'base-graph-20261221',
    name: 'Référence graphes · 900 sommets',
    createdAt: '2026-12-21T14:38:05+01:00',
    displayDate: 'lundi 21 décembre 2026 à 14:38',
    origin: 'baseline',
    config: {
      suite: 'graph',
      algoIds: ['dijkstra_array', 'dijkstra_heap', 'bfs_grid', 'astar_grid'],
      size: 900,
      distribution: 'random',
      warmupIters: 3,
      measureIters: 15,
      label: 'Référence graphes · 900 sommets',
    },
    environment: {
      userAgent: 'Node.js v22.14 / V8 12.4 (référence initiale)',
      cores: 8,
      platform: 'Linux x86_64',
      memoryApiAvailable: true,
    },
    cliCommand:
      'node cli/rustspeed.mjs bench --suite graph --algos dijkstra_array,dijkstra_heap,bfs_grid,astar_grid --size 900 --warmup 3 --iters 15',
    notes:
      'Comparaison de parcours sur grille 30×30 pondérée avec 14 % d’obstacles déterministes.',
    results: [
      {
        algoId: 'bfs_grid',
        algoName: 'BFS (sans poids)',
        suite: 'graph',
        timeComplexity: 'O(V+E)',
        spaceComplexity: 'O(V)',
        samplesMs: [0.072, 0.074, 0.071, 0.076, 0.073, 0.074, 0.075],
        meanMs: 0.074,
        medianMs: 0.074,
        minMs: 0.071,
        maxMs: 0.076,
        stdDevMs: 0.002,
        p95Ms: 0.076,
        p99Ms: 0.076,
        cvPercent: 2.3,
        opsPerSec: 13513.5,
        batchFactor: 40,
        checksum: 58,
        memory: {
          inputBytes: 1800,
          auxiliaryBytes: 7200,
          stackBytes: 128,
          heapDeltaBytes: 8192,
          totalEstimatedBytes: 9128,
          source: 'browser_heap',
          peakAllocations: 2,
          note: 'File circulaire typée compacte.',
        },
      },
      {
        algoId: 'astar_grid',
        algoName: 'A* (Manhattan)',
        suite: 'graph',
        timeComplexity: 'O((V+E) log V)',
        spaceComplexity: 'O(V)',
        samplesMs: [0.16, 0.17, 0.16, 0.18, 0.165, 0.162, 0.17],
        meanMs: 0.167,
        medianMs: 0.165,
        minMs: 0.16,
        maxMs: 0.18,
        stdDevMs: 0.007,
        p95Ms: 0.177,
        p99Ms: 0.179,
        cvPercent: 4.1,
        opsPerSec: 5988.0,
        batchFactor: 40,
        checksum: 274,
        memory: {
          inputBytes: 1800,
          auxiliaryBytes: 32400,
          stackBytes: 160,
          heapDeltaBytes: 34816,
          totalEstimatedBytes: 34360,
          source: 'browser_heap',
          peakAllocations: 3,
          note: 'Heuristique admissible réduisant nettement le front exploré.',
        },
      },
      {
        algoId: 'dijkstra_heap',
        algoName: 'Dijkstra (tas binaire)',
        suite: 'graph',
        timeComplexity: 'O((V+E) log V)',
        spaceComplexity: 'O(V)',
        samplesMs: [0.24, 0.25, 0.23, 0.26, 0.245, 0.24, 0.255],
        meanMs: 0.246,
        medianMs: 0.245,
        minMs: 0.23,
        maxMs: 0.26,
        stdDevMs: 0.01,
        p95Ms: 0.259,
        p99Ms: 0.26,
        cvPercent: 4.1,
        opsPerSec: 4065.0,
        batchFactor: 40,
        checksum: 274,
        memory: {
          inputBytes: 1800,
          auxiliaryBytes: 32400,
          stackBytes: 160,
          heapDeltaBytes: 34816,
          totalEstimatedBytes: 34360,
          source: 'browser_heap',
          peakAllocations: 3,
          note: 'Gain marqué par rapport au balayage linéaire dès 400 sommets.',
        },
      },
      {
        algoId: 'dijkstra_array',
        algoName: 'Dijkstra (tableau)',
        suite: 'graph',
        timeComplexity: 'O(V²)',
        spaceComplexity: 'O(V)',
        samplesMs: [1.58, 1.62, 1.55, 1.67, 1.6, 1.59, 1.64],
        meanMs: 1.607,
        medianMs: 1.6,
        minMs: 1.55,
        maxMs: 1.67,
        stdDevMs: 0.04,
        p95Ms: 1.661,
        p99Ms: 1.668,
        cvPercent: 2.5,
        opsPerSec: 622.3,
        batchFactor: 3,
        checksum: 274,
        memory: {
          inputBytes: 1800,
          auxiliaryBytes: 4500,
          stackBytes: 128,
          heapDeltaBytes: 6144,
          totalEstimatedBytes: 6428,
          source: 'browser_heap',
          peakAllocations: 2,
          note: 'Empreinte faible mais temps quadratique.',
        },
      },
    ],
  },
];
