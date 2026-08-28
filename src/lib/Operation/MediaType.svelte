<script lang="ts">
  import { evaluateNode } from '$lib/resolution/resolveObject.js';
  // import { getOperationContext } from '$lib/contexts/OperationContext.svelte.js';
  import { getSpecContext } from '$lib/core/specStore.svelte.js';
  import { getBaseUriContext } from '$lib/contexts/baseUriContext.svelte.js';
  import { getFieldValueContext, setFieldValueContext } from '$lib/contexts/FieldContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { ExampleObject, MediaTypeObject, ReferenceObject } from '$lib/types/oas.js';
  import type { ExampleResolution, ResolvedSchema, SchemaResolution, UnresolvedSchema } from '$lib/types/index.js';


  interface Props {
    name: string;
    mediaType: MediaTypeObject;
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
      resolvedExamples: ExampleResolution[];
      resolvedSchema: SchemaResolution | null;
    }]>
  }

  let {
    name,
    mediaType,
    children,
  }: Props = $props()

  let {
    schema,
    examples,
  } = $derived(mediaType);

  const specStore = getSpecContext()
  const baseUri = getBaseUriContext()
  // const operation = getOperationContext();

  const parentCtx = getFieldValueContext();
  const getValue = parentCtx.getValue;
  const setValue = (v: string) => {
    parentCtx.setActiveMediaType?.(name); // TODO: setting/props activated
    parentCtx.setValue(v);
  };
  setFieldValueContext({ getValue, setValue })


  let resolvedSchema = $derived(schema
    ? evaluateNode<ResolvedSchema, UnresolvedSchema>(specStore.registry, schema, baseUri.getBaseUri())
    : null);

  let resolvedExamples: ExampleResolution[] = $derived(Object.entries(examples ?? {})
    .map(([exampleName, example]) => ({
      ...evaluateNode<ExampleObject, ReferenceObject>(specStore.registry, example, baseUri.getBaseUri()),
      exampleName,
    })))

</script>

{@render children({
  getValue,
  setValue,
  get resolvedExamples() {return resolvedExamples},
  get resolvedSchema() {return resolvedSchema},
})}
