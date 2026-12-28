import { AlgorithmDefinition, Distribution, SuiteDefinition, SuiteId } from '../types/bench';

export const PROJECT_DATE_ISO = '2026-12-21T09:14:22+01:00';
export const PROJECT_DATE_LABEL = 'Lundi 21 décembre 2026';

export const SUITES: SuiteDefinition[] = [
  {
    id: 'sort',
    label: 'Tri de tableaux',
    shortLabel: 'Tri',
    unitLabel: 'éléments',
    description: 'Comparaison d’algorithmes de tri en place et à mémoire auxiliaire sur des entiers 32 bits.',
    defaultSize: 12000,
    sizeOptions: [2000, 6000, 12000, 25000, 50000],
    supportsDistribution: true,
  },
  {
    id: 'search',
    label: 'Recherche dans un index',
    shortLabel: 'Recherche',
    unitLabel: 'entrées',
    description: 'Mesure de latence de lookup (lot de 400 requêtes par itération) sur tableaux triés ou tables de hachage.',
    defaultSize: 40000,
    sizeOptions: [5000, 15000, 40000, 100000],
    supportsDistribution: false,
  },
  {
    id: 'hash',
    label: 'Hachage et recherche texte',
    shortLabel: 'Chaînes',
    unitLabel: 'octets',
    description: 'Fonctions de hachage non cryptographiques et recherche de sous-chaînes sur tampon ASCII déterministe.',
    defaultSize: 60000,
    sizeOptions: [10000, 30000, 60000, 150000],
    supportsDistribution: false,
  },
  {
    id: 'graph',
    label: 'Plus courts chemins',
    shortLabel: 'Graphes',
    unitLabel: 'sommets',
    description: 'Parcours pondérés sur grille 2D connexe avec obstacles déterministes (côté √N × √N).',
    defaultSize: 900,
    sizeOptions: [225, 484, 900, 1600],
    supportsDistribution: false,
  },
];

export const DISTRIBUTIONS: { id: Distribution; label: string; detail: string }[] = [
  { id: 'random', label: 'Aléatoire', detail: 'PRNG Mulberry32 graine fixe' },
  { id: 'nearly_sorted', label: 'Presque trié', detail: '2 % de permutations locales' },
  { id: 'reversed', label: 'Inversé', detail: 'Ordre strictement décroissant' },
  { id: 'duplicates', label: 'Doublons', detail: 'Cardinalité réduite (32 valeurs)' },
];

export const ALGORITHMS: AlgorithmDefinition[] = [
  // Sort
  {
    id: 'quicksort',
    name: 'QuickSort',
    suite: 'sort',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(log n)',
    category: 'Partitionnement',
    description: 'Pivot médiane de trois avec pile explicite afin d’éviter les débordements sur entrées dégénérées.',
    defaultSelected: true,
    codeHint: 'Tri en place, faible pression mémoire, sensible au choix du pivot.',
  },
  {
    id: 'mergesort',
    name: 'MergeSort',
    suite: 'sort',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    category: 'Diviser pour régner',
    description: 'Tri stable ascendant (bottom-up) réutilisant un unique tampon auxiliaire typé Int32Array.',
    defaultSelected: true,
    codeHint: 'Temps stable quel que soit l’ordre initial, consomme un buffer O(n).',
  },
  {
    id: 'heapsort',
    name: 'HeapSort',
    suite: 'sort',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(1)',
    category: 'Tas binaire',
    description: 'Tri strictement en place à temps garanti sans mémoire auxiliaire, moins favorable au cache L1/L2.',
    defaultSelected: true,
    codeHint: 'Empreinte auxiliaire nulle, accès mémoire peu séquentiels.',
  },
  {
    id: 'native_sort',
    name: 'TimSort (natif)',
    suite: 'sort',
    timeComplexity: 'O(n log n)',
    spaceComplexity: 'O(n)',
    category: 'Hybride moteur',
    description: 'Implémentation native du moteur JS (Int32Array.prototype.sort / radix ou TimSort selon moteur).',
    defaultSelected: true,
    codeHint: 'Référence bas niveau optimisée en C++/ASM dans le moteur d’exécution.',
  },
  {
    id: 'insertionsort',
    name: 'InsertionSort',
    suite: 'sort',
    timeComplexity: 'O(n²)',
    spaceComplexity: 'O(1)',
    category: 'Incrémental',
    description: 'Très efficace sur petits blocs ou données presque triées, quadratique sur entrée aléatoire.',
    safeMaxSize: 12000,
    defaultSelected: false,
    codeHint: 'Plafonné à 12 000 éléments pour garder une mesure interactive.',
  },

  // Search
  {
    id: 'linear_search',
    name: 'Recherche linéaire',
    suite: 'search',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    category: 'Balayage séquentiel',
    description: 'Parcours complet du tableau jusqu’à la correspondance. Bonne localité cache sur petits volumes.',
    safeMaxSize: 40000,
    defaultSelected: true,
    codeHint: 'Aucun prétraitement requis, coût proportionnel à N.',
  },
  {
    id: 'binary_search',
    name: 'Recherche binaire',
    suite: 'search',
    timeComplexity: 'O(log n)',
    spaceComplexity: 'O(1)',
    category: 'Dichotomie',
    description: 'Division de l’intervalle de recherche par deux à chaque itération sur tableau trié.',
    defaultSelected: true,
    codeHint: 'Standard sur index trié, très faible coût mémoire.',
  },
  {
    id: 'jump_search',
    name: 'JumpSearch',
    suite: 'search',
    timeComplexity: 'O(√n)',
    spaceComplexity: 'O(1)',
    category: 'Saut par blocs',
    description: 'Avance par pas de √N puis balayage linéaire local sur le bloc candidat.',
    defaultSelected: true,
    codeHint: 'Compromis intermédiaire réduisant les sauts arrière.',
  },
  {
    id: 'interpolation_search',
    name: 'InterpolationSearch',
    suite: 'search',
    timeComplexity: 'O(log log n)',
    spaceComplexity: 'O(1)',
    category: 'Estimation linéaire',
    description: 'Estime la position probable de la clé en supposant une distribution uniforme.',
    defaultSelected: true,
    codeHint: 'Très rapide sur distributions uniformes, sensible aux écarts.',
  },
  {
    id: 'set_lookup',
    name: 'Table de hachage (Set)',
    suite: 'search',
    timeComplexity: 'O(1)',
    spaceComplexity: 'O(n)',
    category: 'Hachage direct',
    description: 'Accès direct dans une table préconstruite au prix d’une empreinte mémoire élevée.',
    defaultSelected: true,
    codeHint: 'Temps quasi constant mais surcoût mémoire important pour la structure.',
  },

  // Hash & String
  {
    id: 'fnv1a',
    name: 'FNV-1a 32-bit',
    suite: 'hash',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    category: 'Hachage',
    description: 'Hachage simple à multiplication par nombre premier, populaire pour tables internes.',
    defaultSelected: true,
    codeHint: 'Une passe octet par octet, aucune allocation.',
  },
  {
    id: 'djb2',
    name: 'DJB2',
    suite: 'hash',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    category: 'Hachage',
    description: 'Fonction historique (hash * 33 + c) optimisée en décalage binaire.',
    defaultSelected: true,
    codeHint: 'Très compacte, débit élevé sur chaînes courtes.',
  },
  {
    id: 'crc32',
    name: 'CRC32 (table)',
    suite: 'hash',
    timeComplexity: 'O(n)',
    spaceComplexity: 'O(1)',
    category: 'Contrôle d’intégrité',
    description: 'Somme de contrôle polynômiale accélérée par table de correspondance 256 entrées (1 Ko).',
    defaultSelected: true,
    codeHint: 'Table statique 1 Ko en cache L1, excellente détection d’erreurs.',
  },
  {
    id: 'substr_naive',
    name: 'Recherche motif (naïve)',
    suite: 'hash',
    timeComplexity: 'O(n·m)',
    spaceComplexity: 'O(1)',
    category: 'Chaînes',
    description: 'Comparaison glissante directe d’un motif de 24 octets avec retour arrière.',
    defaultSelected: true,
    codeHint: 'Aucune table auxiliaire, risque de retours répétés.',
  },
  {
    id: 'substr_kmp',
    name: 'Knuth-Morris-Pratt (KMP)',
    suite: 'hash',
    timeComplexity: 'O(n+m)',
    spaceComplexity: 'O(m)',
    category: 'Chaînes',
    description: 'Recherche linéaire sans retour arrière utilisant une table de préfixes LPS.',
    defaultSelected: true,
    codeHint: 'Temps garanti indépendant des motifs répétitifs.',
  },

  // Graph
  {
    id: 'dijkstra_array',
    name: 'Dijkstra (tableau)',
    suite: 'graph',
    timeComplexity: 'O(V²)',
    spaceComplexity: 'O(V)',
    category: 'Plus court chemin',
    description: 'Sélection linéaire du sommet minimal non visité sur grille pondérée.',
    safeMaxSize: 900,
    defaultSelected: true,
    codeHint: 'Simple et sans tas, coût quadratique dès 900 sommets.',
  },
  {
    id: 'dijkstra_heap',
    name: 'Dijkstra (tas binaire)',
    suite: 'graph',
    timeComplexity: 'O((V+E) log V)',
    spaceComplexity: 'O(V)',
    category: 'Plus court chemin',
    description: 'File de priorité sur tas binaire compact stocké en tableaux typés.',
    defaultSelected: true,
    codeHint: 'Passage à l’échelle net sur graphes creux.',
  },
  {
    id: 'bfs_grid',
    name: 'BFS (sans poids)',
    suite: 'graph',
    timeComplexity: 'O(V+E)',
    spaceComplexity: 'O(V)',
    category: 'Exploration',
    description: 'Parcours en largeur par file circulaire Int32Array ignorant les pondérations.',
    defaultSelected: true,
    codeHint: 'Référence de vitesse brute en exploration non pondérée.',
  },
  {
    id: 'astar_grid',
    name: 'A* (Manhattan)',
    suite: 'graph',
    timeComplexity: 'O((V+E) log V)',
    spaceComplexity: 'O(V)',
    category: 'Heuristique',
    description: 'Dijkstra guidé par distance de Manhattan admissible pour réduire les nœuds visités.',
    defaultSelected: true,
    codeHint: 'Réduit fortement le nombre de sommets explorés vers la cible.',
  },
];

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export interface ExecutionOutput {
  checksum: number;
  auxiliaryBytes: number;
  stackBytes: number;
  peakAllocations: number;
}

export interface PreparedInput {
  suite: SuiteId;
  size: number;
  inputBytes: number;
  sortSource?: Int32Array;
  searchArray?: Int32Array;
  searchTargets?: Int32Array;
  searchSet?: Set<number>;
  hashBytes?: Uint8Array;
  patternBytes?: Uint8Array;
  graphSide?: number;
  graphWeights?: Uint8Array;
  graphWalls?: Uint8Array;
}

export function prepareInput(
  suite: SuiteId,
  size: number,
  distribution: Distribution,
  seed = 20261221
): PreparedInput {
  const rng = mulberry32(seed);

  if (suite === 'sort') {
    const arr = new Int32Array(size);
    if (distribution === 'random') {
      for (let i = 0; i < size; i++) arr[i] = Math.floor(rng() * 1_000_000);
    } else if (distribution === 'reversed') {
      for (let i = 0; i < size; i++) arr[i] = size - i;
    } else if (distribution === 'duplicates') {
      for (let i = 0; i < size; i++) arr[i] = Math.floor(rng() * 32);
    } else {
      for (let i = 0; i < size; i++) arr[i] = i;
      const swaps = Math.max(1, Math.floor(size * 0.02));
      for (let s = 0; s < swaps; s++) {
        const a = Math.floor(rng() * size);
        const b = Math.min(size - 1, Math.max(0, a + Math.floor(rng() * 9) - 4));
        const tmp = arr[a];
        arr[a] = arr[b];
        arr[b] = tmp;
      }
    }
    return { suite, size, inputBytes: arr.byteLength, sortSource: arr };
  }

  if (suite === 'search') {
    const arr = new Int32Array(size);
    let cursor = 10;
    for (let i = 0; i < size; i++) {
      cursor += 1 + Math.floor(rng() * 4);
      arr[i] = cursor;
    }
    const queries = 400;
    const targets = new Int32Array(queries);
    for (let i = 0; i < queries; i++) {
      if (i % 5 === 0) {
        targets[i] = cursor + 9999; // miss
      } else {
        targets[i] = arr[Math.floor(rng() * size)];
      }
    }
    const set = new Set<number>();
    for (let i = 0; i < size; i++) set.add(arr[i]);
    return {
      suite,
      size,
      inputBytes: arr.byteLength + targets.byteLength,
      searchArray: arr,
      searchTargets: targets,
      searchSet: set,
    };
  }

  if (suite === 'hash') {
    const bytes = new Uint8Array(size);
    for (let i = 0; i < size; i++) {
      bytes[i] = 65 + Math.floor(rng() * 26); // A-Z ASCII
    }
    const patternLen = 24;
    const pattern = new Uint8Array(patternLen);
    const injectAt = Math.floor(size * 0.78);
    for (let i = 0; i < patternLen; i++) {
      const ch = 65 + ((i * 7 + 3) % 26);
      pattern[i] = ch;
      if (injectAt + i < size) bytes[injectAt + i] = ch;
    }
    return {
      suite,
      size,
      inputBytes: bytes.byteLength + pattern.byteLength,
      hashBytes: bytes,
      patternBytes: pattern,
    };
  }

  // graph
  const side = Math.max(8, Math.round(Math.sqrt(size)));
  const total = side * side;
  const weights = new Uint8Array(total);
  const walls = new Uint8Array(total);
  for (let i = 0; i < total; i++) {
    weights[i] = 1 + Math.floor(rng() * 9);
    const x = i % side;
    const y = Math.floor(i / side);
    if (x > 1 && x < side - 2 && y > 0 && y < side - 1 && rng() < 0.14) {
      // leave periodic corridors so path always exists
      if (y % 4 !== 0) walls[i] = 1;
    }
  }
  walls[0] = 0;
  walls[total - 1] = 0;
  return {
    suite,
    size: total,
    inputBytes: weights.byteLength + walls.byteLength,
    graphSide: side,
    graphWeights: weights,
    graphWalls: walls,
  };
}

// Precomputed CRC32 lookup table (1 KB)
const CRC32_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC32_TABLE[i] = c >>> 0;
}

class MinHeap {
  keys: Int32Array;
  priorities: Int32Array;
  len = 0;
  constructor(capacity: number) {
    this.keys = new Int32Array(capacity);
    this.priorities = new Int32Array(capacity);
  }
  push(key: number, prio: number) {
    let i = this.len++;
    this.keys[i] = key;
    this.priorities[i] = prio;
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.priorities[p] <= this.priorities[i]) break;
      const tk = this.keys[p];
      const tp = this.priorities[p];
      this.keys[p] = this.keys[i];
      this.priorities[p] = this.priorities[i];
      this.keys[i] = tk;
      this.priorities[i] = tp;
      i = p;
    }
  }
  pop(): number {
    const top = this.keys[0];
    this.len--;
    if (this.len > 0) {
      this.keys[0] = this.keys[this.len];
      this.priorities[0] = this.priorities[this.len];
      let i = 0;
      while (true) {
        let smallest = i;
        const l = 2 * i + 1;
        const r = 2 * i + 2;
        if (l < this.len && this.priorities[l] < this.priorities[smallest]) smallest = l;
        if (r < this.len && this.priorities[r] < this.priorities[smallest]) smallest = r;
        if (smallest === i) break;
        const tk = this.keys[smallest];
        const tp = this.priorities[smallest];
        this.keys[smallest] = this.keys[i];
        this.priorities[smallest] = this.priorities[i];
        this.keys[i] = tk;
        this.priorities[i] = tp;
        i = smallest;
      }
    }
    return top;
  }
}

export function executeAlgorithm(algoId: string, input: PreparedInput): ExecutionOutput {
  switch (algoId) {
    case 'quicksort': {
      const a = input.sortSource!.slice();
      const stack = new Int32Array(Math.max(64, Math.ceil(Math.log2(a.length + 1)) * 4 + 16));
      let top = -1;
      let maxDepth = 0;
      if (a.length > 1) {
        stack[++top] = 0;
        stack[++top] = a.length - 1;
      }
      while (top >= 0) {
        if (top > maxDepth) maxDepth = top;
        const hi = stack[top--];
        const lo = stack[top--];
        if (lo >= hi) continue;

        const mid = (lo + hi) >> 1;
        // Median of 3
        if (a[mid] < a[lo]) { const t = a[lo]; a[lo] = a[mid]; a[mid] = t; }
        if (a[hi] < a[lo]) { const t = a[lo]; a[lo] = a[hi]; a[hi] = t; }
        if (a[mid] < a[hi]) { const t = a[mid]; a[mid] = a[hi]; a[hi] = t; }
        const pivot = a[hi];

        let i = lo;
        for (let j = lo; j < hi; j++) {
          if (a[j] <= pivot) {
            const t = a[i]; a[i] = a[j]; a[j] = t;
            i++;
          }
        }
        const t = a[i]; a[i] = a[hi]; a[hi] = t;

        if (i - 1 - lo > hi - (i + 1)) {
          if (lo < i - 1) { stack[++top] = lo; stack[++top] = i - 1; }
          if (i + 1 < hi) { stack[++top] = i + 1; stack[++top] = hi; }
        } else {
          if (i + 1 < hi) { stack[++top] = i + 1; stack[++top] = hi; }
          if (lo < i - 1) { stack[++top] = lo; stack[++top] = i - 1; }
        }
      }
      return {
        checksum: a[0] + a[a.length >> 1] + a[a.length - 1],
        auxiliaryBytes: 0,
        stackBytes: (maxDepth + 1) * 8,
        peakAllocations: 1,
      };
    }

    case 'mergesort': {
      const a = input.sortSource!.slice();
      const n = a.length;
      const aux = new Int32Array(n);
      for (let width = 1; width < n; width <<= 1) {
        for (let lo = 0; lo < n; lo += width << 1) {
          const mid = Math.min(lo + width, n);
          const hi = Math.min(lo + (width << 1), n);
          let i = lo;
          let j = mid;
          let k = lo;
          while (i < mid && j < hi) {
            if (a[i] <= a[j]) aux[k++] = a[i++];
            else aux[k++] = a[j++];
          }
          while (i < mid) aux[k++] = a[i++];
          while (j < hi) aux[k++] = a[j++];
        }
        a.set(aux);
      }
      return {
        checksum: a[0] + a[n >> 1] + a[n - 1],
        auxiliaryBytes: aux.byteLength,
        stackBytes: 128,
        peakAllocations: 2,
      };
    }

    case 'heapsort': {
      const a = input.sortSource!.slice();
      const n = a.length;
      const siftDown = (start: number, end: number) => {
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
      for (let start = (n - 2) >> 1; start >= 0; start--) siftDown(start, n - 1);
      for (let end = n - 1; end > 0; end--) {
        const t = a[end]; a[end] = a[0]; a[0] = t;
        siftDown(0, end - 1);
      }
      return {
        checksum: a[0] + a[n >> 1] + a[n - 1],
        auxiliaryBytes: 0,
        stackBytes: 96,
        peakAllocations: 1,
      };
    }

    case 'native_sort': {
      const a = input.sortSource!.slice();
      a.sort();
      return {
        checksum: a[0] + a[a.length >> 1] + a[a.length - 1],
        auxiliaryBytes: Math.round(a.byteLength * 0.5),
        stackBytes: 256,
        peakAllocations: 2,
      };
    }

    case 'insertionsort': {
      const a = input.sortSource!.slice();
      for (let i = 1; i < a.length; i++) {
        const key = a[i];
        let j = i - 1;
        while (j >= 0 && a[j] > key) {
          a[j + 1] = a[j];
          j--;
        }
        a[j + 1] = key;
      }
      return {
        checksum: a[0] + a[a.length >> 1] + a[a.length - 1],
        auxiliaryBytes: 0,
        stackBytes: 64,
        peakAllocations: 1,
      };
    }

    case 'linear_search': {
      const arr = input.searchArray!;
      const targets = input.searchTargets!;
      let sum = 0;
      for (let t = 0; t < targets.length; t++) {
        const q = targets[t];
        let idx = -1;
        for (let i = 0; i < arr.length; i++) {
          if (arr[i] === q) { idx = i; break; }
        }
        sum += idx;
      }
      return { checksum: sum, auxiliaryBytes: 0, stackBytes: 64, peakAllocations: 0 };
    }

    case 'binary_search': {
      const arr = input.searchArray!;
      const targets = input.searchTargets!;
      let sum = 0;
      for (let t = 0; t < targets.length; t++) {
        const q = targets[t];
        let lo = 0;
        let hi = arr.length - 1;
        let idx = -1;
        while (lo <= hi) {
          const mid = (lo + hi) >> 1;
          const v = arr[mid];
          if (v === q) { idx = mid; break; }
          if (v < q) lo = mid + 1;
          else hi = mid - 1;
        }
        sum += idx;
      }
      return { checksum: sum, auxiliaryBytes: 0, stackBytes: 64, peakAllocations: 0 };
    }

    case 'jump_search': {
      const arr = input.searchArray!;
      const targets = input.searchTargets!;
      const n = arr.length;
      const stepBase = Math.max(1, Math.floor(Math.sqrt(n)));
      let sum = 0;
      for (let t = 0; t < targets.length; t++) {
        const q = targets[t];
        let prev = 0;
        let step = stepBase;
        while (prev < n && arr[Math.min(step, n) - 1] < q) {
          prev = step;
          step += stepBase;
          if (prev >= n) break;
        }
        let idx = -1;
        const limit = Math.min(step, n);
        for (let i = prev; i < limit; i++) {
          if (arr[i] === q) { idx = i; break; }
          if (arr[i] > q) break;
        }
        sum += idx;
      }
      return { checksum: sum, auxiliaryBytes: 0, stackBytes: 64, peakAllocations: 0 };
    }

    case 'interpolation_search': {
      const arr = input.searchArray!;
      const targets = input.searchTargets!;
      const n = arr.length;
      let sum = 0;
      for (let t = 0; t < targets.length; t++) {
        const q = targets[t];
        let lo = 0;
        let hi = n - 1;
        let idx = -1;
        while (lo <= hi && q >= arr[lo] && q <= arr[hi]) {
          if (arr[hi] === arr[lo]) {
            if (arr[lo] === q) idx = lo;
            break;
          }
          const pos = lo + Math.floor(((q - arr[lo]) * (hi - lo)) / (arr[hi] - arr[lo]));
          if (arr[pos] === q) { idx = pos; break; }
          if (arr[pos] < q) lo = pos + 1;
          else hi = pos - 1;
        }
        sum += idx;
      }
      return { checksum: sum, auxiliaryBytes: 0, stackBytes: 64, peakAllocations: 0 };
    }

    case 'set_lookup': {
      const set = input.searchSet!;
      const targets = input.searchTargets!;
      let hits = 0;
      for (let t = 0; t < targets.length; t++) {
        if (set.has(targets[t])) hits++;
      }
      // Estimate V8 Set overhead ~ 32 bytes/entry
      return {
        checksum: hits,
        auxiliaryBytes: set.size * 32,
        stackBytes: 48,
        peakAllocations: 1,
      };
    }

    case 'fnv1a': {
      const bytes = input.hashBytes!;
      let h = 0x811c9dc5;
      for (let i = 0; i < bytes.length; i++) {
        h ^= bytes[i];
        h = Math.imul(h, 0x01000193);
      }
      return { checksum: h >>> 0, auxiliaryBytes: 0, stackBytes: 32, peakAllocations: 0 };
    }

    case 'djb2': {
      const bytes = input.hashBytes!;
      let h = 5381;
      for (let i = 0; i < bytes.length; i++) {
        h = ((h << 5) + h + bytes[i]) | 0;
      }
      return { checksum: h >>> 0, auxiliaryBytes: 0, stackBytes: 32, peakAllocations: 0 };
    }

    case 'crc32': {
      const bytes = input.hashBytes!;
      let crc = 0xffffffff;
      for (let i = 0; i < bytes.length; i++) {
        crc = CRC32_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
      }
      return {
        checksum: (crc ^ 0xffffffff) >>> 0,
        auxiliaryBytes: CRC32_TABLE.byteLength,
        stackBytes: 32,
        peakAllocations: 0,
      };
    }

    case 'substr_naive': {
      const text = input.hashBytes!;
      const pat = input.patternBytes!;
      const n = text.length;
      const m = pat.length;
      let found = -1;
      for (let i = 0; i <= n - m; i++) {
        let j = 0;
        while (j < m && text[i + j] === pat[j]) j++;
        if (j === m) { found = i; break; }
      }
      return { checksum: found, auxiliaryBytes: 0, stackBytes: 48, peakAllocations: 0 };
    }

    case 'substr_kmp': {
      const text = input.hashBytes!;
      const pat = input.patternBytes!;
      const m = pat.length;
      const lps = new Int32Array(m);
      let len = 0;
      for (let i = 1; i < m; ) {
        if (pat[i] === pat[len]) lps[i++] = ++len;
        else if (len !== 0) len = lps[len - 1];
        else lps[i++] = 0;
      }
      let found = -1;
      let i = 0;
      let j = 0;
      while (i < text.length) {
        if (text[i] === pat[j]) {
          i++; j++;
          if (j === m) { found = i - j; break; }
        } else if (j !== 0) {
          j = lps[j - 1];
        } else {
          i++;
        }
      }
      return { checksum: found, auxiliaryBytes: lps.byteLength, stackBytes: 64, peakAllocations: 1 };
    }

    case 'dijkstra_array': {
      const side = input.graphSide!;
      const weights = input.graphWeights!;
      const walls = input.graphWalls!;
      const total = side * side;
      const dist = new Int32Array(total);
      const visited = new Uint8Array(total);
      dist.fill(0x3fffffff);
      dist[0] = 0;

      const dx = [1, -1, 0, 0];
      const dy = [0, 0, 1, -1];
      for (let step = 0; step < total; step++) {
        let u = -1;
        let best = 0x3fffffff;
        for (let i = 0; i < total; i++) {
          if (!visited[i] && dist[i] < best) { best = dist[i]; u = i; }
        }
        if (u === -1 || u === total - 1) break;
        visited[u] = 1;
        const ux = u % side;
        const uy = (u - ux) / side;
        for (let d = 0; d < 4; d++) {
          const nx = ux + dx[d];
          const ny = uy + dy[d];
          if (nx < 0 || ny < 0 || nx >= side || ny >= side) continue;
          const v = ny * side + nx;
          if (walls[v] || visited[v]) continue;
          const alt = dist[u] + weights[v];
          if (alt < dist[v]) dist[v] = alt;
        }
      }
      return {
        checksum: dist[total - 1],
        auxiliaryBytes: dist.byteLength + visited.byteLength,
        stackBytes: 128,
        peakAllocations: 2,
      };
    }

    case 'dijkstra_heap': {
      const side = input.graphSide!;
      const weights = input.graphWeights!;
      const walls = input.graphWalls!;
      const total = side * side;
      const dist = new Int32Array(total);
      dist.fill(0x3fffffff);
      dist[0] = 0;
      const heap = new MinHeap(total * 4);
      heap.push(0, 0);
      const dx = [1, -1, 0, 0];
      const dy = [0, 0, 1, -1];
      while (heap.len > 0) {
        const u = heap.pop();
        if (u === total - 1) break;
        const ux = u % side;
        const uy = (u - ux) / side;
        for (let d = 0; d < 4; d++) {
          const nx = ux + dx[d];
          const ny = uy + dy[d];
          if (nx < 0 || ny < 0 || nx >= side || ny >= side) continue;
          const v = ny * side + nx;
          if (walls[v]) continue;
          const alt = dist[u] + weights[v];
          if (alt < dist[v]) {
            dist[v] = alt;
            heap.push(v, alt);
          }
        }
      }
      return {
        checksum: dist[total - 1],
        auxiliaryBytes: dist.byteLength + heap.keys.byteLength + heap.priorities.byteLength,
        stackBytes: 160,
        peakAllocations: 3,
      };
    }

    case 'bfs_grid': {
      const side = input.graphSide!;
      const walls = input.graphWalls!;
      const total = side * side;
      const dist = new Int32Array(total);
      dist.fill(-1);
      dist[0] = 0;
      const queue = new Int32Array(total);
      let head = 0;
      let tail = 0;
      queue[tail++] = 0;
      const dx = [1, -1, 0, 0];
      const dy = [0, 0, 1, -1];
      while (head < tail) {
        const u = queue[head++];
        if (u === total - 1) break;
        const ux = u % side;
        const uy = (u - ux) / side;
        for (let d = 0; d < 4; d++) {
          const nx = ux + dx[d];
          const ny = uy + dy[d];
          if (nx < 0 || ny < 0 || nx >= side || ny >= side) continue;
          const v = ny * side + nx;
          if (walls[v] || dist[v] !== -1) continue;
          dist[v] = dist[u] + 1;
          queue[tail++] = v;
        }
      }
      return {
        checksum: dist[total - 1],
        auxiliaryBytes: dist.byteLength + queue.byteLength,
        stackBytes: 128,
        peakAllocations: 2,
      };
    }

    case 'astar_grid': {
      const side = input.graphSide!;
      const weights = input.graphWeights!;
      const walls = input.graphWalls!;
      const total = side * side;
      const gScore = new Int32Array(total);
      gScore.fill(0x3fffffff);
      gScore[0] = 0;
      const heap = new MinHeap(total * 4);
      const goalX = side - 1;
      const goalY = side - 1;
      heap.push(0, goalX + goalY);
      const dx = [1, -1, 0, 0];
      const dy = [0, 0, 1, -1];
      while (heap.len > 0) {
        const u = heap.pop();
        if (u === total - 1) break;
        const ux = u % side;
        const uy = (u - ux) / side;
        for (let d = 0; d < 4; d++) {
          const nx = ux + dx[d];
          const ny = uy + dy[d];
          if (nx < 0 || ny < 0 || nx >= side || ny >= side) continue;
          const v = ny * side + nx;
          if (walls[v]) continue;
          const tentative = gScore[u] + weights[v];
          if (tentative < gScore[v]) {
            gScore[v] = tentative;
            const h = Math.abs(goalX - nx) + Math.abs(goalY - ny);
            heap.push(v, tentative + h);
          }
        }
      }
      return {
        checksum: gScore[total - 1],
        auxiliaryBytes: gScore.byteLength + heap.keys.byteLength + heap.priorities.byteLength,
        stackBytes: 160,
        peakAllocations: 3,
      };
    }

    default:
      throw new Error(`Algorithme inconnu : ${algoId}`);
  }
}
