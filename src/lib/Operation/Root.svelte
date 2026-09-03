<script lang="ts">
  import { OperationContext, setOperationContext } from '../contexts/OperationContext.svelte.js';
  import { getSpecContext } from '$lib/contexts/SpecContext.svelte.js';
  import { resolveOperationParts } from '$lib/resolution/resolveOperationParts.js';

  import type { Snippet } from 'svelte';
  import type { FullOperationResolved, ParameterResolution, RequestBodyResolution, ResponseResolution } from '$lib/types/operations.js';


  interface Props {
    operation: FullOperationResolved;
    children: Snippet<[{
      request: OperationContext['request'];
      parameterResolutions: ParameterResolution[];
      requestBodyResolution: RequestBodyResolution | null;
      responseResolutions: ResponseResolution[];
      prepare: OperationContext['prepare'];
    }]>;
  }

  let { operation, children }: Props = $props();


  const specContext = getSpecContext();
  const ctx = setOperationContext(new OperationContext(() => operation));

  const parts = $derived(
    resolveOperationParts(specContext.registry, operation.opData.obj, specContext.baseUri));
</script>

{@render children({
  get request() {return ctx.request},
  get parameterResolutions() {return parts.parameterResolutions},
  get requestBodyResolution() {return parts.requestBodyResolution},
  get responseResolutions() {return parts.responseResolutions},
  prepare: ctx.prepare,
})}
