# Rapport — Lacunes et manquements de `svelte-headless-openapi`

Constats issus de l'implémentation de la page `/swagger` (voir `src/routes/swagger/`), en n'utilisant que l'API publique exportée par `src/lib/index.ts`. Chaque point cite l'endroit du code source concerné et, quand c'est pertinent, le contournement adopté dans la page de démo.

## 1. Aucune exécution HTTP réelle

`OperationContext.execute` (`src/lib/contexts/OperationContext.svelte.ts:108-111`) se limite à :
```ts
execute = (event?: SubmitEvent) => {
  if (event) event.preventDefault();
  console.log('Exécution de la requête avec :', this.request);
}
```
Aucune requête n'est jamais envoyée. Le state (`request.params`, `request.body`) est bien construit et exposé, mais tout consommateur doit réimplémenter entièrement la construction d'URL, la sérialisation des paramètres et l'appel `fetch`. C'est ce qu'a dû faire `src/routes/swagger/execute.ts` (~110 lignes) — travail qu'on s'attendrait à trouver, au moins en partie, dans une librairie qui se présente comme gérant le "tryitout" de Swagger.

## 2. Résolution des `$ref` imbriquées non supportée — et documentée comme telle

La JSDoc de `evaluateNode` (`src/lib/resolution/resolveObject.ts:55-59`) est explicite :
> "This will NOT resolve inner `$ref`s (like in 'items' or 'properties')"

Concrètement, un schéma comme `User.properties.address = { $ref: '#/components/schemas/Address' }` reste un `$ref` brut, jamais suivi. Démontré en direct dans la spec de démo (`sample-spec.ts`, schémas `User` → `Address` → `Geo`) et rendu visible dans `SchemaView.svelte` par un badge "⚠ $ref non résolue". Pour une librairie dont le rôle central est "la résolution des objets/références", ne résoudre qu'un seul niveau est une limitation majeure — un "Model" viewer à la Swagger UI complet et arborescent n'est pas atteignable avec l'API publique actuelle.

## 3. La fonction de résolution elle-même n'est pas exportée

`evaluateNode` et la classe `Registry` vivent dans `src/lib/resolution/` mais **ne sont pas réexportées** par `src/lib/index.ts` (qui n'exporte que `Operation`, `Parameter`, `RequestBody`, `MediaType`, `Root`, et les types). Un consommateur externe ne peut donc :
- ni contourner la limitation n°2 en écrivant son propre résolveur récursif,
- ni écrire un composant `<Response>` ou `<Header>` maison qui résoudrait proprement leurs sous-objets,
- ni interroger le `Registry` pour du debug/diagnostic.

Contournement adopté dans `ResponsesPanel.svelte` : réutiliser `<RequestBody requestBody={{ content: response.content }}>` pour obtenir une résolution de `content`, faute de mieux — un détournement plutôt qu'une solution, et sémantiquement trompeur (props nommé `requestBody` pour afficher une réponse).

## 4. Barrel de types public incomplet

`src/lib/types/index.ts` ne réexporte que `./operations.js` et ses propres types (`Schema`, `UnresolvedSchema`, `ResolvedSchema`, `DeductedType`...). Il **n'exporte jamais** `src/lib/types/oas.ts`, qui contient pourtant `OpenAPIObject`, `ParameterObject`, `RequestBodyObject`, `ResponseObject`, `ReferenceObject`, `MediaTypeObject`, `HeaderObject`, `SecuritySchemeObject`, etc.

Impact réel rencontré : impossible d'écrire `import type { OpenAPIObject } from '$lib'` pour typer proprement notre propre spec de test. Contournement dans `src/routes/swagger/libTypes.ts` : extraire les types manquants *structurellement* via `OperationTResolved['opData']['obj']['parameters'][number]`, etc. — un contournement viable en TypeScript, mais qui ne devrait pas être nécessaire pour des types aussi centraux que `OpenAPIObject`. Risque additionnel : lors de la génération des `.d.ts` par `svelte-package` (`npm run prepack`), les signatures publiques de `Root`/`Parameter`/`RequestBody` référencent en interne des types non exportés — un cas classique de rupture ("Return type ... is using private name") pouvant apparaître selon la configuration de `tsc`.

## 5. Pas de composant dédié aux réponses ni aux en-têtes

Aucun `<Response>` ni `<Header>` n'existe. Les en-têtes d'une réponse (`ResponseObject.headers`) ne peuvent pas être résolus s'ils sont exprimés en `$ref` (`ResponsesPanel.svelte` se contente d'un badge d'avertissement) : il n'existe aucun moyen public de suivre cette référence.

## 6. State de champ partagé sans isolation ("namespace")

`RequestBody`/`MediaType` lisent/écrivent tous deux le **même** emplacement `operation.request.body.{value,mediaType}` (`OperationContext.svelte.ts:14-18`, `RequestBody.svelte:43-47`, `MediaType.svelte:41-45`). Il n'existe aucun paramètre pour isoler deux usages simultanés de ces composants sur une même opération. Conséquence pratique dans la page de démo : le détournement du point n°3 (afficher le contenu d'une réponse via `<RequestBody>`) ne peut être utilisé qu'en lecture seule — y brancher un `getValue`/`setValue` interactif écraserait silencieusement le corps de la requête réelle en cours d'édition.

## 7. Modèle de paramètres limité aux valeurs scalaires

`request.params[in]` est typé `Record<string, string>` (`OperationContext.svelte.ts:19-26`). Aucun support :
- des paramètres multi-valeurs (`style: form, explode: true` → répétition de la clé, tableaux),
- des paramètres définis par `content` plutôt que `schema` (`OperationContext.svelte.ts:92-96` : `console.warn('TODO: support content')`, valeur par défaut jamais initialisée, et `Parameter.svelte` n'a aucune branche de rendu pour ce cas — géré manuellement dans `ParamField.svelte` avec un simple avertissement).

## 8. API de contexte incohérente : des champs calculés mais jamais exposés

`OperationContext` calcule `tabs`, `activeTab` et une méthode `switchTab` (`OperationContext.svelte.ts:29-36, 104-106`) — vraisemblablement prévus pour naviguer entre les sections Paramètres / Corps / Réponses. Mais `Operation/Root.svelte` (`:63-71`) n'expose au consommateur que `open`, `request`, `resolvedParameters`, `resolvedRequestBody`, `resolvedResponses`, `execute`, `toggleOpen` — `tabs`/`activeTab`/`switchTab` sont inatteignables depuis l'extérieur du composant. C'est du code mort côté API publique, ou une fonctionnalité oubliée en cours de route.

## 9. Aucune gestion de la sécurité

Ni les `securitySchemes`, ni les `security` requirements ne sont traités par la librairie. Rien ne calcule "cette opération nécessite tel schéma" ni n'aide à injecter un jeton dans la bonne requête. Entièrement à la charge du consommateur — implémenté à la main dans `AuthDialog.svelte` (bearer token uniquement, un seul type de schéma géré).

## 10. Pas de validation ni de sérialisation conforme à la spec OAS

Aucune vérification qu'une valeur saisie respecte `type`/`format`/`minimum`/`maximum`/`enum`. Aucune sérialisation selon `style` (`form`, `spaceDelimited`, `pipeDelimited`, `deepObject`) — tous les paramètres finissent en chaîne brute.

## 11. `Registry.fetchRef` n'a pas d'implémentation

```ts
async fetchRef(uri: string): Promise<Result> {
  console.error('TODO: Missing implementation of fetchRef. Uri:', uri);
  return { ok: false, reason: 'Not implemented' };
}
```
(`src/lib/resolution/Registry.ts:98-104`) — toute référence pointant vers un document externe (autre fichier JSON/YAML, autre URL) échoue systématiquement. Seules les références internes (`#/...`) au document racine fonctionnent réellement aujourd'hui.

## 12. `PathItemObject.$ref` jamais résolu

Le type `PathItemObject` autorise un `$ref` de niveau chemin (`src/lib/types/oas.ts:46`, commentaire "not a Reference Object" — cas spécifique de l'OAS où tout un `PathItemObject` peut être une référence). Mais `SpecStore#getOperations` (`specStore.svelte.ts:27-49`) itère directement sur les méthodes HTTP du `pathItem` sans jamais vérifier ni suivre ce `$ref`. Une spec qui factorise ses chemins via cette forme ne serait pas gérée.

## 13. Profondeur de résolution codée en dur plutôt que détection de cycle réelle

`evaluateNode` utilise un simple compteur `maxFollow` décrémenté à chaque saut (`resolveObject.ts:67-70`, défaut `maxFollow: 1` pour les résolutions internes de `Root`/`Operation`, `5` dans `OperationContext` pour les paramètres). Le statut `circular` existe dans le type `ResolutionResult`, mais rien dans le code ne détecte réellement un cycle (pas de suivi des URI déjà visités dans la chaîne) — seul le compteur de profondeur peut couper la résolution, ce qui peut soit interrompre une chaîne légitime profonde, soit ne jamais aboutir à un statut `circular` explicite sur un cycle court.

## 14. Aucune validation de la spec chargée

`Registry.initialize` caste le JSON chargé en `OpenAPIObject` sans validation runtime (`Registry.ts:36-38`, commentaire `// fixme: need validation` dans le code source lui-même). Une spec malformée peut se propager silencieusement jusqu'au rendu et provoquer des erreurs peu explicites en aval plutôt qu'un message d'erreur clair et centralisé.

---

### Remarque mineure (non bloquante)

Le prop `spec` de `<Root>` porte un commentaire `// TODO: support urls` (`OpenApiRoot.svelte:11`) alors que `Registry#getSpec` (`Registry.ts:48-60`) gère déjà `fetch()` quand `spec` est une chaîne. Le TODO semble obsolète : le support des URLs fonctionne, seule sa documentation ne suit pas.
