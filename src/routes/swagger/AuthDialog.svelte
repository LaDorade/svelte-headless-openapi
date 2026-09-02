<script lang="ts">
  import { getSwaggerAppState } from './appContext.svelte.js';

  interface SecurityScheme {
    type: string;
    scheme?: string;
    description?: string;
  }

  interface Props {
    open: boolean;
    securitySchemes: Record<string, SecurityScheme> | undefined;
    onclose: () => void;
  }

  let { open, securitySchemes, onclose }: Props = $props();

  const app = getSwaggerAppState();

  let tokenDraft = $state(app.authToken);

  function apply() {
    app.authToken = tokenDraft;
    onclose();
  }
</script>

{#if open}
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
    <div class="w-full max-w-md rounded-lg bg-white p-5 shadow-xl">
      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-lg font-semibold text-gray-800">Authorize</h3>
        <button type="button" class="text-gray-400 hover:text-gray-600" onclick={onclose}>✕</button>
      </div>

      {#if !securitySchemes || !Object.keys(securitySchemes).length}
        <p class="text-sm text-gray-500">Aucun schéma de sécurité déclaré dans cette spécification.</p>
      {:else}
        {#each Object.entries(securitySchemes) as [name, scheme] (name)}
          <div class="mb-4 border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
            <p class="text-sm font-semibold text-gray-700">{name}</p>
            <p class="mb-2 text-xs text-gray-500">{scheme.description ?? ''}</p>
            {#if scheme.type === 'http' && scheme.scheme === 'bearer'}
              <label class="mb-1 block text-xs text-gray-500" for="token-input">Jeton (Bearer)</label>
              <input
                id="token-input"
                type="text"
                class="w-full rounded border border-gray-300 px-2 py-1.5 text-sm"
                placeholder="jeton..."
                bind:value={tokenDraft}
              />
            {:else}
              <p class="text-xs text-amber-600">
                ⚠ Type <code>{scheme.type}{scheme.scheme ? `/${scheme.scheme}` : ''}</code> non pris en charge par
                cette page de démonstration (seul http/bearer est câblé jusqu'à l'exécution de la requête).
              </p>
            {/if}
          </div>
        {/each}
      {/if}

      <div class="mt-2 flex justify-end gap-2">
        <button type="button" class="rounded px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100" onclick={onclose}>
          Fermer
        </button>
        <button type="button" class="rounded bg-indigo-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-indigo-700" onclick={apply}>
          Enregistrer
        </button>
      </div>
    </div>
  </div>
{/if}
