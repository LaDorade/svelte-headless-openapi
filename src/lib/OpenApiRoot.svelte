<script lang="ts">
  import { setBaseUriContext } from './contexts/baseUriContext.svelte.js';
  import { setSpecContext, SpecContext } from '$lib/contexts/SpecContext.svelte.js';

  import type { RegistryState} from './resolution/Registry.js';
  import type { Snippet } from 'svelte';
  import type { OpenAPIObject } from '$lib/types/oas.js';
  import type { FullOperation } from '$lib/types/index.ts';

  interface Props {
    spec: string | object;
    baseUri?: string;

    children: Snippet<[{
      resolvedOperations: FullOperation[];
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


  let specContext = $state<SpecContext>(new SpecContext(() => baseUri));
  let registryState = $state<RegistryState>(specContext.registry.state);

  setSpecContext(specContext);
  setBaseUriContext({getBaseUri: () => {return baseUri}});

  $effect(() => {
    specContext.registry.initialize(spec, baseUri)
      .then((res) => (registryState = res));
  });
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
  {@render children({
    get resolvedOperations() {return specContext.operations},
    get spec() {return (registryState as any).spec},
  })}
{/if}
