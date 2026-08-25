<script lang="ts">
  import { OperationContext, setOperationContext } from '../contexts/OperationContext.svelte.ts';
  import { getBaseUriContext, getRegistryContext } from '$lib/contexts/registry.svelte.js';
  import { evaluateNode } from '$lib/resolution/resolveObject.js';
  import type { Snippet } from 'svelte';
  import type { OperationT } from '../../types/index.ts';
  import type { ParameterObject } from '../../types/oas.ts';

  interface Props {
    operation: OperationT;
    children: Snippet<[{
      request: OperationContext['request'];
      execute: OperationContext['execute'];
      parameters: ParameterObject[];
      // requestBody
      // responses
    }]>;
  }

  let { operation, children }: Props = $props();


  const registry = getRegistryContext();
  const baseUri = getBaseUriContext();

  const ctx = setOperationContext(new OperationContext(() => operation, registry, baseUri.baseUri));

  let parameters = $derived(operation.operationData.parameters?.reduce((acc, param) => {
      const paramResolution = evaluateNode<ParameterObject>(registry, param, baseUri.baseUri);
      if (paramResolution.ok) {
        acc.push(paramResolution.obj)
      } else {
        console.warn('Failed resolution of', paramResolution.name ?? paramResolution.obj)
      }
      return acc;
  }, [] as ParameterObject[]) ?? []);
</script>

{@render children({
  request: ctx.request,
  execute: ctx.execute,
  parameters
})}
