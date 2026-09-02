# Rapport — Usage idéal de `svelte-headless-openapi`

Dernier des quatre rapports (`AVANTAGES`, `LACUNES`, `FEUILLE-DE-ROUTE`, celui-ci). Les précédents décrivent l'existant et le chemin pour y arriver ; celui-ci décrit le point d'arrivée — à quoi devrait ressembler l'expérience d'un développeur qui consomme la librairie une fois qu'elle est mûre, pour que les décisions prises pendant la feuille de route convergent vers la même cible plutôt que vers des API locales incohérentes.

## 1. Le principe qui doit tout arbitrer

Une librairie headless n'a qu'une seule promesse à tenir : **porter tout le travail pénible et non-visuel** (résolution de `$ref`, gestion d'état de formulaire, sérialisation, exécution HTTP, validation) **et ne jamais toucher au DOM**. Chaque fois qu'une décision d'API hésite entre deux options pendant la feuille de route, celle qui laisse le plus de contrôle au consommateur sur le rendu doit gagner — quitte à être un peu plus verbeuse à l'usage. C'est ce qui différencie cette librairie de Swagger UI/Redoc/Scalar, et c'est la seule raison pour laquelle elle mérite d'exister à côté d'eux.

Concrètement, ça se traduit par un test simple à appliquer à chaque nouvelle fonctionnalité : *"est-ce que je peux implémenter cette même fonctionnalité en Svelte, en React et en vanilla JS avec la même donnée exposée, sans jamais lire le HTML généré par la lib ?"* Si la réponse est non, ce n'est pas headless.

## 2. Composition : ce que l'imbrication devrait devenir

**Aujourd'hui**, l'ordre d'imbrication (`Root > Operation > Parameter`, `RequestBody > MediaType`) est correct mais invisible — le découvrir demande de lire le code source, et une erreur d'ordre produit un crash JS brut sans message utile (constaté en écrivant `ResponsesPanel.svelte`, où utiliser `<MediaType>` hors d'un `<RequestBody>` fait planter silencieusement).

**L'usage idéal** garde exactement la même structure de composition — c'est un bon design, il ne faut pas le changer — mais la rend *sûre par construction* :

```svelte
<!-- idéal : une erreur de nesting doit être détectable avant l'exécution,
     ou au pire donner un message explicite au premier rendu -->
<Root spec={mySpec}>
  {#snippet children({ resolvedOperations, spec })}
    {#each resolvedOperations as op}
      <Operation operation={op}>
        {#snippet children({ resolvedParameters, resolvedRequestBody, resolvedResponses })}
          <!-- Si je place <MediaType> ici sans <RequestBody> autour,
               je veux un message : "MediaType requires a RequestBody ancestor"
               — pas un TypeError sur `undefined.getValue` -->
        {/snippet}
      </Operation>
    {/each}
  {/snippet}
</Root>
```

Le critère de réussite : un développeur qui n'a jamais lu `src/lib` doit pouvoir corriger une erreur de nesting **rien qu'en lisant le message d'erreur**, sans ouvrir le debugger.

## 3. Résolution : l'API idéale

**Aujourd'hui**, `evaluateNode` n'est pas exportée et ne résout qu'un niveau. Pour afficher un schéma imbriqué complet, il faut soit vivre avec des `$ref` non résolues affichées à l'utilisateur (ce qu'a fait `SchemaView.svelte`, faute d'alternative), soit copier-coller la logique de résolution en dehors de la librairie.

**L'usage idéal** expose un point d'entrée de résolution récursive, symétrique à ce qui existe déjà pour un nœud unique :

```ts
import { resolveSchema } from '$lib';

// Retourne un arbre où CHAQUE `$ref`, à n'importe quelle profondeur,
// a été suivie (avec le même luxe de détail sur les échecs partiels
// que ResolutionResult aujourd'hui — un sous-arbre non résolu ne doit
// pas faire échouer tout le reste : un statut par branche, pas par arbre)
const tree = resolveSchema(registry, userSchema, baseUri);
```

Et pour la brique de résolution elle-même (`evaluateNode`, `Registry`), le critère de réussite n'est pas juste "être exportée" — c'est **être un citoyen de première classe de la doc**, au même titre que les composants, avec ses propres exemples d'usage. Une librairie qui a la résolution de références comme cœur de proposition de valeur ne devrait pas cacher son moteur de résolution.

## 4. Try it out : l'API idéale

**Aujourd'hui**, `execute()` ne fait rien, et `src/routes/swagger/execute.ts` (~110 lignes) a dû réimplémenter construction d'URL, sérialisation de query params et appel `fetch` à la main — sans pouvoir s'appuyer sur rien de la librairie au-delà du state brut.

**L'usage idéal** doit rester découplé du transport réel (ne jamais imposer `fetch` vs un client HTTP maison, un mock en test, ou un tunnel vers un backend de proxy CORS) mais fournir la brique de construction, que le consommateur n'a plus qu'à envoyer :

```ts
import { buildRequest } from '$lib';

const req = buildRequest(operation, request, { baseUrl: selectedServer });
// req: { url: string, method: string, headers: Record<string,string>, body?: BodyInit }

// Le consommateur choisit son transport — c'est LA limite headless à ne jamais franchir :
const res = await fetch(req.url, req);
// ou : await myAxiosInstance.request(req);
// ou, en test : mockFetch(req);
```

Ce découpage (`buildRequest` pur, fourni par la lib / exécution réelle, à la charge du consommateur) est le bon endroit pour tracer la frontière headless — construire une requête HTTP correcte à partir d'un OAS est un problème générique et pénible (sérialisation `style`/`explode`, encodage des path params, content-type du body) que la lib doit résoudre une fois pour tout le monde ; l'envoyer est un problème d'infrastructure propre à chaque app (auth, proxy, mock, retry) qui ne doit jamais être capturé par la lib.

## 5. Les composants "orphelins" ne doivent plus exister

**Aujourd'hui**, afficher le contenu d'une réponse documentée oblige à détourner `<RequestBody>` (`ResponsesPanel.svelte`) — ça marche, mais le prop s'appelle `requestBody` alors qu'on affiche une réponse, et ça partage un state (`operation.request.body`) qui n'a aucune raison d'être partagé entre deux usages en lecture seule et en édition.

**L'usage idéal** couvre tout objet OAS qui peut contenir un `$ref` avec un composant nommé pour ce qu'il est, et sans état implicite partagé :

```svelte
<Response response={resolvedResponse}>
  {#snippet children({ resolvedHeaders, resolvedContent })}
    {#each resolvedContent as mt}
      <!-- lecture seule, aucun conflit possible avec le corps de la requête en cours d'édition -->
    {/each}
  {/snippet}
</Response>
```

Le critère de réussite : plus aucun composant de la librairie n'a besoin d'être utilisé "pour ce qu'il n'est pas" afin de couvrir un cas d'usage documenté par l'OAS lui-même (paramètres, corps de requête, réponses, en-têtes — les quatre endroits où un `content`/`schema` peut apparaître dans la spec doivent avoir leur composant symétrique).

## 6. Le typage ne doit jamais être un compromis

**Aujourd'hui**, typer proprement sa propre spec ou les objets qu'on passe aux composants demande de l'extraction structurelle bricolée (`src/routes/swagger/libTypes.ts`) parce que `OpenAPIObject`/`ParameterObject`/etc. ne sont pas exportés.

**L'usage idéal** : n'importe quel type manipulé par un composant public doit être importable par son nom depuis `$lib`, point final :

```ts
import type {
  OpenAPIObject,
  ParameterObject,
  RequestBodyObject,
  ResponseObject,
} from '$lib';

const mySpec: OpenAPIObject = { /* ... autocomplétion complète, sans détour */ };
```

Le critère de réussite : `npm run prepack` (packaging + `.d.ts`) ne doit jamais produire d'avertissement sur un type privé référencé publiquement — ça doit devenir un test automatisé (cf. feuille de route, phase 6), pas une vérification manuelle occasionnelle.

## 7. Ce que la librairie ne doit surtout jamais devenir

Autant que la direction à suivre, il est utile de fixer ce qu'il faut activement refuser en cours de route :

- **Aucun composant visuel opinionated.** Pas de `<DefaultButton>`, pas de classe CSS injectée, pas de thème. Le jour où un composant de `src/lib` rend un `<div>` avec une classe qui a un sens visuel, la proposition de valeur "headless" est rompue.
- **Aucune dépendance à un client HTTP.** `fetch`, axios, ky — la lib ne doit jamais choisir à la place du consommateur (cf. §4).
- **Aucune opinion sur le state management global de l'app hôte.** Les contexts Svelte natifs (comme aujourd'hui) sont le bon niveau — pas de store externe imposé (Zustand-like, etc.).
- **Ne pas transformer la validation en blocage.** Si la phase "validation de schéma" de la feuille de route est un jour implémentée, elle doit rester informative (exposer `isValid`/`errors`) et jamais empêcher `setValue`/`execute` d'être appelés — un consommateur doit pouvoir choisir d'ignorer une invalidité (utile pour tester volontairement un serveur avec une requête malformée, un usage réel et légitime d'un outil de type "tryitout").

## 8. Le test décisif

Le meilleur indicateur que la librairie a atteint son "usage idéal" : reprendre `src/routes/swagger/` (ce qui a été construit pour ce projet) et constater que trois fichiers disparaissent complètement — `libTypes.ts` (types enfin exportés), la moitié d'`execute.ts` (remplacée par `buildRequest`), et le détournement de `<RequestBody>` dans `ResponsesPanel.svelte` (remplacé par un vrai `<Response>`) — sans que la page perde une seule fonctionnalité. Le jour où réécrire cette page de démo permet de *supprimer* du code plutôt que d'en écrire, la librairie aura atteint la cible.
