<script lang="ts">
  import { RequestBody, MediaType } from '$lib/index.js';
  import type { ResponseResolution } from '$lib/index.js';
  import SchemaView from './SchemaView.svelte';

  interface Props {
    responses: ResponseResolution[];
  }

  let { responses }: Props = $props();

  function statusColor(code: string): string {
    if (code === 'default') return 'text-gray-600 bg-gray-100';
    const n = Number(code);
    if (n >= 200 && n < 300) return 'text-emerald-700 bg-emerald-50';
    if (n >= 300 && n < 400) return 'text-sky-700 bg-sky-50';
    if (n >= 400 && n < 500) return 'text-amber-700 bg-amber-50';
    if (n >= 500) return 'text-rose-700 bg-rose-50';
    return 'text-gray-600 bg-gray-100';
  }
</script>

<div class="divide-y divide-gray-100">
  {#each responses as response (response.code)}
    <div class="py-2.5">
      <div class="flex items-start gap-3">
        <span class={`shrink-0 rounded px-2 py-0.5 font-mono text-xs font-semibold ${statusColor(response.code)}`}>
          {response.code}
        </span>
        <div class="min-w-0 flex-1">
          {#if response.ok}
            {@const respObj = response.obj}
            <p class="text-sm text-gray-700">{respObj.description}</p>

            {#if respObj.headers && Object.keys(respObj.headers).length}
              <div class="mt-1 text-xs text-gray-500">
                En-têtes :
                {#each Object.entries(respObj.headers) as [headerName, header] (headerName)}
                  <code class="ml-1 rounded bg-gray-100 px-1">{headerName}</code>
                  {#if '$ref' in header}<span class="text-amber-600">(⚠ $ref non résolue, pas de composant &lt;Header&gt; dans la librairie)</span>{/if}
                {/each}
              </div>
            {/if}

            {#if respObj.content && Object.keys(respObj.content).length}
              <!--
                Astuce headless : la librairie n'expose pas de composant dédié à la
                résolution du `content` d'une réponse. On réutilise <RequestBody>,
                qui ne fait rien d'autre que résoudre un `Record<string, MediaTypeObject>`
                — sémantiquement trompeur (props nommés "requestBody"), mais ça marche
                car le composant est en réalité générique.
              -->
              <div class="mt-2 rounded border border-gray-200 bg-gray-50 p-2">
                <RequestBody requestBody={{ content: respObj.content }}>
                  {#snippet children({ resolvedMediaTypes })}
                    {#each resolvedMediaTypes as mt (mt.name)}
                      <div class="mb-1 text-xs font-semibold text-gray-500">{mt.name}</div>
                      {#if mt.ok}
                        <MediaType name={mt.name} mediaType={mt.obj}>
                          {#snippet children({ resolvedSchema })}
                            {#if resolvedSchema}
                              <SchemaView schema={resolvedSchema.obj} />
                            {/if}
                          {/snippet}
                        </MediaType>
                      {:else}
                        <span class="text-xs text-amber-700">⚠ media type non résolu ({mt.status})</span>
                      {/if}
                    {/each}
                  {/snippet}
                </RequestBody>
              </div>
            {/if}
          {:else}
            <p class="text-xs text-amber-700">
              ⚠ Réponse non résolue ({response.status})
              {#if response.obj?.$ref}<code class="ml-1">{response.obj.$ref}</code>{/if}
            </p>
          {/if}
        </div>
      </div>
    </div>
  {/each}
</div>
