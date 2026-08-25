<script lang="ts">
  import { getOperationContext } from "$lib/contexts/OperationContext.svelte.js";

  import type { Snippet } from "svelte";
  import type { ParameterObject } from "../../types/oas.ts";

  interface Props {
    parameters?: (ParameterObject)[]
    children: Snippet<[{
      resolvedParams?: ParameterObject[];
    }]>;
  }
  let {
    parameters,
    children,
  }: Props = $props();

  const rootCtx = getOperationContext();

  // TODO: resolution step
</script>

{@render children({ resolvedParams: parameters })}
