<script lang="ts">
  import { setMediaTypeContext } from '$lib/contexts/mediaTypeContext.svelte.js';
  import { getOperationContext } from '$lib/contexts/OperationContext.svelte.js';
  import { getSpecContext } from '$lib/contexts/SpecContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { MediaTypeObject, ReferenceObject, RequestBodyObject } from '$lib/types/oas.js';
  import type { MediaTypeResolution } from '$lib/types/index.js';


  interface Props {
    requestBody: RequestBodyObject;
    children: Snippet<[{
      getValue: () => string,
      setValue: (v: string) => void,
      getActiveContentType: () => string;
      setActiveContentType: (v: string) => void;
      mediaTypeResolutions: MediaTypeResolution[];
    }]>
  }

  let {
    requestBody,
    children,
  }: Props = $props()

  let {content} = $derived(requestBody);

  const specContext = getSpecContext()
  const operation = getOperationContext();


  let mediaTypeResolutions: MediaTypeResolution[] = $derived(Object.entries(content ?? {})
    .map(([mediaTypeName, mediaType]) => ({
      ...specContext.evaluateNode<MediaTypeObject, ReferenceObject>(mediaType, {}),
      contentType: mediaTypeName,
    })))


  const getValue = () => operation.request.body.value ?? '';
  const setValue = (v: string) => (operation.request.body.value = v);
  // TODO: set default mediatype
  const getActiveContentType = () => operation.request.body.mediaType ?? '';
  const setActiveContentType = (v: string) => (operation.request.body.mediaType = v);
  setMediaTypeContext({
    getValue,
    setValue,
    getActiveContentType,
    setActiveContentType,
  })

</script>

{@render children({
  getValue,
  setValue,
  getActiveContentType,
  setActiveContentType,
  get mediaTypeResolutions() {return mediaTypeResolutions},
})}
