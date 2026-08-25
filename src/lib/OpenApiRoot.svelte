<script lang="ts">
  import { Registry, type RegistryState} from './resolution/Registry.js';
  import { setBaseUriContext, setRegistryContext } from './contexts/registry.svelte.js';
  import { evaluateNode } from './resolution/resolveObject.js';

  import type { Snippet } from 'svelte';
  import type { ReferenceObject, OpenAPIObject, OperationObject, PathItemObject } from '$lib/types/oas.js';
  import type { OperationT } from '$lib/types/index.ts';

  interface Props {
    spec: string | object; // TODO: support urls
    baseUri?: string;

    children: Snippet<[{
      operations: OperationT[];
      spec: OpenAPIObject;
    }]>;
    loading?: Snippet;
    error?: Snippet<[string | Error]>;
  }

  let {
    spec,
    baseUri = 'urn:root',
    children,
    loading,
    error,
  }: Props = $props();


  const registry = new Registry();

  let registryState = $state<RegistryState>(registry.state);

  setRegistryContext(registry);
  setBaseUriContext({get baseUri() {return baseUri}});

  $effect(() => {
    registry.initialize(spec, baseUri)
      .then((res) => (registryState = res));
  });

  let paths = $derived(registryState.status === 'ready' ? Object.entries(registryState.spec.paths ?? {}) : []);
  //TODO: give failed operations & reason
  let operations = $derived(paths.flatMap(([path, pathItem]) => getOperations(path, pathItem).operations));

  const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query']
  function getOperations(
    path: string,
    pathItem: PathItemObject,
  ): {operations: OperationT[]; failedOperations: OperationT[]} {
    const finalOps: OperationT[] = [];
    const failedOps: OperationT[] = [];

    const ops: [string, OperationObject][] = Object.entries(pathItem)
      .filter(([key]) => methods.includes(key.toLowerCase()));
    const additionnalsOps = Object.entries(pathItem.additionalOperations ?? {});

    for (const [method, operation] of [...additionnalsOps, ...ops]) {
      // TODO: evaluate based on settings ?
      const resolvedOperation = evaluateNode<OperationObject, ReferenceObject>(registry, operation, baseUri);
      if (resolvedOperation.ok) {
        finalOps.push({
          path,
          method,
          operationData: resolvedOperation.obj,
        })
      } else {
        failedOps.push({
          path,
          method,
          operationData: resolvedOperation.obj,
        })
      }
    }
    return {operations: finalOps, failedOperations: failedOps};
  }
</script>

{#if registryState.status === 'loading'}
  {#if loading}
    {@render loading()}
  {:else}
    <div style="font-family: monospace; color: gray;">
      [OpenApiRoot] Resolving...
    </div>
  {/if}
{:else if registryState.status === 'error'}
  {#if error}
    {@render error(registryState.error)}
  {:else}
    <div style="font-family: monospace; color: red;">
      [OpenApiRoot] Error: {registryState.error}
    </div>
  {/if}
{:else}
  {@render children({operations, spec: registryState.spec})}
{/if}
