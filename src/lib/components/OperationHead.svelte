<script lang="ts">
  import { getOperationContext } from "$lib/contexts/OperationContext.svelte.js";
  import type { Snippet } from "svelte";

  interface Props {
    children: Snippet<[{
      open: boolean;
      toggleOpen: () => void;
    }]>;
  }
  let {
    children
  }: Props = $props()

  const ctx = getOperationContext();
</script>

{@render children({
  open: ctx.isOpen,
  toggleOpen: ctx.toggleOpen
})}
