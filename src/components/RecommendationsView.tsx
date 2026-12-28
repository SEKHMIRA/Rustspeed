import { Download } from 'lucide-react';
import { PROJECT_DATE_LABEL } from '../engine/algorithms';
import { triggerFileDownload } from '../engine/reports';

const RECOMMENDATIONS_SECTIONS = [
  {
    num: '01',
    title: 'Toujours chauffer avant de chronométrer',
    body: 'Les moteurs JIT (V8, SpiderMonkey) compilent d’abord le code en bytecode puis optimisent les chemins chauds après quelques appels. Sans passes de chauffe (warmup), la première itération inclut la compilation et fausse la moyenne.',
  },
  {
    num: '02',
    title: 'Privilégier la médiane et p95 à la moyenne',
    body: 'Un passage ponctuel du ramasse-miettes ou un changement de fréquence CPU suffit à faire doubler la moyenne. La médiane traduit le comportement typique tandis que p95 expose les ralentissements subis par les utilisateurs.',
  },
  {
    num: '03',
    title: 'Surveiller le coefficient de variation (CV %)',
    body: 'En dessous de 8 %, une série de mesures est généralement répétable. Au-delà de 15 %, fermez les onglets gourmands, augmentez le nombre d’itérations ou réduisez le bruit d’arrière-plan avant de conclure.',
  },
  {
    num: '04',
    title: 'Tester plusieurs distributions de données',
    body: 'Un algorithme excellent sur des entrées aléatoires peut s’effondrer sur des tableaux inversés ou saturés de doublons. Répétez systématiquement les essais sur les quatre distributions proposées.',
  },
  {
    num: '05',
    title: 'Mettre le temps en regard de la mémoire',
    body: 'Une table de hachage (Set) accélère fortement les recherches mais consomme plusieurs fois la taille des données brutes. Évaluez toujours le coût des tampons auxiliaires (O(n) vs O(1)) sur vos cibles mémoire.',
  },
  {
    num: '06',
    title: 'Reproduire les campagnes critiques via la CLI',
    body: 'Un navigateur applique des limites de précision et d’isolation sur les API mémoire. Pour valider une optimisation avant une mise en production, rejouez la commande exacte fournie dans le rapport avec node cli/rustspeed.mjs.',
  },
];

const REPO_GUIDE_MD = `# Guide de recommandations — RustSpeed

Date de rédaction : ${PROJECT_DATE_LABEL}

${RECOMMENDATIONS_SECTIONS.map((s) => `## ${s.num}. ${s.title}\n\n${s.body}`).join('\n\n')}

## Protocole rapide avant publication d’un chiffre

1. Conserver la graine déterministe (\`20261221\`) pour comparer à jeu de données constant.
2. Vérifier que la somme de contrôle (checksum) est identique entre tous les algorithmes testés.
3. Archiver le rapport Markdown ou JSON généré avec la configuration matérielle (OS, nombre de cœurs, version Node.js).
4. Mentionner explicitement quand une valeur mémoire provient d’allocations instrumentées plutôt que du tas V8.
`;

export function RecommendationsView() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#525B66]">
            <span>{PROJECT_DATE_LABEL}</span>
            <span aria-hidden="true" className="mx-2 text-[#B8C0CC]">·</span>
            <span>RECOMMENDATIONS.md</span>
          </p>
          <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-[#121519]">
            Guide de recommandations
          </h1>
          <p className="text-sm text-[#525B66] mt-1">
            Méthodologie pratique pour éviter les biais de mesure et expliquer vos résultats de façon rigoureuse.
          </p>
        </div>

        <button
          onClick={() =>
            triggerFileDownload(
              REPO_GUIDE_MD,
              'RECOMMENDATIONS.md',
              'text/markdown;charset=utf-8'
            )
          }
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-[#121519] bg-[#FFFFFF] hover:bg-[#F6F7F8] border border-[#DFE3E8] rounded-lg whitespace-nowrap shrink-0"
        >
          <Download className="w-3.5 h-3.5" />
          Télécharger RECOMMENDATIONS.md
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {RECOMMENDATIONS_SECTIONS.map((s) => (
          <article
            key={s.num}
            className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-2"
          >
            <p className="font-mono text-xs text-[#C2410C] tabular-nums">{s.num}.</p>
            <h2 className="font-display text-base font-semibold text-[#121519]">{s.title}</h2>
            <p className="text-sm leading-relaxed text-[#525B66]">{s.body}</p>
          </article>
        ))}
      </div>

      <section className="bg-[#FFFFFF] border border-[#DFE3E8] rounded-xl p-6 space-y-4">
        <h2 className="font-display text-lg font-semibold text-[#121519]">
          Structure du dépôt
        </h2>
        <pre className="p-4 rounded-lg bg-[#F6F7F8] border border-[#DFE3E8] font-mono text-xs text-[#121519] leading-relaxed overflow-x-auto">
{`rustspeed/
├── cli/rustspeed.mjs           # Script autonome Node.js (table, JSON, Markdown)
├── src/engine/algorithms.ts    # Implémentations déterministes (tri, recherche, hachage, graphes)
├── src/engine/runner.ts        # Warmup, lots adaptatifs, stats p95/p99 et suivi mémoire
├── src/engine/reports.ts       # Export Markdown / CSV / JSON et campagnes de référence
├── src/assets/images/          # Visuels haute résolution inclus dans la doc
├── README.md                   # Présentation et démarrage rapide (21 décembre 2026)
└── RECOMMENDATIONS.md          # Guide méthodologique pour les contributeurs`}
        </pre>
      </section>
    </div>
  );
}
