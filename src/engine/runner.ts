import {
  BenchmarkConfig,
  BenchmarkResult,
  BenchmarkSession,
  RunProgress,
} from '../types/bench';
import { ALGORITHMS, executeAlgorithm, prepareInput } from './algorithms';

interface PerformanceWithMemory extends Performance {
  memory?: {
    usedJSHeapSize: number;
    totalJSHeapSize: number;
    jsHeapSizeLimit: number;
  };
}

function getHeapUsed(): number | null {
  const perf = performance as PerformanceWithMemory;
  if (perf.memory && typeof perf.memory.usedJSHeapSize === 'number') {
    return perf.memory.usedJSHeapSize;
  }
  return null;
}

function quantile(sorted: number[], q: number): number {
  if (sorted.length === 0) return 0;
  const pos = (sorted.length - 1) * q;
  const base = Math.floor(pos);
  const rest = pos - base;
  if (sorted[base + 1] !== undefined) {
    return sorted[base] + rest * (sorted[base + 1] - sorted[base]);
  }
  return sorted[base];
}

export function computeStats(samples: number[]) {
  const sorted = [...samples].sort((a, b) => a - b);
  const n = sorted.length;
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  const mean = n > 0 ? sum / n : 0;
  const variance =
    n > 1 ? sorted.reduce((acc, v) => acc + (v - mean) ** 2, 0) / (n - 1) : 0;
  const stdDev = Math.sqrt(variance);
  const median = quantile(sorted, 0.5);
  const p95 = quantile(sorted, 0.95);
  const p99 = quantile(sorted, 0.99);
  const min = sorted[0] ?? 0;
  const max = sorted[n - 1] ?? 0;
  const cvPercent = mean > 0 ? (stdDev / mean) * 100 : 0;
  const opsPerSec = mean > 0 ? 1000 / mean : 0;

  return { mean, median, min, max, stdDev, p95, p99, cvPercent, opsPerSec };
}

export function buildCliCommand(config: BenchmarkConfig): string {
  const parts = [
    'node cli/rustspeed.mjs bench',
    `--suite ${config.suite}`,
    `--algos ${config.algoIds.join(',')}`,
    `--size ${config.size}`,
    config.suite === 'sort' ? `--dist ${config.distribution}` : '',
    `--warmup ${config.warmupIters}`,
    `--iters ${config.measureIters}`,
  ].filter(Boolean);
  return parts.join(' ');
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

export function formatFrenchDate(iso: string): string {
  const d = new Date(iso);
  return new Intl.DateTimeFormat('fr-FR', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

export async function runBenchmarkSession(
  config: BenchmarkConfig,
  onProgress: (progress: RunProgress) => void,
  signal?: AbortSignal
): Promise<BenchmarkSession> {
  const input = prepareInput(config.suite, config.size, config.distribution);
  const selectedDefs = config.algoIds
    .map((id) => ALGORITHMS.find((a) => a.id === id))
    .filter((d): d is NonNullable<typeof d> => Boolean(d));

  const results: BenchmarkResult[] = [];
  const memoryApiAvailable = getHeapUsed() !== null;

  for (let aIdx = 0; aIdx < selectedDefs.length; aIdx++) {
    if (signal?.aborted) break;
    const def = selectedDefs[aIdx];

    if (def.safeMaxSize && config.size > def.safeMaxSize) {
      results.push({
        algoId: def.id,
        algoName: def.name,
        suite: def.suite,
        timeComplexity: def.timeComplexity,
        spaceComplexity: def.spaceComplexity,
        samplesMs: [],
        meanMs: 0,
        medianMs: 0,
        minMs: 0,
        maxMs: 0,
        stdDevMs: 0,
        p95Ms: 0,
        p99Ms: 0,
        cvPercent: 0,
        opsPerSec: 0,
        batchFactor: 1,
        checksum: 0,
        memory: {
          inputBytes: input.inputBytes,
          auxiliaryBytes: 0,
          stackBytes: 0,
          heapDeltaBytes: null,
          totalEstimatedBytes: input.inputBytes,
          source: 'instrumented',
          peakAllocations: 0,
          note: `Ignoré au-delà de ${def.safeMaxSize.toLocaleString('fr-FR')} éléments`,
        },
        skippedReason: `Plafond de sécurité (${def.safeMaxSize.toLocaleString('fr-FR')} ${config.suite === 'graph' ? 'sommets' : 'éléments'}) dépassé pour éviter le blocage du thread principal.`,
      });
      continue;
    }

    // Determine batch factor automatically if single execution is sub-millisecond
    const probeStart = performance.now();
    executeAlgorithm(def.id, input);
    const probeDur = performance.now() - probeStart;
    let batchFactor = 1;
    if (probeDur < 0.08) batchFactor = 120;
    else if (probeDur < 0.25) batchFactor = 40;
    else if (probeDur < 0.8) batchFactor = 10;
    else if (probeDur < 2) batchFactor = 3;

    // Warmup
    onProgress({
      active: true,
      currentAlgoName: def.name,
      completedAlgos: aIdx,
      totalAlgos: selectedDefs.length,
      currentIter: 0,
      totalIters: config.warmupIters,
      phase: 'warmup',
    });
    for (let w = 0; w < config.warmupIters; w++) {
      if (signal?.aborted) break;
      executeAlgorithm(def.id, input);
      onProgress({
        active: true,
        currentAlgoName: def.name,
        completedAlgos: aIdx,
        totalAlgos: selectedDefs.length,
        currentIter: w + 1,
        totalIters: config.warmupIters,
        phase: 'warmup',
      });
      if (w % 2 === 0) await yieldToUi();
    }

    const heapBefore = getHeapUsed();
    const samplesMs: number[] = [];
    let lastOutput = executeAlgorithm(def.id, input);

    for (let i = 0; i < config.measureIters; i++) {
      if (signal?.aborted) break;
      const t0 = performance.now();
      for (let b = 0; b < batchFactor; b++) {
        lastOutput = executeAlgorithm(def.id, input);
      }
      const elapsed = (performance.now() - t0) / batchFactor;
      samplesMs.push(elapsed);

      onProgress({
        active: true,
        currentAlgoName: def.name,
        completedAlgos: aIdx,
        totalAlgos: selectedDefs.length,
        currentIter: i + 1,
        totalIters: config.measureIters,
        phase: 'measure',
      });
      if (i % 2 === 0 || elapsed > 12) await yieldToUi();
    }

    const heapAfter = getHeapUsed();
    const rawDelta =
      heapBefore !== null && heapAfter !== null ? Math.max(0, heapAfter - heapBefore) : null;

    const stats = computeStats(samplesMs);
    results.push({
      algoId: def.id,
      algoName: def.name,
      suite: def.suite,
      timeComplexity: def.timeComplexity,
      spaceComplexity: def.spaceComplexity,
      samplesMs,
      meanMs: stats.mean,
      medianMs: stats.median,
      minMs: stats.min,
      maxMs: stats.max,
      stdDevMs: stats.stdDev,
      p95Ms: stats.p95,
      p99Ms: stats.p99,
      cvPercent: stats.cvPercent,
      opsPerSec: stats.opsPerSec,
      batchFactor,
      checksum: lastOutput.checksum,
      memory: {
        inputBytes: input.inputBytes,
        auxiliaryBytes: lastOutput.auxiliaryBytes,
        stackBytes: lastOutput.stackBytes,
        heapDeltaBytes: rawDelta,
        totalEstimatedBytes: input.inputBytes + lastOutput.auxiliaryBytes + lastOutput.stackBytes,
        source: rawDelta !== null ? 'browser_heap' : 'instrumented',
        peakAllocations: lastOutput.peakAllocations,
        note:
          rawDelta !== null
            ? 'Delta heap JS observé via performance.memory + tampons instrumentés.'
            : 'API performance.memory indisponible sur ce navigateur : mesure issue des allocations typées instrumentées.',
      },
    });
  }

  onProgress({
    active: false,
    currentAlgoName: '',
    completedAlgos: selectedDefs.length,
    totalAlgos: selectedDefs.length,
    currentIter: 0,
    totalIters: 0,
    phase: 'idle',
  });

  const nowIso = new Date().toISOString();
  return {
    id: `rs-${Date.now().toString(36)}`,
    name: config.label?.trim() || `${config.suite.toUpperCase()} · N=${config.size.toLocaleString('fr-FR')}`,
    createdAt: nowIso,
    displayDate: formatFrenchDate(nowIso),
    origin: 'live',
    config,
    results,
    environment: {
      userAgent: navigator.userAgent.split(') ')[0] + ')',
      cores: navigator.hardwareConcurrency || 4,
      platform: navigator.platform || 'Navigateur',
      memoryApiAvailable,
    },
    cliCommand: buildCliCommand(config),
  };
}
