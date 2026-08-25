<script lang="ts">
  import { getFieldValueContext } from "$lib/contexts/FieldContext.svelte.js";
  import type { Snippet } from "svelte";

  interface Props {
    children: Snippet<[{
      getValue: () => string;
      setValue: (v: string) => void;
    }]>
  }
  let {
    children
  }: Props = $props();

  const ctx = getFieldValueContext();
</script>

{@render children(ctx)}
