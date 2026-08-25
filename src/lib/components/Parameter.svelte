<script lang="ts">
  import { setFieldValueContext } from "$lib/contexts/FieldContext.svelte.js";
  import { getOperationContext } from "$lib/contexts/OperationContext.svelte.js";
  import type { Snippet } from "svelte";
  import type { ParameterObject } from "../../types/oas.ts";

  interface Props {
    param: ParameterObject;
    children: Snippet;
  }
  let {
    param,
    children
  }: Props = $props();

  const rootCtx = getOperationContext();
  setFieldValueContext({
    getValue() {
      return rootCtx.request.params[param.in]?.[param.name] ?? ''
    },
    setValue: (v: string) => rootCtx.request.params[param.in][param.name] = v,
  })
</script>

{@render children()}
