#!/usr/bin/env node
/**
 * RustSpeed CLI — Banc de benchmarking algorithmique en ligne de commande.
 * Date de version initiale : 21 décembre 2026
 *
 * Exemples :
 *   node cli/rustspeed.mjs list
 *   node cli/rustspeed.mjs bench --suite sort --size 12000 --iters 20
 *   node cli/rustspeed.mjs bench --suite sort --algos quicksort,mergesort,heapsort --dist reversed --output rapport.md
 */

import fs from 'node:fs';
import os from 'node:os';
import { performance } from 'node:perf_hooks';

function parseArgs(argv) {
  const cmd = argv[0] || 'help';
  const flags = {};
  for (let i = 1; i < argv.length; i++) {
    const token = argv[i];
    if (token.startsWith('--')) {
      const key = token.slice(2);
      const next = argv[i + 1];
      if (!next || next.startsWith('--')) {
        flags[key] = true;
      } else {
        flags[key] = next;
        i++;
      }
    }
  }
  return { cmd, flags };
}

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeArray(size, dist = 'random', seed = 20261221) {
  const rng = mulberry32(seed);
  const arr = new Int32Array(size);
  if (dist === 'reversed') {
    for (let i = 0; i < size; i++) arr[i] = size - i;
  } else if (dist === 'duplicates') {
    for (let i = 0; i < size; i++) arr[i] = Math.floor(rng() * 32);
  } else if (dist === 'nearly_sorted') {
    for (let i = 0; i < size; i++) arr[i] = i;
    const swaps = Math.max(1, Math.floor(size * 0.02));
    for (let s = 0; s < swaps; s++) {
      const a = Math.floor(rng() * size);
      const b = Math.min(size - 1, Math.max(0, a + Math.floor(rng() * 9) - 4));
      const tmp = arr[a];
      arr[a] = arr[b];
      arr[b] = tmp;
    }
  } else {
    for (let i = 0; i < size; i++) arr[i] = Math.floor(rng() * 1_000_000);
  }
  return arr;
}

const SORT_ALGOS = {
  native_sort(src) {
    const a = src.slice();
    a.sort();
    return { checksum: a[0] + a[a.length - 1], auxBytes: Math.round(a.byteLength * 0.5) };
  },
  quicksort(src) {
    const a = src.slice();
    const stack = new Int32Array(Math.max(64, Math.ceil(Math.log2(a.length + 1)) * 4 + 16));
    let top = -1;
    if (a.length > 1) { stack[++top] = 0; stack[++top] = a.length - 1; }
    while (top >= 0) {
      const hi = stack[top--];
      const lo = stack[top--];
      if (lo >= hi) continue;
      const mid = (lo + hi) >> 1;
      if (a[mid] < a[lo]) { const t = a[lo]; a[lo] = a[mid]; a[mid] = t; }
      if (a[hi] < a[lo]) { const t = a[lo]; a[lo] = a[hi]; a[hi] = t; }
      if (a[mid] < a[hi]) { const t = a[mid]; a[mid] = a[hi]; a[hi] = t; }
      const pivot = a[hi];
      let i = lo;
      for (let j = lo; j < hi; j++) {
        if (a[j] <= pivot) { const t = a[i]; a[i] = a[j]; a[j] = t; i++; }
      }
      const t = a[i]; a[i] = a[hi]; a[hi] = t;
      if (lo < i - 1) { stack[++top] = lo; stack[++top] = i - 1; }
      if (i + 1 < hi) { stack[++top] = i + 1; stack[++top] = hi; }
    }
    return { checksum: a[0] + a[a.length - 1], auxBytes: 0 };
  },
  mergesort(src) {
    const a = src.slice();
    const n = a.length;
    const aux = new Int32Array(n);
    for (let width = 1; width < n; width <<= 1) {
      for (let lo = 0; lo < n; lo += width << 1) {
        const mid = Math.min(lo + width, n);
        const hi = Math.min(lo + (width << 1), n);
        let i = lo, j = mid, k = lo;
        while (i < mid && j < hi) aux[k++] = a[i] <= a[j] ? a[i++] : a[j++];
        while (i < mid) aux[k++] = a[i++];
        while (j < hi) aux[k++] = a[j++];
      }
      a.set(aux);
    }
    return { checksum: a[0] + a[a.length - 1], auxBytes: aux.byteLength };
  },
  heapsort(src) {
    const a = src.slice();
    const n = a.length;
    const sift = (start, end) => {
      let root = start;
      while ((root << 1) + 1 <= end) {
        const child = (root << 1) + 1;
        let swap = root;
        if (a[swap] < a[child]) swap = child;
        if (child + 1 <= end && a[swap] < a[child + 1]) swap = child + 1;
        if (swap === root) return;
        const t = a[root]; a[root] = a[swap]; a[swap] = t;
        root = swap;
      }
    };
    for (let s = (n - 2) >> 1; s >= 0; s--) sift(s, n - 1);
    for (let e = n - 1; e > 0; e--) {
      const t = a[e]; a[e] = a[0]; a[0] = t;
      sift(0, e - 1);
    }
    return { checksum: a[0] + a[a.length - 1], auxBytes: 0 };
  },
};

function stats(values) {
  const s = [...values].sort((a, b) => a - b);
  const mean = s.reduce((a, b) => a + b, 0) / s.length;
  const median = s[Math.floor(s.length / 2)];
  const p95 = s[Math.min(s.length - 1, Math.floor(s.length * 0.95))];
  const variance = s.length > 1
    ? s.reduce((a, v) => a + (v - mean) ** 2, 0) / (s.length - 1)
    : 0;
  const stdDev = Math.sqrt(variance);
  return { mean, median, p95, stdDev, cv: mean > 0 ? (stdDev / mean) * 100 : 0 };
}

function printHelp() {
  console.log(`RustSpeed CLI — Benchmarking algorithmique

Usage :
  node cli/rustspeed.mjs list
  node cli/rustspeed.mjs bench [options]

Options :
  --suite <sort>            Suite à exécuter (défaut: sort)
  --algos a,b,c             Liste séparée par virgules
  --size <n>                Taille du jeu de données (défaut: 12000)
  --dist <mode>             random | nearly_sorted | reversed | duplicates
  --warmup <n>              Passes de chauffe (défaut: 4)
  --iters <n>               Itérations mesurées (défaut: 20)
  --format <table|json|md>  Format de sortie (défaut: table)
  --output <fichier>        Écrit le rapport dans un fichier
`);
}

const { cmd, flags } = parseArgs(process.argv.slice(2));

if (cmd === 'help') {
  printHelp();
  process.exit(0);
}

if (cmd === 'list') {
  console.log('Algorithmes disponibles (suite sort) :');
  for (const name of Object.keys(SORT_ALGOS)) console.log(`  - ${name}`);
  process.exit(0);
}

if (cmd === 'bench') {
  const size = Number(flags.size || 12000);
  const dist = String(flags.dist || 'random');
  const warmup = Number(flags.warmup || 4);
  const iters = Number(flags.iters || 20);
  const format = String(flags.format || 'table');
  const requested = flags.algos
    ? String(flags.algos).split(',').map((s) => s.trim())
    : Object.keys(SORT_ALGOS);

  const src = makeArray(size, dist);
  const rows = [];

  for (const name of requested) {
    const fn = SORT_ALGOS[name];
    if (!fn) {
      console.error(`Algorithme inconnu : ${name}`);
      process.exit(1);
    }
    for (let w = 0; w < warmup; w++) fn(src);
    const heapBefore = process.memoryUsage().heapUsed;
    const samples = [];
    let last = null;
    for (let i = 0; i < iters; i++) {
      const t0 = performance.now();
      last = fn(src);
      samples.push(performance.now() - t0);
    }
    const heapAfter = process.memoryUsage().heapUsed;
    const st = stats(samples);
    rows.push({
      algo: name,
      medianMs: Number(st.median.toFixed(3)),
      meanMs: Number(st.mean.toFixed(3)),
      p95Ms: Number(st.p95.toFixed(3)),
      stdDevMs: Number(st.stdDev.toFixed(3)),
      cvPercent: Number(st.cv.toFixed(1)),
      auxBytes: last.auxBytes,
      heapDeltaBytes: Math.max(0, heapAfter - heapBefore),
      checksum: last.checksum,
    });
  }

  rows.sort((a, b) => a.medianMs - b.medianMs);
  const fastest = rows[0]?.medianMs || 1;
  const meta = {
    tool: 'RustSpeed CLI',
    date: new Date().toISOString(),
    size,
    distribution: dist,
    warmup,
    iters,
    host: `${os.platform()} ${os.arch()} (${os.cpus().length} cœurs)`,
    node: process.version,
  };

  let output = '';
  if (format === 'json') {
    output = JSON.stringify({ meta, results: rows }, null, 2);
  } else if (format === 'md') {
    const lines = [
      `# Rapport RustSpeed CLI`,
      ``,
      `- Date : ${meta.date}`,
      `- Jeu de données : N=${size} (${dist})`,
      `- Itérations : ${warmup} warmup / ${iters} mesurées`,
      `- Hôte : ${meta.host} · Node ${meta.node}`,
      ``,
      `| Algorithme | Médiane (ms) | Moyenne (ms) | p95 (ms) | CV (%) | Ratio | Mémoire aux. (o) |`,
      `| --- | ---: | ---: | ---: | ---: | ---: | ---: |`,
      ...rows.map(
        (r) =>
          `| ${r.algo} | ${r.medianMs.toFixed(3)} | ${r.meanMs.toFixed(3)} | ${r.p95Ms.toFixed(3)} | ${r.cvPercent.toFixed(1)} | ${(r.medianMs / fastest).toFixed(2)}× | ${r.auxBytes} |`
      ),
    ];
    output = lines.join('\n');
  } else {
    const lines = [
      `RustSpeed CLI · N=${size} (${dist}) · ${warmup} warmup / ${iters} mesurées`,
      `Hôte : ${meta.host} · Node ${meta.node}`,
      '',
      'Algorithme      Médiane     Moyenne     p95         CV %    Ratio    Mém. aux.',
      '-------------------------------------------------------------------------------',
      ...rows.map(
        (r) =>
          `${r.algo.padEnd(15)} ${(r.medianMs.toFixed(3) + ' ms').padEnd(11)} ${(r.meanMs.toFixed(3) + ' ms').padEnd(11)} ${(r.p95Ms.toFixed(3) + ' ms').padEnd(11)} ${(r.cvPercent.toFixed(1) + '%').padEnd(7)} ${((r.medianMs / fastest).toFixed(2) + 'x').padEnd(8)} ${(r.auxBytes / 1024).toFixed(1)} Ko`
      ),
    ];
    output = lines.join('\n');
  }

  if (flags.output) {
    fs.writeFileSync(String(flags.output), output + '\n', 'utf8');
    console.log(`Rapport enregistré dans ${flags.output}`);
  } else {
    console.log(output);
  }
} else {
  console.error(`Commande inconnue : ${cmd}`);
  printHelp();
  process.exit(1);
}
