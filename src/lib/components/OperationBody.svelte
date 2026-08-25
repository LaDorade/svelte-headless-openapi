<script lang="ts">
  import { getOperationContext } from "$lib/contexts/OperationContext.svelte.js";
  import type { Snippet } from "svelte";

  interface Tab {
    id: string;
    label: string;
  }
  interface Props {
    children: Snippet<[{
      activeTab: string;
      tabs: Tab[];
      switchTab: (t: string) => void;
    }]>;
  }
  let {
    children
  }: Props = $props()

  const ctx = getOperationContext();
</script>

{#if ctx.isOpen}
  {@render children({
    activeTab: ctx.activeTab,
    tabs: ctx.tabs,
    switchTab: ctx.switchTab
  })}
{/if}
