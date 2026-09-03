# Rapport de suivi — check-up général (2026-09-03)

Ce rapport fait suite aux quatre précédents (`RAPPORT-AVANTAGES.md`, `RAPPORT-LACUNES.md`, `RAPPORT-FEUILLE-DE-ROUTE.md`, `RAPPORT-USAGE-IDEAL.md`), écrits avant le commit `09f05e9` ("reorganisation, rename & general enhancements"). Méthode : relecture intégrale de `src/lib` dans son état actuel, point par point contre les 14 lacunes + remarque mineure de `RAPPORT-LACUNES.md` et contre la Phase 0 de la feuille de route.

## 1. Ce qui a été corrigé depuis le dernier rapport

- **Barrel de types complet** (lacune n°4, Phase 0). `src/lib/types/index.ts:43` fait maintenant `export * from './oas.js'`. `OpenAPIObject`, `ParameterObject`, `RequestBodyObject`, `ResponseObject`, `ReferenceObject`, `MediaTypeObject`, `HeaderObject`, `SecuritySchemeObject`... sont tous importables depuis `$lib`. C'était l'action la moins chère et la plus prioritaire de la feuille de route — faite.

- **Composant `<Response>`** (lacune n°5, Phase 3 anticipée). `src/lib/Operation/Response.svelte` existe et est exporté (`index.ts:5`). Il résout `content` via `evaluateNode` et expose `mediaTypeResolutions`, avec ses propres `getValue`/`setValue`/`getActiveContentType`/`setActiveContentType` en no-op (`Response.svelte:39-48`) — donc plus aucun partage involontaire avec `operation.request.body`. `src/routes/+page.svelte:131-138` utilise ce vrai composant, le détournement de `<RequestBody>` pour afficher une réponse (lacune n°3 du rapport avantages) a disparu. C'est un vrai comblement, pas un contournement.

- **Code mort supprimé** (lacune n°8, Phase 0). `tabs`/`activeTab`/`switchTab` ne sont plus dans `OperationContext.svelte.ts` — la classe est réduite à `request` et `prepare` (renommé depuis `execute`). Le choix a été tranché dans le sens du retrait, comme recommandé.

- **Message d'erreur explicite en cas de mauvais nesting** (Phase 0). `src/lib/contexts/mediaTypeContext.svelte.ts:10-18` enveloppe l'accès au contexte : un `console.error('MediaTypeContext must be set by a parent wrapper component: <Parameter/>, <RequestBody/> or <Response/>')` précède maintenant le throw. Ce n'est pas encore une erreur *récupérable* avant exécution (le throw brut subsiste derrière), mais le critère "un message explicite au premier rendu" de la feuille de route est atteint.

- **Vitrine (`src/routes/+page.svelte`) réécrite avec l'API réelle** (Phase 0). L'exemple utilise maintenant `Root`/`Operation`/`Parameter`/`RequestBody`/`MediaType`/`Response` correctement imbriqués, avec `bind:value={getValue, setValue}`. C'était "la première chose qu'un nouvel utilisateur du repo va lire" — ce n'est plus cassé.

- **Remarque mineure du rapport lacunes résolue** : le commentaire obsolète `// TODO: support urls` sur le prop `spec` de `<Root>` a disparu de `OpenApiRoot.svelte`.

## 2. Ce qui reste ouvert (vérifié verbatim dans le code actuel)

Toutes les lacunes structurelles majeures sont encore présentes, à l'identique ou quasi :

- **n°1 — Aucune exécution HTTP réelle.** `execute` a été renommé `prepare` mais le corps est inchangé : `OperationContext.svelte.ts:37-40` ne fait toujours qu'un `console.log`. Le commentaire `@todo -> validate request -> serialize request -> return serialized request` juste au-dessus confirme que c'est identifié, pas traité.
- **n°2 — Résolution des `$ref` imbriquées non supportée.** `resolveObject.ts:56-59`, même JSDoc verbatim : "This will NOT resolve inner `$ref`s". `evaluateNodeCore` ne suit toujours que la tête d'un nœud.
- **n°3 — `evaluateNode`/`Registry` non exportés publiquement.** `src/lib/index.ts` n'exporte toujours que les composants et les types — rien de `src/lib/resolution/`.
- **n°7 — Paramètres à `content` non gérés**, avec une régression de visibilité : l'ancien `console.warn('TODO: support content')` a disparu (`Parameter.svelte` ne référence même plus `content` du tout). Le cas est maintenant silencieusement ignoré plutôt que signalé — moins bon pour le diagnostic, à fonctionnalité égale.
- **n°9 — Sécurité.** Toujours zéro ligne de code dans `src/lib` en rapport avec `securitySchemes`/`security`.
- **n°10 — Pas de sérialisation `style`/`explode`.** Toujours des `Record<string, string>` scalaires.
- **n°11 — `Registry#fetchRef` non implémenté.** `Registry.ts:98-104`, identique verbatim (`console.error('TODO: Missing implementation...')`).
- **n°12 — `PathItemObject.$ref` jamais résolu.** `SpecContext#getOperations` (`SpecContext.svelte.ts:27-46`) itère toujours directement sur les méthodes HTTP sans vérifier ce `$ref`.
- **n°13 — Détection de cycle toujours absente.** `resolveObject.ts:118`, commentaire `// TODO: cycle detection instead of depth - 1` identique. Le statut `'circular'` existe toujours dans le type mais n'est produit nulle part dans le code (confirmé par recherche : seule son entrée dans `resolutionType`/le type union le mentionne).
- **n°14 — Pas de validation de la spec chargée.** `Registry.ts:37`, commentaire `// fixme: need validation` identique.
- **Toujours aucun test.** Aucun fichier `*.test.*`/`*.spec.*`, aucune dépendance Vitest dans `package.json`. C'était le premier chantier transversal recommandé (Phase 6, "à démarrer dès la Phase 0") — pas commencé.
- **Toujours aucun README dans `src/lib`.**
- **n°6 — partiellement adressé seulement.** Le cas `<Response>` ne partage plus le state (voir §1), mais `<RequestBody>`/`<MediaType>` continuent de lire/écrire le même emplacement unique `operation.request.body.{value,mediaType}` (`RequestBody.svelte:40-44`, `MediaType.svelte:35-40`) — deux usages interactifs simultanés d'une opération resteraient en conflit si ce cas se présentait un jour.

## 3. Point nouveau relevé (mineur)

`ParameterObject.in` accepte désormais `'query' | 'querystring' | 'header' | 'path' | 'cookie'` (`types/oas.ts:80`) — `'querystring'` est une extension au-delà des quatre valeurs standard de l'OAS. Si c'est un choix délibéré (représenter la query string brute comme un pseudo-paramètre), ça mérite une ligne de doc quelque part : un futur composant `<Header>` devra probablement traiter les mêmes valeurs `in` qu'un paramètre (l'OAS traite les headers comme des paramètres sans `name`/`in`), et une valeur non standard qui traîne sans explication est le genre de détail qui complique ce genre de composant plus tard.

## 4. Bilan — pertinence de la lib et de l'architecture

**L'architecture de fond n'a pas bougé, et c'est une bonne nouvelle : ce commit est un vrai passage "Phase 0" et non une refonte.** Séparation logique/présentation par *snippets*, contextes cloisonnés par responsabilité, unions discriminées `ResolutionResult` — tout ce qui faisait la valeur du design initial (`RAPPORT-AVANTAGES.md`) est intact, et la vitrine corrigée prouve maintenant que ça fonctionne bout en bout sans contournement pour les paramètres, le corps de requête et, désormais, les réponses.

**Le taux d'avancement reste concentré sur les items les moins chers.** Sur la liste de la feuille de route, la quasi-totalité des points cochés ci-dessus appartenaient à la Phase 0 (contrat public, vitrine, nettoyage). Aucun item des Phases 1 (résolution récursive) ou 2 (exécution réelle) n'a été touché — ce sont pourtant les deux piliers qui donnent son nom et sa proposition de valeur à la librairie ("gérer la résolution des références" et le "try it out"). Concrètement : on peut aujourd'hui construire une UI Swagger-like complète en lecture, mais pas encore afficher un modèle de données imbriqué au-delà d'un niveau, ni envoyer une requête sans réimplémenter soi-même toute la construction HTTP — exactement comme il y a un cycle de rapports.

**Verdict.** Comme *toolkit headless de rendu/état* pour une spec OpenAPI à plat (un seul niveau de `$ref`), la librairie est déjà solide, agréable à utiliser et honnête sur ses limites (chaque échec de résolution est typé, pas avalé). Comme *librairie de résolution OpenAPI et d'exécution de requêtes* — ce que son README/positionnement annonce implicitement — elle reste au stade prototype sur ses deux fonctionnalités phares. La pertinence du projet n'est pas en cause ; ce qui manque pour qu'elle devienne utilisable en dehors de ce dépôt de démonstration, c'est de sortir la résolution récursive et l'exécution de requêtes du statut de stub. Recommandation inchangée par rapport à la feuille de route : Phase 1 (résolution récursive + vraie détection de cycle, en remplaçant le compteur `maxFollow`) est le prochain chantier à plus fort effet de levier, et Vitest devrait être branché sur `evaluateNodeCore`/`Registry` *avant* de les toucher, puisque cette logique n'a pas changé une seule ligne pendant que tout son pourtour se réorganisait.
