export interface ProjectImageAsset {
  id: string;
  src: string;
  title: string;
  caption: string;
  alt: string;
  aspect: '16:9' | '4:3';
}

export const PROJECT_IMAGES: Record<'hero' | 'cpu' | 'cli' | 'memory', ProjectImageAsset> = {
  hero: {
    id: 'hero',
    src: '/src/assets/images/rustspeed_hero_lab_1798451389624.jpg',
    title: 'Poste de mesure et chronométrie',
    caption: 'Banc d’essai sobre dédié au profilage reproductible et à la lecture directe des latences.',
    alt: 'Poste d’ingénierie système avec écran affichant des barres de benchmark et chronomètre mécanique sur bureau en béton clair',
    aspect: '16:9',
  },
  cpu: {
    id: 'cpu',
    src: '/src/assets/images/rustspeed_cpu_macro_1798451390267.jpg',
    title: 'Matériel et dissipation thermique',
    caption: 'Les tests avec chauffe (warmup) limitent le bruit lié aux fréquences turbo et aux caches froids.',
    alt: 'Vue macro d’ailettes de dissipateur en aluminium graphite et de pistes en cuivre sur carte processeur',
    aspect: '4:3',
  },
  cli: {
    id: 'cli',
    src: '/src/assets/images/rustspeed_cli_desk_1798451390277.jpg',
    title: 'Workflow terminal et scripts CLI',
    caption: 'Exécution autonome via Node.js pour intégrer les campagnes de mesure dans vos scripts ou CI.',
    alt: 'Clavier mécanique compact gris anthracite avec touche Échap orange rouille et carnet d’ingénierie sur surface en pierre claire',
    aspect: '4:3',
  },
  memory: {
    id: 'memory',
    src: '/src/assets/images/rustspeed_memory_grid_1798451390641.jpg',
    title: 'Hiérarchie mémoire L1 / L2 / L3 / RAM',
    caption: 'Modélisation des buffers auxiliaires et de l’impact de la localité mémoire sur les temps réels.',
    alt: 'Illustration isométrique technique de strates mémoire empilées en céramique claire, ardoise, graphite et aluminium anodisé orange rouille',
    aspect: '4:3',
  },
};
