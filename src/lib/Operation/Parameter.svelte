<script lang="ts">
  import { getOperationContext } from '$lib/contexts/OperationContext.svelte.js';
  import { setFieldValueContext } from '$lib/contexts/FieldContext.svelte.js';
  import { evaluateNode } from '$lib/resolution/resolveObject.js';
  import { getSpecContext } from '$lib/core/specStore.svelte.js';
  import { getBaseUriContext } from '$lib/contexts/baseUriContext.svelte.js';

  import type { Snippet } from 'svelte';
  import type { ExampleObject, ParameterObject, ReferenceObject } from '$lib/types/oas.js';
  import type { ExampleResolution, ResolvedSchema, SchemaResolution, UnresolvedSchema } from '$lib/types/index.js';


  interface Props {
    parameter: ParameterObject;
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
      resolvedExamples: ExampleResolution[];
      resolvedSchema: SchemaResolution | null;
    }]>
  }

  let {
    parameter,
    children,
  }: Props = $props()

  const specStore = getSpecContext()
  const operation = getOperationContext();
  const baseUri = getBaseUriContext()

  const getValue = () => operation.request.params[parameter.in][parameter.name] ?? '';
  const setValue = (v: string) => (operation.request.params[parameter.in][parameter.name] = v)
  setFieldValueContext({ getValue, setValue })


  let {schema, examples} = $derived(parameter);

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
