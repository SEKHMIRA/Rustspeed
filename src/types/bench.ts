export type SuiteId = 'sort' | 'search' | 'hash' | 'graph';

export type Distribution = 'random' | 'nearly_sorted' | 'reversed' | 'duplicates';

export type NavSection =
  | 'overview'
  | 'benchmarks'
  | 'compare'
  | 'memory'
  | 'reports'
  | 'cli'
  | 'recommendations';

export interface AlgorithmDefinition {
  id: string;
  name: string;
  suite: SuiteId;
  timeComplexity: string;
  spaceComplexity: string;
  category: string;
  description: string;
  safeMaxSize?: number;
  defaultSelected?: boolean;
  codeHint: string;
}

export interface SuiteDefinition {
  id: SuiteId;
  label: string;
  shortLabel: string;
  unitLabel: string;
  description: string;
  defaultSize: number;
  sizeOptions: number[];
  supportsDistribution: boolean;
}

export interface MemoryBreakdown {
  inputBytes: number;
  auxiliaryBytes: number;
  stackBytes: number;
  heapDeltaBytes: number | null;
  totalEstimatedBytes: number;
  source: 'browser_heap' | 'instrumented';
  peakAllocations: number;
  note: string;
}

export interface BenchmarkResult {
  algoId: string;
  algoName: string;
  suite: SuiteId;
  timeComplexity: string;
  spaceComplexity: string;
  samplesMs: number[];
  meanMs: number;
  medianMs: number;
  minMs: number;
  maxMs: number;
  stdDevMs: number;
  p95Ms: number;
  p99Ms: number;
  cvPercent: number;
  opsPerSec: number;
  batchFactor: number;
  checksum: number;
  memory: MemoryBreakdown;
  skippedReason?: string;
}

export interface BenchmarkConfig {
  suite: SuiteId;
  algoIds: string[];
  size: number;
  distribution: Distribution;
  warmupIters: number;
  measureIters: number;
  label?: string;
}

export interface BenchmarkSession {
  id: string;
  name: string;
  createdAt: string; // ISO date string
  displayDate: string;
  origin: 'live' | 'baseline';
  config: BenchmarkConfig;
  results: BenchmarkResult[];
  environment: {
    userAgent: string;
    cores: number;
    platform: string;
    memoryApiAvailable: boolean;
  };
  cliCommand: string;
  notes?: string;
}

export interface RunProgress {
  active: boolean;
  currentAlgoName: string;
  completedAlgos: number;
  totalAlgos: number;
  currentIter: number;
  totalIters: number;
  phase: 'warmup' | 'measure' | 'idle';
}
