<script lang="ts">
  import { getSpecContext } from '$lib/contexts/SpecContext.svelte.js';
  import { getMediaTypeContext, setMediaTypeContext } from '$lib/contexts/mediaTypeContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { ExampleObject, MediaTypeObject, ReferenceObject } from '$lib/types/oas.js';
  import type { ExampleResolution, ResolvedSchema, SchemaResolution, UnresolvedSchema } from '$lib/types/index.js';


  interface Props {
    contentType: string;
    mediaType: MediaTypeObject;
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
      exampleResolutions: ExampleResolution[];
      schemaResolution: SchemaResolution | null;
    }]>
  }

  let {
    contentType,
    mediaType,
    children,
  }: Props = $props()

  let {
    schema,
    examples,
  } = $derived(mediaType);

  const specContext = getSpecContext()

  const parentCtx = getMediaTypeContext();
  const getValue = parentCtx.getValue;
  const setValue = (v: string) => {
    parentCtx.setActiveContentType?.(contentType); // TODO: setting/props activated
    parentCtx.setValue(v);
  };
  setMediaTypeContext({ getValue, setValue })


  let schemaResolution = $derived(specContext.evaluateNode<ResolvedSchema, UnresolvedSchema>(schema));

  let exampleResolutions: ExampleResolution[] = $derived(Object.entries(examples ?? {})
    .map(([exampleName, example]) => ({
      ...specContext.evaluateNode<ExampleObject, ReferenceObject>(example),
      exampleName,
    })))

</script>

{@render children({
  getValue,
  setValue,
  get exampleResolutions() {return exampleResolutions},
  get schemaResolution() {return schemaResolution},
})}
