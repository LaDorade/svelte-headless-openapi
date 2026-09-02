<script lang="ts">
  import { RequestBody, MediaType } from '$lib/index.js';
  import type { RequestBodyResolution } from '$lib/index.js';
  import SchemaView from './SchemaView.svelte';
  import { buildExampleValue } from './schemaExample.js';

  interface Props {
    resolution: RequestBodyResolution;
    tryItOut: boolean;
  }

  let { resolution, tryItOut }: Props = $props();

  let showSchema = $state(false);
</script>

{#if resolution.ok}
  {@const requestBodyObj = resolution.obj}
  <RequestBody requestBody={requestBodyObj}>
    {#snippet children({ getActiveMediaType, setActiveMediaType, resolvedMediaTypes })}
      {@const active = getActiveMediaType() || resolvedMediaTypes[0]?.name || ''}

      {#if requestBodyObj.required}
        <p class="mb-2 text-xs text-rose-500">Ce corps de requête est requis.</p>
      {/if}

      {#if resolvedMediaTypes.length > 1}
        <div class="mb-2 flex gap-1 border-b border-gray-200">
          {#each resolvedMediaTypes as mt (mt.name)}
            <button
              type="button"
              class={`px-3 py-1.5 text-xs font-medium ${active === mt.name ? 'border-b-2 border-indigo-500 text-indigo-600' : 'text-gray-500 hover:text-gray-700'}`}
              onclick={() => setActiveMediaType(mt.name)}
            >
              {mt.name}
            </button>
          {/each}
        </div>
      {/if}

      {#each resolvedMediaTypes as mt (mt.name)}
        {#if mt.name === active}
          {#if mt.ok}
            <MediaType name={mt.name} mediaType={mt.obj}>
              {#snippet children({ getValue, setValue, resolvedExamples, resolvedSchema })}
                <div class="flex items-center justify-between">
                  <div class="flex gap-3 text-xs">
                    <button type="button" class={!showSchema ? 'font-semibold text-indigo-600' : 'text-gray-500'} onclick={() => (showSchema = false)}>
                      Corps (JSON)
                    </button>
                    <button type="button" class={showSchema ? 'font-semibold text-indigo-600' : 'text-gray-500'} onclick={() => (showSchema = true)}>
                      Schéma
                    </button>
                  </div>
                  {#if tryItOut && resolvedSchema}
                    <button
                      type="button"
                      class="text-xs text-indigo-600 hover:underline"
                      onclick={() => setValue(JSON.stringify(buildExampleValue(resolvedSchema.obj), null, 2))}
                    >
                      Générer depuis le schéma
                    </button>
                  {/if}
                </div>

                {#if showSchema}
                  <div class="mt-2 rounded border border-gray-200 bg-gray-50 p-2">
                    {#if resolvedSchema}
                      <SchemaView schema={resolvedSchema.obj} />
                    {:else}
                      <span class="text-xs text-gray-400 italic">Aucun schéma pour ce media type.</span>
                    {/if}
                  </div>
                {:else}
                  <textarea
                    class="mt-2 h-40 w-full rounded border border-gray-300 bg-white p-2 font-mono text-xs disabled:bg-gray-50 disabled:text-gray-400"
                    placeholder={tryItOut ? '{ }' : 'Activez "Try it out" pour éditer le corps de la requête'}
                    disabled={!tryItOut}
                    value={getValue()}
                    oninput={(e) => setValue((e.target as HTMLTextAreaElement).value)}
                  ></textarea>
                {/if}

                {#if resolvedExamples.length}
                  <select
                    class="mt-1 w-full rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs disabled:text-gray-400"
                    disabled={!tryItOut}
                    onchange={(e) => {
                      const idx = Number((e.target as HTMLSelectElement).value);
                      const ex = resolvedExamples[idx];
                      if (ex?.ok) setValue(JSON.stringify(ex.obj.value ?? ex.obj.dataValue ?? '', null, 2));
                    }}
                  >
                    <option value="">Choisir un exemple…</option>
                    {#each resolvedExamples as ex, i (ex.exampleName)}
                      <option value={i}>{ex.exampleName}{ex.ok && ex.obj.summary ? ` — ${ex.obj.summary}` : ''}</option>
                    {/each}
                  </select>
                {/if}
              {/snippet}
            </MediaType>
          {:else}
            <p class="text-xs text-amber-700">⚠ Media type non résolu ({mt.status})</p>
          {/if}
        {/if}
      {/each}
    {/snippet}
  </RequestBody>
{:else}
  <p class="text-xs text-amber-700">
    ⚠ Corps de requête non résolu ({resolution.status})
    {#if resolution.obj?.$ref}<code class="ml-1">{resolution.obj.$ref}</code>{/if}
  </p>
{/if}
