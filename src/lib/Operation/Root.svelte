<script lang="ts">
  import { OperationContext, setOperationContext } from '../contexts/OperationContext.svelte.js';
  import { getBaseUriContext } from '$lib/contexts/baseUriContext.svelte.js';
  import { evaluateNode } from '$lib/resolution/resolveObject.js';
  import { getSpecContext } from '$lib/core/specStore.svelte.js';

  import type { Snippet } from 'svelte';
  import type { ParameterObject, ReferenceObject, RequestBodyObject, ResponseObject } from '$lib/types/oas.js';
  import type { OperationTResolved, ParameterResolution, RequestBodyResolution, ResponseResolution } from '$lib/types/operations.js';


  interface Props {
    operation: OperationTResolved;
    children: Snippet<[{
      open: OperationContext['isOpen'];
      request: OperationContext['request'];
      resolvedParameters: ParameterResolution[];
      resolvedRequestBody: RequestBodyResolution | null;
      resolvedResponses: ResponseResolution[];
      execute: OperationContext['execute'];
      toggleOpen: OperationContext['toggleOpen'];
    }]>;
  }

  let { operation, children }: Props = $props();


  const specStore = getSpecContext();
  const baseUri = getBaseUriContext();

  const ctx = setOperationContext(new OperationContext(() => operation, specStore.registry, baseUri.getBaseUri()));

  let {parameters, requestBody, responses} = $derived(operation.opData.obj);

  let resolvedParameters: ParameterResolution[] = $derived((parameters ?? [])
    ?.map((param) => (
      evaluateNode<ParameterObject, ReferenceObject>(
        specStore.registry,
        param,
        baseUri.getBaseUri(),
      ))));

  let resolvedRequestBody: RequestBodyResolution | null = $derived(
    requestBody
      ? evaluateNode<RequestBodyObject, ReferenceObject>(
        specStore.registry,
        requestBody,
        baseUri.getBaseUri(),
      )
      : null);

  let resolvedResponses: ResponseResolution[] = $derived(Object.entries(responses ?? {})
    ?.map(([code, resp]) => ({
      ...evaluateNode<ResponseObject, ReferenceObject>(
        specStore.registry,
        resp,
        baseUri.getBaseUri(),
      ),
      code,
    })));
</script>

{@render children({
  get open() {return ctx.isOpen},
  get request() {return ctx.request},
  get resolvedParameters() {return resolvedParameters},
  get resolvedRequestBody() {return resolvedRequestBody},
  get resolvedResponses() {return resolvedResponses},
  execute: ctx.execute,
  toggleOpen: ctx.toggleOpen,
})}
