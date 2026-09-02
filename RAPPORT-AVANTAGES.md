# Rapport — Avantages de `svelte-headless-openapi`

Rédigé après implémentation d'une page `/swagger` reproduisant Swagger UI en s'appuyant uniquement sur la librairie headless (`src/lib`), Svelte 5 et Tailwind CSS. Composants intermédiaires écrits dans `src/routes/swagger/`.

## 1. Séparation totale logique / présentation

Aucun des cinq composants exportés (`Root`, `Operation`, `Parameter`, `RequestBody`, `MediaType`) ne rend le moindre élément HTML lui-même : ils exposent uniquement des données et des fonctions via des *render props* (`Snippet<[...]>`, l'équivalent Svelte 5 des *render props* React / *scoped slots* Vue).

Conséquence concrète : la page `/swagger` a pu adopter une esthétique proche de Swagger UI (badges de méthode colorés, accordéon, onglets de media type, tableaux de paramètres) sans jamais combattre un style imposé par la librairie — tout le HTML/Tailwind vient de `src/routes/swagger/*.svelte`. Une autre app pourrait implémenter un rendu radicalement différent (CLI, terminal UI, PDF...) avec exactement le même cœur.

## 2. Modèle de résolution explicite et exhaustif

`ResolutionResult` (`src/lib/resolution/resolveObject.ts:35-48`) encode chaque issue possible de résolution d'un `$ref` comme un statut discriminé : `inline`, `resolved`, `maxDepth`, `unresolved`, `circular`, `skipped`, chacun avec `ok: boolean`. Ce n'est jamais un simple `try/catch` qui avale l'erreur.

Dans `ParamField.svelte` et `ResponsesPanel.svelte`, on peut donc afficher un message précis et différencié pour chaque cas d'échec (référence introuvable vs. profondeur maximale atteinte vs. cycle détecté) plutôt qu'un message d'erreur générique — ce que l'on a effectivement fait pour les paramètres, corps de requête et réponses non résolus.

## 3. Composition par *snippets* très flexible, y compris de façon détournée

Le typage large de `RequestBody`/`MediaType` (`content?: Record<string, MediaTypeObject>` sans lien fort avec la sémantique "requête") a permis de réutiliser ces deux composants **tels quels** pour résoudre et afficher le `content` d'une **réponse** documentée (`ResponsesPanel.svelte`), alors qu'aucun composant `<Response>` n'existe dans la librairie. C'est un signe de bonne conception : les composants font une chose générique (résoudre un `Record<string, MediaTypeObject>`) plutôt que d'être verrouillés à un seul cas d'usage.

## 4. State de requête centralisé et exploitable de l'extérieur

`OperationContext.request` (`src/lib/contexts/OperationContext.svelte.ts:14-26`) centralise tous les champs d'un essai "Try it out" (`params.path/query/header/cookie/querystring`, `body.value`, `body.mediaType`) dans un seul objet `$state` exposé par `<Operation>`. Même si la librairie n'exécute pas la requête elle-même (voir le rapport lacunes), ce state est directement exploitable : `src/routes/swagger/execute.ts` a pu construire une vraie requête `fetch` (URL, query string, headers, body) en une cinquantaine de lignes, sans dupliquer la moindre gestion d'état de formulaire — celle-ci est déjà branchée par `<Parameter>`/`<RequestBody>`/`<MediaType>` via `getValue`/`setValue`.

## 5. Contextes Svelte cloisonnés par responsabilité

Quatre contextes distincts (`SpecStore`/`Registry`, `OperationContext`, `FieldContext`, `baseUriContext`) au lieu d'un store global monolithique. Chaque composant ne dépend que du contexte dont il a réellement besoin (`Parameter` n'a pas besoin de connaître `Registry` en détail, juste `evaluateNode` + `FieldContext`). Le couplage est faible et prévisible, ce qui a rendu la lecture du code initiale rapide (moins d'une heure pour cartographier toute l'architecture).

## 6. Typage fort par unions discriminées

Les types `*Resolution` (`ParameterResolution`, `RequestBodyResolution`, `ResponseResolution`, `MediaTypeResolution`, `ExampleResolution`, `SchemaResolution`) sont tous dérivés d'un seul générique `ResolutionResult<Concrete, Ref>`. Une fois le pattern compris, TypeScript guide correctement (narrowing sur `.ok`) dans tous les composants consommateurs — cf. `if (resolution.ok) { ... resolution.obj ... } else { ... resolution.status ... }` répété dans `ParamField.svelte`, `RequestBodyPanel.svelte`, `ResponsesPanel.svelte`.

## 7. Surface d'API minimale, code source court

Cinq composants, quatre fichiers de contexte, un module de résolution : l'ensemble de `src/lib` tient dans une dizaine de fichiers courts et lisibles. Le temps d'apprentissage est faible comparé à une librairie "boîte noire" comme swagger-ui-react — on peut littéralement lire tout le moteur de résolution en quelques minutes.

## 8. Zéro dépendance de style imposée

Rien dans `src/lib` n'importe de CSS, de classe utilitaire ou de composant UI tiers. L'intégration dans un projet Tailwind existant n'a nécessité aucun contournement ni build spécifique — un simple `@import 'tailwindcss'` déjà présent dans `layout.css` a suffi.

## 9. Réactivité fine (runes Svelte 5)

`$state`/`$derived` sur des champs précis (ex. `SpecStore.operations` recalculé uniquement quand `registry.state` change) évite les re-rendus larges qu'imposerait un store global type Redux/writable unique. Utile en pratique : basculer entre médiatypes ou rouvrir/fermer un accordéon dans la page `/swagger` ne recalcule pas les opérations voisines.
