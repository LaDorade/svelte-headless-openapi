<script lang="ts">
  import { evaluateNode } from '$lib/resolution/resolveObject.js';
  import { setFieldValueContext } from '$lib/contexts/FieldContext.svelte.js';
  import { getOperationContext } from '$lib/contexts/OperationContext.svelte.js';
  import { getSpecContext } from '$lib/core/specStore.svelte.js';
  import { getBaseUriContext } from '$lib/contexts/baseUriContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { MediaTypeObject, ReferenceObject, RequestBodyObject } from '$lib/types/oas.js';
  import type { MediaTypeResolution } from '$lib/types/index.js';


  interface Props {
    requestBody: RequestBodyObject;
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
      getActiveMediaType: () => string;
      setActiveMediaType: (v: string) => void;
      resolvedMediaTypes: MediaTypeResolution[];
    }]>
  }

  let {
    requestBody,
    children,
  }: Props = $props()

  let {content} = $derived(requestBody);

  const specStore = getSpecContext()
  const operation = getOperationContext();
  const baseUri = getBaseUriContext()


  let resolvedMediaTypes: MediaTypeResolution[] = $derived(Object.entries(content ?? {})
    .map(([mediaTypeName, MediaType]) => ({
      ...evaluateNode<MediaTypeObject, ReferenceObject>(specStore.registry, MediaType, baseUri.getBaseUri()),
      name: mediaTypeName,
    })))


  const getValue = () => operation.request.body.value ?? '';
  const setValue = (v: string) => (operation.request.body.value = v);
  // TODO: set default mediatype
  const getActiveMediaType = () => operation.request.body.mediaType ?? '';
  const setActiveMediaType = (v: string) => (operation.request.body.mediaType = v);
  setFieldValueContext({
    getValue,
    setValue,
    getActiveMediaType,
    setActiveMediaType,
  })

</script>

{@render children({
  getValue,
  setValue,
  getActiveMediaType,
  setActiveMediaType,
  get resolvedMediaTypes() {return resolvedMediaTypes},
})}
