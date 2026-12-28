# Guide de recommandations — RustSpeed

Date de rédaction : **lundi 21 décembre 2026**

Ce document résume les règles pratiques à suivre pour produire des mesures fiables, éviter les erreurs classiques d’interprétation et expliquer clairement vos résultats à d’autres développeurs.

---

## 1. Toujours inclure une phase de chauffe (warmup)

Sur un moteur à compilation JIT (V8 dans Chromium et Node.js, SpiderMonkey, JavaScriptCore), les premières exécutions sont interprétées avant que les chemins chauds ne soient optimisés. Mesurer dès la première itération gonfle artificiellement le temps d’exécution.

**Recommandation** : conserver au moins `3` à `5` passes de chauffe avant de démarrer l’horloge.

## 2. Lire la médiane et p95 avant la moyenne

Une seule pause du ramasse-miettes ou une tâche système en arrière-plan peut déformer fortement la moyenne arithmétique.

- **Médiane** : reflète la latence typique.
- **p95 / p99** : met en évidence les pics ponctuels qui pénalisent l’expérience réelle.
- **Écart-type et CV %** : sous `8 %`, la mesure est stable ; au-delà de `15 %`, la série doit être refaite dans un environnement plus calme.

## 3. Tester plusieurs profils de données

Comparer deux algorithmes uniquement sur un tableau aléatoire uniforme peut masquer une faiblesse critique en production :

- `random` : cas moyen théorique.
- `nearly_sorted` : proche de journaux horodatés ou de listes maintenues à jour.
- `reversed` : pire cas classique pour les tris naïfs.
- `duplicates` : met à l’épreuve les stratégies de partitionnement.

## 4. Ne jamais analyser le temps sans la mémoire

Un gain de vitesse obtenu via une structure auxiliaire lourde n’est pas toujours souhaitable :

- `MergeSort` stabilise le temps en `O(n log n)` mais alloue un tampon supplémentaire de taille `n`.
- `QuickSort` (médiane de 3) et `HeapSort` limitent la pression mémoire.
- Une table de hachage (`Set`) rend la recherche quasi constante en `O(1)` au prix d’une empreinte nettement supérieure à celle d’un tableau trié.

Sur les navigateurs qui n’exposent pas `performance.memory`, RustSpeed affiche explicitement que les chiffres proviennent des allocations typées instrumentées plutôt que d’un relevé direct du tas.

## 5. Vérifier la somme de contrôle (checksum)

Chaque algorithme retourne un checksum calculé sur le résultat final. Avant d’annoncer qu’une implémentation est plus rapide, vérifiez que son checksum correspond exactement à celui des autres algorithmes de la même suite : une optimisation qui produit un résultat différent n’est pas valide.

## 6. Reproduire via la CLI avant toute conclusion

Pour réduire le bruit lié aux onglets du navigateur, rejouez les mesures importantes depuis un terminal avec la commande exacte incluse dans chaque rapport :

```bash
node cli/rustspeed.mjs bench --suite sort --size 20000 --dist random --warmup 5 --iters 30 --format md --output rapport.md
```

Consignez systématiquement le contexte matériel (système, architecture CPU, nombre de cœurs, version de Node.js) avec vos résultats.

---

## Checklist rapide avant partage sur GitHub

1. Lancer au moins deux distributions différentes sur la même taille `N`.
2. Vérifier que le `CV %` reste modéré (`< 10 %`).
3. Joindre le rapport Markdown ou JSON généré.
4. Documenter la date, le matériel et les compromis temps/mémoire observés.
