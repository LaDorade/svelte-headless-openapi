# Feuille de route — vers une librairie solide

Ce rapport fait suite à `RAPPORT-AVANTAGES.md` et `RAPPORT-LACUNES.md`. Objectif ici : proposer un ordre d'attaque, pas juste une liste de manques. Le principe directeur est simple : **stabiliser le contrat public avant d'empiler des fonctionnalités** — sinon chaque nouvelle feature s'appuie sur une API qui va encore bouger, et le coût de correction augmente avec le temps plutôt que de diminuer.

Six phases, dans l'ordre où je les enchaînerais. Chaque phase est utilisable indépendamment (rien n'empêche de livrer une version intermédiaire après la phase 1 ou 2), mais l'ordre entre elles a une raison d'être expliquée à chaque fois.

---

## Phase 0 — Stabiliser le contrat public
**Pourquoi en premier :** c'est la phase la moins coûteuse et celle qui a le plus d'effet de levier — tout ce qui vient après (composants, docs, tests) s'appuie sur ce contrat. Le corriger plus tard veut dire re-toucher tous les consommateurs déjà écrits.

- **Exporter `types/oas.ts` depuis `types/index.ts`.** `OpenAPIObject`, `ParameterObject`, `RequestBodyObject`, `ResponseObject`, `ReferenceObject`, `MediaTypeObject`, `HeaderObject`, `SecuritySchemeObject`... doivent être importables par leur nom depuis `$lib`. C'est un simple `export * from './oas.js'` à ajouter — coût quasi nul, gain immédiat sur toute la DX TypeScript.
- **Vérifier que `svelte-package` génère des `.d.ts` propres.** Lancer `npm run prepack` et inspecter `dist/*.d.ts` : chercher les références à des types non exportés (`private name`). C'est le test qui aurait dû exister avant même d'écrire la page de démo.
- **Supprimer le code mort de `OperationContext`** (`tabs`, `activeTab`, `switchTab`) ou l'exposer réellement via les render-props de `<Operation>`. Dans les deux cas, trancher : soit c'est une fonctionnalité prévue (l'exposer), soit un reste (le retirer). Le laisser en l'état est la pire option — ça laisse croire à une fonctionnalité qui n'existe pas côté consommateur.
- **Documenter — ou mieux, garder — l'ordre d'imbrication des contexts.** Aujourd'hui, `<MediaType>` sans `<RequestBody>` parent plante avec un `TypeError` brut (`Cannot read properties of undefined`), pas un message utile. Deux options, pas exclusives : (a) un check en tête de composant qui lève une erreur explicite (`"<MediaType> doit être utilisé à l'intérieur de <RequestBody>"`), (b) un README dans `src/lib` qui pose noir sur blanc le graphe de nesting attendu.
- **Fixer l'exemple d'import dans la vitrine.** Remplacer `src/routes/+page.svelte` (actuellement cassé, import relatif obsolète) par un exemple minimal correct utilisant l'API publique réelle. C'est la première chose qu'un nouvel utilisateur du repo va lire.

*Effort estimé : petit (quelques heures à 1-2 jours). Aucune dépendance.*

---

## Phase 1 — Compléter la promesse "résolution"
**Pourquoi ensuite :** c'est la fonctionnalité qui donne son nom à la librairie ("gérer la résolution des objets/références"). Tant qu'elle s'arrête à un niveau, aucun affichage de modèle de données complexe (le "Models" de Swagger UI) n'est possible, et ça limite ce que les phases suivantes peuvent réellement démontrer.

- **Résolution récursive des `$ref` imbriquées** (`properties`, `items`, `allOf`/`anyOf`/`oneOf`, `additionalProperties`). Actuellement `evaluateNode` ne suit que la tête d'un nœud — c'est documenté comme volontaire dans le code, donc c'est un choix à révisiter consciemment, pas juste un oubli.
- **Détection de cycle réelle**, en remplacement du simple compteur `maxFollow`. Garder une trace des URI déjà visités dans la chaîne de résolution en cours (un `Set<string>` transmis en profondeur) plutôt qu'une limite arbitraire — ça permet de renvoyer un statut `circular` fiable au lieu de couper une résolution légitime profonde ou de rater un cycle court.
- **Décider d'une politique de profondeur par défaut cohérente** entre les usages internes (`Root`/`Operation` utilisent `maxFollow: 1`, `OperationContext` utilise `5` pour les paramètres) — ces valeurs divergentes sans explication sont un signe que le sujet n'a jamais été tranché explicitement.
- **Exposer un point d'entrée de résolution générique et public**, du type `resolveSchema(registry, schema, baseUri)` qui, contrairement à `evaluateNode`, descend récursivement dans un schéma entier. C'est ce qui manque le plus concrètement — sans lui, personne ne peut construire un vrai "Model viewer" sans dupliquer la logique de résolution en dehors de la librairie (ce qu'a dû faire `SchemaView.svelte` en se contentant d'un rendu "best effort" d'un seul niveau).

*Effort estimé : moyen (quelques jours). Dépend de la phase 0 (le nouveau point d'entrée doit être exporté proprement dès le départ).*

---

## Phase 2 — Compléter la promesse "tryitout"
**Pourquoi à ce stade :** c'est l'autre pilier annoncé de la librairie, et il est aujourd'hui un pur stub (`console.log`). Contrairement à la résolution, il n'y a pas de dépendance technique forte avec la phase 1 — mais avoir un modèle de schéma résolu (phase 1) rend l'exécution plus utile (validation, sérialisation correcte des paramètres selon leur schéma).

- **Un vrai client d'exécution**, même minimal : construire l'URL (path + query), les headers, le body, faire le `fetch`, retourner statut/headers/corps/durée. `src/routes/swagger/execute.ts` peut servir de base de départ directe — c'est exactement ce périmètre.
- **Sérialisation des paramètres conforme à `style`/`explode`** (`form`, `spaceDelimited`, `pipeDelimited`, `deepObject`) au lieu du `Record<string,string>` scalaire actuel. Sans ça, un tableau ou un objet en query param reste impossible à envoyer correctement.
- **Support des paramètres à `content`** (actuellement juste un `console.warn('TODO: support content')` côté init des valeurs par défaut, et aucun rendu prévu côté `<Parameter>`).
- **Décider où vit la responsabilité de "servers"** (sélection du serveur de base, variables de template `{protocol}`, etc.) — actuellement entièrement absent, chaque consommateur doit la réinventer (fait à la main dans `+page.svelte`).

*Effort estimé : moyen à grand selon le niveau de conformité OAS visé (form/style/explode complet, c'est du travail). Possible de livrer une v1 minimale rapidement (juste query+path+header+body simples) puis itérer.*

---

## Phase 3 — Combler les composants manquants
**Pourquoi après les phases 1-2 :** ces composants n'ont de sens que si la résolution profonde (phase 1) existe déjà — sinon un `<Response>` aurait la même limite qu'aujourd'hui (contenu non résolu au-delà d'un niveau).

- **`<Response>`** : résout `description`, `headers`, `content`, `links` d'une réponse, sans le détournement actuel via `<RequestBody>` (qui fonctionne mais est sémantiquement trompeur et partage un state qu'il ne devrait pas partager — cf. lacune n°6).
- **`<Header>`** : résout un `HeaderObject | ReferenceObject`, avec ou sans `schema`/`content` selon les mêmes règles qu'un `Parameter` (le spec OAS traite les headers comme des paramètres sans `name`/`in`).
- Vérifier au passage qu'aucun autre composant ne partage involontairement du state entre usages multiples simultanés (le problème identifié pour `RequestBody`/`MediaType`, lacune n°6) — probablement en donnant à `FieldContext` un identifiant de "slot" plutôt qu'un unique emplacement fixe (`request.body.value`).

*Effort estimé : moyen. Dépend fortement de la phase 1.*

---

## Phase 4 — Robustesse du Registry
**Pourquoi pas plus tôt :** ce sont des cas limites (specs multi-fichiers, specs mal formées, `pathItem.$ref`) qui n'affectent pas la démo actuelle (spec mono-fichier, sans référence externe). Utile pour une v1 "solide", mais ne bloque aucune des phases précédentes.

- **Implémenter `Registry#fetchRef`** (actuellement `console.error('TODO...')` systématique) — au minimum le cas HTTP/HTTPS, avec gestion d'erreur réseau propre.
- **Résoudre `PathItemObject.$ref`** dans `SpecStore#getOperations`, aujourd'hui totalement ignoré.
- **Validation de la spec chargée**, même légère (vérifier `openapi`, `info`, `paths` présents et bien formés) avant de caster en `OpenAPIObject` — le commentaire `// fixme: need validation` déjà présent dans le code source indique que c'est un choix conscient et non traité, pas un oubli.

*Effort estimé : moyen. Indépendant des phases 1-3, peut être fait en parallèle par une autre personne.*

---

## Phase 5 — Sécurité (securitySchemes)
**Pourquoi en dernier des fonctionnalités :** c'est la seule brique totalement absente aujourd'hui (zéro ligne de code dans `src/lib` en rapport avec la sécurité), et l'usage réel montre que la majorité des specs testées sans auth stricte (comme la démo JSONPlaceholder) fonctionnent très bien sans. Utile pour la complétude, pas bloquant pour la valeur de la librairie.

- Exposer les `securitySchemes` résolus par opération (quelles opérations nécessitent quel schéma, avec quels scopes pour OAuth2).
- Fournir un state/contexte pour stocker les identifiants saisis par l'utilisateur (jeton bearer, clé API, identifiants OAuth2) et les rendre disponibles à l'exécution (phase 2) — sans imposer d'UI, en cohérence avec l'esprit headless.

*Effort estimé : grand si on vise tous les types (`http`, `oauth2` avec ses 5 flows, `openIdConnect`) — envisager de livrer d'abord `http`/`apiKey` (les plus courants), OAuth2 ensuite.*

---

## Phase 6 — Qualité : tests et documentation
**Pourquoi transversal plutôt qu'"à la fin" :** actuellement `src/lib` n'a **aucun test** (`find` ne remonte aucun fichier `*.test.*`/`*.spec.*`, aucune dépendance de test dans `package.json`). Attendre la fin de toutes les phases pour commencer à tester, c'est garantir des régressions à chaque phase précédente. À démarrer dès la phase 0, pas après la phase 5.

- **Mettre en place Vitest** (déjà l'outil standard de l'écosystème SvelteKit/`sv create`) et écrire des tests sur `evaluateNode`/`Registry` en priorité — c'est la logique la plus pure (pas de DOM), la plus facile à tester, et la plus critique.
- **Un test de non-régression sur la génération `.d.ts`** (lié à la phase 0) pour éviter qu'un type non exporté ne re-fuite dans une signature publique.
- **Un README dans `src/lib`** qui documente : le graphe de nesting des contexts, la sémantique exacte de `ResolutionResult` (que veut dire chaque statut), et un exemple minimal par composant.
- **Garder `src/routes/swagger`** (ou une version simplifiée) comme test d'intégration vivant : c'est aujourd'hui le seul endroit qui exerce réellement toute la surface de l'API en conditions proches du réel.

*Effort estimé : à étaler sur toute la durée du projet plutôt qu'en bloc.*

---

## Résumé — ordre et dépendances

| Phase | Contenu | Bloque / débloque |
|---|---|---|
| 0 | Contrat public (types, exports, erreurs de nesting, vitrine) | Prérequis de tout le reste |
| 1 | Résolution récursive des `$ref` | Prérequis de la phase 3 |
| 2 | Exécution réelle des requêtes | Indépendant de 1 et 3 |
| 3 | Composants `<Response>`/`<Header>` | Dépend de 1 |
| 4 | Robustesse Registry (fetchRef, pathItem $ref, validation) | Indépendant, parallélisable |
| 5 | Sécurité | Peut suivre 2 (a besoin du state d'exécution) |
| 6 | Tests + doc | Transversal, à démarrer dès la phase 0 |

Si je devais ne garder que trois actions pour la prochaine itération courte : **exporter `oas.ts` (phase 0), rendre `evaluateNode` récursif ou ajouter un point d'entrée récursif dédié (phase 1), et brancher Vitest sur le module de résolution (phase 6)**. Ces trois-là, à eux seuls, transforment la librairie d'un prototype architectural en une base sur laquelle il devient raisonnable de construire sereinement.
