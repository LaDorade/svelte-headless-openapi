<script lang="ts">
  import { OperationContext, setOperationContext } from '../contexts/OperationContext.svelte.js';
  import { getSpecContext } from '$lib/contexts/SpecContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { ParameterObject, ReferenceObject, RequestBodyObject, ResponseObject } from '$lib/types/oas.js';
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

  let {parameters, requestBody, responses} = $derived(operation.opData.obj);


  let parameterResolutions: ParameterResolution[] = $derived((parameters ?? [])
    ?.map((param) => (specContext.evaluateNode<ParameterObject, ReferenceObject>(param))));


  let requestBodyResolution: RequestBodyResolution | null = $derived(
    specContext.evaluateNode<RequestBodyObject, ReferenceObject>(requestBody));


  let responseResolutions: ResponseResolution[] = $derived.by(() => {
    if (!responses) return [];
    return Object.entries(responses).map(([code, response]) => ({
      ...specContext.evaluateNode<ResponseObject, ReferenceObject>(response),
      code,
    }))
  });
</script>

{@render children({
  get request() {return ctx.request},
  get parameterResolutions() {return parameterResolutions},
  get requestBodyResolution() {return requestBodyResolution},
  get responseResolutions() {return responseResolutions},
  prepare: ctx.prepare,
})}
