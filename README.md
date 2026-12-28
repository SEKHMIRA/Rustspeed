# RustSpeed

Outil de benchmarking algorithmique conçu pour mesurer le temps d’exécution, comparer plusieurs implémentations à jeu de données constant, suivre l’empreinte mémoire et exporter des rapports exploitables depuis une interface web ou un terminal.

Date de publication initiale : **lundi 21 décembre 2026**

![Poste de mesure RustSpeed](src/assets/images/rustspeed_hero_lab_1798451389624.jpg)

## Objectifs du projet

- **Mesure du temps d’exécution** : passes de chauffe (warmup), regroupement adaptatif lorsque la durée unitaire passe sous la milliseconde, calcul de la médiane, moyenne, min, max, p95, p99, écart-type et coefficient de variation (`CV %`).
- **Comparaison multi-algorithmes** : suites déterministes de tri, recherche, hachage / recherche texte et plus courts chemins sur grille pondérée, avec somme de contrôle pour vérifier l’équivalence des sorties.
- **Analyse mémoire** : séparation claire entre données d’entrée, tampons auxiliaires alloués, pile estimée et delta de heap JS (`performance.memory` dans le navigateur ou `process.memoryUsage()` côté Node.js).
- **Rapports exportables** : historique local persistant, édition de notes de contexte, export Markdown, CSV, JSON et mise en page imprimable.
- **Interface CLI** : terminal intégré à l’application web et script autonome `cli/rustspeed.mjs` utilisable sans dépendance externe.

## Aperçu visuel

| Matériel et chauffe | Hiérarchie mémoire | Workflow CLI |
| :---: | :---: | :---: |
| ![Dissipateur et carte processeur](src/assets/images/rustspeed_cpu_macro_1798451390267.jpg) | ![Strates mémoire L1 L2 L3 RAM](src/assets/images/rustspeed_memory_grid_1798451390641.jpg) | ![Clavier et carnet de mesure](src/assets/images/rustspeed_cli_desk_1798451390277.jpg) |

## Suites disponibles

| Suite | Algorithmes inclus | Paramètres |
| --- | --- | --- |
| `sort` | QuickSort (médiane de 3), MergeSort (bottom-up), HeapSort, TimSort (natif), InsertionSort | Taille `2 000` à `50 000`, 4 distributions |
| `search` | Recherche linéaire, binaire, JumpSearch, InterpolationSearch, Set | `5 000` à `100 000` entrées, lot de 400 requêtes |
| `hash` | FNV-1a 32-bit, DJB2, CRC32 (table), recherche naïve, KMP | `10 000` à `150 000` octets ASCII |
| `graph` | Dijkstra (tableau), Dijkstra (tas binaire), BFS, A* (Manhattan) | Grille connexe `225` à `1 600` sommets |

## Installation et exécution

```bash
npm install
npm run dev
```

Pour construire la version de production :

```bash
npm run build
```

## Utilisation CLI (Node.js)

Le script `cli/rustspeed.mjs` fonctionne directement avec Node.js 18+ sans installer de paquet additionnel :

```bash
# Lister les algorithmes disponibles
node cli/rustspeed.mjs list

# Lancer une campagne sur tableau inversé
node cli/rustspeed.mjs bench --suite sort --size 20000 --dist reversed --iters 25

# Exporter un rapport Markdown
node cli/rustspeed.mjs bench --suite sort --algos quicksort,mergesort,heapsort --format md --output rapport.md
```

## Structure du dépôt

```text
├── cli/
│   └── rustspeed.mjs              # Banc CLI autonome Node.js
├── src/
│   ├── assets/images/             # Visuels et schémas techniques du projet
│   ├── components/                # Vues web (aperçu, benchmarks, comparaison, mémoire, rapports, CLI)
│   ├── data/assets.ts             # Registre des visuels
│   ├── engine/
│   │   ├── algorithms.ts          # Implémentations déterministes et générateur PRNG (graine fixe)
│   │   ├── reports.ts             # Formatage Markdown/CSV et sessions de référence initiales
│   │   └── runner.ts              # Exécuteur statistique avec warmup et suivi mémoire
│   ├── types/bench.ts             # Contrats TypeScript partagés
│   ├── App.tsx                    # Navigation latérale et persistance locale
│   └── index.css                  # Jetons Tailwind v4 et règles d’impression
├── README.md                      # Documentation principale
└── RECOMMENDATIONS.md             # Guide méthodologique de benchmarking
```

## Méthodologie

Consultez [RECOMMENDATIONS.md](./RECOMMENDATIONS.md) avant d’interpréter ou de partager des résultats de performance.
