# Cahier des charges — `svelte-headless-openapi`

Ce document synthétise les quatre rapports précédents (`RAPPORT-AVANTAGES.md`, `RAPPORT-LACUNES.md`, `RAPPORT-FEUILLE-DE-ROUTE.md`, `RAPPORT-USAGE-IDEAL.md`), le suivi (`RAPPORT-SUIVI.md`) et les décisions prises en discussion depuis, sous forme d'exigences actionables. Chaque exigence est identifiée (RF pour fonctionnelle, RNF pour non-fonctionnelle) et marquée **✅ satisfaite** / **❌ à faire**, avec la référence code quand elle existe. Ce n'est pas un audit figé : à mettre à jour à chaque changement d'API publique.

## 1. Objectif du projet

Fournir une librairie **headless** Svelte 5 qui porte tout le travail pénible et non-visuel d'une spec OpenAPI 3.x — résolution de `$ref`, gestion d'état de formulaire "try it out", (à terme) sérialisation et exécution HTTP — sans jamais imposer de rendu. La proposition de valeur n'existe que si un consommateur peut implémenter le même rendu en Svelte, React ou vanilla JS avec exactement la même donnée exposée, sans jamais lire le HTML généré par la lib.

## 2. Principe directeur (non négociable)

Chaque décision d'API qui hésite entre deux options doit trancher en faveur de celle qui laisse le plus de contrôle au consommateur sur le rendu, quitte à être plus verbeuse. C'est le seul critère qui différencie ce projet de Swagger UI/Redoc/Scalar.

## 3. Glossaire rapide

- **Registry** : cache + résolveur de documents/pointeurs JSON, tient l'état de chargement de la spec.
- **`ResolutionResult`** : union discriminée (`inline`/`resolved`/`maxDepth`/`unresolved`/`circular`/`skipped`, chacun avec `ok: boolean`) qui remplace un `try/catch` pour toute résolution de `$ref`.
- **Nœud** : tout objet OAS potentiellement exprimé sous forme de `$ref` (Parameter, RequestBody, Response, MediaType, Header, Schema...).

## 4. Périmètre fonctionnel et exigences

### 4.1 Noyau de résolution

| # | Exigence | État |
|---|---|---|
| RF-01 | Charger une spec OpenAPI 3.x depuis un objet JS ou une URL | ✅ `Registry#initialize`, `OpenApiRoot.svelte` |
| RF-02 | Résoudre un `$ref` interne (`#/...`) avec un statut explicite plutôt qu'un throw avalé | ✅ `evaluateNodeCore` / `ResolutionResult` |
| RF-03 | Résoudre un `$ref` externe (autre document/URL) | ❌ `Registry#fetchRef` non implémenté (`Registry.ts:98-104`) |
| RF-04 | Détecter un cycle de `$ref` réel (pas une limite de profondeur arbitraire) et renvoyer le statut `circular` | ❌ TODO explicite dans le code ; le statut `circular` n'est jamais produit |
| RF-05 | Résoudre un schéma imbriqué (`properties`/`items`/`allOf`/`anyOf`/`oneOf`) avec **contrôle explicite du dev sur la profondeur/stratégie** (décision prise : approche *lazy*, pas un arbre calculé d'un coup) | ❌ à faire — voir §8 Phase 1 |
| RF-06 | Exposer publiquement (`$lib`) le noyau de résolution pour un usage hors rendu (validation, build de requête, tests, CLI) | ✅ `Registry`, `evaluateNodeCore`, `resolveMediaTypes`, `resolveExamples`, `resolveOperationParts` exportés |
| RF-07 | Valider structurellement la spec chargée (`openapi`/`info`/`paths` présents) avant de l'exposer, erreur claire sinon | ❌ `// fixme: need validation` (`Registry.ts:37`) |
| RF-08 | Résoudre `PathItemObject.$ref` au niveau des chemins | ❌ jamais traité (`SpecContext.svelte.ts:27-46`) |

### 4.2 Composants de rendu headless

| # | Exigence | État |
|---|---|---|
| RF-10 | `<Root>` charge la spec, expose les opérations résolues + états loading/error personnalisables via snippets | ✅ |
| RF-11 | `<Operation>` expose le state de requête, les résolutions params/requestBody/responses, une fonction de préparation | ✅ (préparation = stub, voir RF-21) |
| RF-12 | `<Parameter>` résout schema/examples d'un paramètre à `schema`, expose `getValue`/`setValue` | ✅ pour `schema` ; ❌ paramètres définis par `content` |
| RF-13 | `<RequestBody>`/`<MediaType>` résolvent `content`, gèrent le média type actif et le state de valeur | ✅ |
| RF-14 | `<Response>` résout le `content` d'une réponse, en lecture seule, sans partager de state avec la requête en cours d'édition | ✅ |
| RF-15 | `<Header>` résout un `HeaderObject` (via `schema` ou `content`) selon les mêmes règles qu'un `Parameter` | ❌ n'existe pas |
| RF-16 | Aucun composant ne rend de HTML/CSS lui-même | ✅ respecté — à surveiller à chaque ajout |
| RF-17 | Une erreur de nesting (ex. `<MediaType>` hors `<RequestBody>`/`<Response>`/`<Parameter>`) produit un message explicite | ✅ partiel (`mediaTypeContext.svelte.ts`), reste un throw brut derrière le message |

### 4.3 Construction et exécution de requête ("try it out")

| # | Exigence | État |
|---|---|---|
| RF-20 | Centraliser le state d'une tentative de requête (params par emplacement, body, média type actif), exploitable de l'extérieur | ✅ `OperationContext.request` |
| RF-21 | Fournir une fonction pure `buildRequest(operation, request, {baseUrl})` → `{url, method, headers, body}`, sans jamais choisir le client HTTP (`fetch` vs axios vs mock) | ❌ à faire — voir §8 Phase 2 |
| RF-22 | Sérialiser les paramètres selon `style`/`explode` (`form`, `spaceDelimited`, `pipeDelimited`, `deepObject`) | ❌ tout est `Record<string,string>` scalaire |
| RF-23 | Supporter les paramètres définis par `content` plutôt que `schema` | ❌ absent (même l'avertissement a disparu) |
| RF-24 | Ne jamais bloquer `setValue`/l'exécution sur une valeur invalide — une future validation doit rester informative (`isValid`/`errors`), jamais un verrou | contrainte à respecter dès l'implémentation de la validation |

### 4.4 Sécurité

| # | Exigence | État |
|---|---|---|
| RF-30 | Exposer les `securitySchemes` résolus par opération (quel schéma, quels scopes) | ❌ absent |
| RF-31 | State pour stocker les identifiants saisis par l'utilisateur, sans imposer d'UI | ❌ implémenté à la main dans la démo (`AuthDialog.svelte`) |

## 5. Exigences non fonctionnelles

| # | Exigence | État |
|---|---|---|
| RNF-01 | Zéro dépendance de rendu/CSS imposée (aucun composant visuel opinionated) | ✅ |
| RNF-02 | Zéro dépendance à un client HTTP dans le cœur | ✅ (rien n'existe encore, à préserver quand RF-21 sera fait) |
| RNF-03 | Pas d'opinion sur le state management de l'app hôte — contexts Svelte natifs uniquement | ✅ |
| RNF-04 | Tout type manipulé par un composant public est importable depuis `$lib` par son nom | ✅ (`types/oas.ts` exporté) |
| RNF-05 | `npm run prepack` ne produit jamais d'avertissement de type privé référencé publiquement | ✅ vérifié, à revérifier à chaque changement d'API |
| RNF-06 | Le noyau de résolution reste utilisable sans rendre le moindre composant Svelte (Node, tests, CLI, SSR) | ✅ depuis ce cycle |
| RNF-07 | Couverture de tests (Vitest) sur toute la logique de résolution pure, avant toute nouvelle fonctionnalité de résolution | ❌ aucun test à ce jour |

## 6. Hors périmètre (explicitement exclu)

- Composant visuel opinionated, thème imposé, classe CSS injectée par la lib.
- Dépendance à un client HTTP particulier (`fetch`, axios, ky...).
- Store de state management externe imposé (Redux-like, Zustand-like).
- Validation bloquante qui empêcherait `setValue`/l'exécution d'une requête volontairement invalide (cas légitime : tester un serveur avec une requête malformée).

## 7. Principe d'architecture à respecter pour toute nouvelle fonctionnalité

Séparer un **noyau pur** (résolution, testable sans Svelte — `Registry`, `evaluateNodeCore`, `resolve*`) des **wrappers réactifs** (contexts/composants) qui l'exposent au rendu. C'est le pattern déjà établi pour `resolveOperationParts`/`resolveMediaTypes`/`resolveExamples` ; à reproduire pour toute future fonction de résolution (schéma récursif, `buildRequest`, sécurité) : jamais de logique de résolution écrite uniquement à l'intérieur d'un `.svelte`.

## 8. Plan de livraison

- **Phase 0 — Contrat public** : ✅ terminée (types exportés, noyau de résolution exporté, vitrine corrigée, code mort retiré).
- **Phase 1 — Résolution récursive des schémas** *(prochain chantier prioritaire)* : composant `<Schema>` auto-imbricable (lazy) + primitive exportée pour parcours programmatique, détection de cycle réelle (RF-04, RF-05).
- **Phase 2 — Try it out réel** : `buildRequest` (RF-21), sérialisation `style`/`explode` (RF-22), paramètres `content` (RF-23).
- **Phase 3 — `<Header>`** (RF-15), dépend de la Phase 1 pour être utile sur des headers à schéma imbriqué.
- **Phase 4 — Robustesse du Registry** : `fetchRef` (RF-03), `pathItem.$ref` (RF-08), validation de spec (RF-07). Parallélisable, indépendante des autres phases.
- **Phase 5 — Sécurité** (RF-30, RF-31).
- **Phase 6 — Tests + documentation** : transversal, à démarrer dès maintenant sur le noyau déjà pur et exporté (RNF-07), pas après les autres phases.

## 9. Critères d'acceptation génériques

- Toute nouvelle fonction de résolution est exportée depuis `$lib`, testée sans dépendance à Svelte, et utilisée identiquement par les composants et par du code hors-rendu.
- `npm run check`, `npm run prepack` et `eslint` ne régressent pas (zéro nouvelle erreur/avertissement).
- Aucune régression sur `src/routes/+page.svelte`, qui sert de test d'intégration vivant tant que Vitest n'est pas en place.
