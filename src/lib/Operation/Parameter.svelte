<script lang="ts">
  import { getOperationContext } from "$lib/contexts/OperationContext.svelte.js";
  import { getBaseUriContext, getRegistryContext } from "$lib/contexts/registry.svelte.js";
  import { setFieldValueContext } from "$lib/contexts/FieldContext.svelte.js";
  import { evaluateNode, type ResolutionResult } from "$lib/resolution/resolveObject.js";

  import type { Snippet } from "svelte";
  import type { ExampleObject, ParameterObject } from "../../types/oas.ts";
  import type { ResolvedSchema, UnresolvedSchema } from "../../types/index.ts";


  interface Props {
    parameter: ParameterObject;
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
      examples: Record<string, ResolutionResult<ExampleObject>>;
      schema: ResolutionResult<ResolvedSchema, UnresolvedSchema> | null;
    }]>
  }
  let {
    parameter,
    children
  }: Props = $props()

  const operation = getOperationContext();
  const registry = getRegistryContext()
  const baseUri = getBaseUriContext()

  const getValue = () => operation.request.params[parameter.in][parameter.name] ?? '';
  const setValue = (v: string) => (operation.request.params[parameter.in][parameter.name] = v)
  setFieldValueContext({ getValue, setValue })

  let {schema, examples} = $derived(parameter);
  let resolvedSchema = $derived(schema ? evaluateNode<ResolvedSchema, UnresolvedSchema>(registry, schema, baseUri.baseUri) : null)
</script>


{@render children({getValue, setValue, examples, schema: resolvedSchema})}
