<script lang="ts">
  import { setMediaTypeContext } from '$lib/contexts/mediaTypeContext.svelte.js';
  import { getSpecContext } from '$lib/contexts/SpecContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { MediaTypeObject, ReferenceObject, ResponseObject } from '$lib/types/oas.js';
  import type { MediaTypeResolution } from '$lib/types/index.js';


  interface Props {
    response: ResponseObject;
    children: Snippet<[{
      getValue: () => string,
      setValue: (v: string) => void,
      getActiveContentType: () => string;
      setActiveContentType: (v: string) => void;
      mediaTypeResolutions: MediaTypeResolution[];
    }]>
  }

  let {
    response,
    children,
  }: Props = $props()

  let {content} = $derived(response);

  const specContext = getSpecContext()

  let mediaTypesResolution: MediaTypeResolution[] = $derived.by(() => {
    if (!content) return [];
    return Object.entries(content).map(([contentType, mediaType]) => ({
      ...specContext.evaluateNode<MediaTypeObject, ReferenceObject>(mediaType),
      contentType,
    }))
  });


  const getValue = () => '';
  const setValue = () => {};
  const getActiveContentType = () => ''
  const setActiveContentType = () => {}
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
  get mediaTypeResolutions() {return mediaTypesResolution},
})}
