<script lang="ts">
  import { getOperationContext } from '$lib/contexts/OperationContext.svelte.js';
  import { setMediaTypeContext } from '$lib/contexts/mediaTypeContext.svelte.js';
  import { getSpecContext } from '$lib/contexts/SpecContext.svelte.js';
  import { resolveExamples } from '$lib/resolution/resolveExamples.js';

  import type { Snippet } from 'svelte';
  import type { ParameterObject } from '$lib/types/oas.js';
  import type { ExampleResolution, ResolvedSchema, SchemaResolution, UnresolvedSchema } from '$lib/types/index.js';


  interface Props {
    parameter: ParameterObject;
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
      exampleResolutions: ExampleResolution[];
      schemaResolution: SchemaResolution | null;
    }]>
  }

  let {
    parameter,
    children,
  }: Props = $props()

  const specContext = getSpecContext()
  const operation = getOperationContext();

  const getValue = () => operation.request.params[parameter.in][parameter.name] ?? '';
  const setValue = (v: string) => (operation.request.params[parameter.in][parameter.name] = v)
  setMediaTypeContext({ getValue, setValue })


  let {schema, examples} = $derived(parameter);

  let schemaResolution = $derived(specContext.evaluateNode<ResolvedSchema, UnresolvedSchema>(schema));

  let exampleResolutions: ExampleResolution[] = $derived(
    resolveExamples(specContext.registry, examples, specContext.baseUri));
</script>


{@render children({
  getValue,
  setValue,
  get exampleResolutions() {return exampleResolutions},
  get schemaResolution() {return schemaResolution},
})}
