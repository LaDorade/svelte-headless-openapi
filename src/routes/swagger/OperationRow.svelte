<script lang="ts">
  import { Operation } from '$lib/index.js';
  import type { OperationTResolved } from '$lib/index.js';
  import MethodBadge from './MethodBadge.svelte';
  import ParamField from './ParamField.svelte';
  import RequestBodyPanel from './RequestBodyPanel.svelte';
  import ResponsesPanel from './ResponsesPanel.svelte';
  import { executeOperation, tryPrettyJson, type ExecuteResult, type RequestParams } from './execute.js';
  import { getSwaggerAppState } from './appContext.svelte.js';

  interface Props {
    operation: OperationTResolved;
  }

  interface OperationRequestState {
    body: { value: string; mediaType: string };
    params: RequestParams;
  }

  let { operation }: Props = $props();

  const app = getSwaggerAppState();

  let opKey = $derived(`${operation.method}:${operation.path}`);
  let tryItOut = $derived(app.isTryItOut(opKey));

  let liveResult = $state<ExecuteResult | null>(null);
  let executing = $state(false);

  function statusBoxColor(status: number | undefined): string {
    if (status === undefined) return 'border-gray-300 bg-gray-50';
    if (status >= 200 && status < 300) return 'border-emerald-300 bg-emerald-50';
    if (status >= 400) return 'border-rose-300 bg-rose-50';
    return 'border-amber-300 bg-amber-50';
  }

  async function runExecute(request: OperationRequestState) {
    executing = true;
    liveResult = null;
    try {
      liveResult = await executeOperation({
        baseUrl: app.selectedServerUrl,
        path: operation.path,
        method: operation.method,
        params: request.params,
        bodyValue: request.body.value,
        bodyMediaType: request.body.mediaType,
        authToken: app.authToken,
      });
    } finally {
      executing = false;
    }
  }
</script>

<Operation operation={operation}>
  {#snippet children({ open, request, resolvedParameters, resolvedRequestBody, resolvedResponses, toggleOpen })}
    <div class="overflow-hidden rounded-lg border border-gray-200 bg-white shadow-sm">
      <button
        type="button"
        class="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50"
        onclick={toggleOpen}
      >
        <MethodBadge method={operation.method} />
        <code class="text-sm font-semibold text-gray-800">{operation.path}</code>
        <span class="flex-1 truncate text-sm text-gray-500">{operation.opData.obj.summary ?? ''}</span>
        {#if operation.opData.obj.deprecated}
          <span class="rounded bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-700">deprecated</span>
        {/if}
        {#if operation.opData.obj.security}
          <span title="Sécurité requise sur cette opération">🔒</span>
        {/if}
        <span class="text-gray-400 transition-transform" class:rotate-180={open}>▾</span>
      </button>

      {#if open}
        <div class="border-t border-gray-100 px-4 py-4">
          {#if operation.opData.obj.description}
            <p class="mb-3 text-sm text-gray-600">{operation.opData.obj.description}</p>
          {/if}

          <div class="mb-3 flex items-center gap-2">
            <button
              type="button"
              class={`rounded px-3 py-1.5 text-xs font-semibold ${tryItOut ? 'bg-gray-200 text-gray-700' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}
              onclick={() => app.toggleTryItOut(opKey)}
            >
              {tryItOut ? 'Annuler' : 'Try it out'}
            </button>
            {#if tryItOut}
              <button
                type="button"
                class="rounded bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                disabled={executing}
                onclick={() => runExecute(request)}
              >
                {executing ? 'Exécution…' : 'Execute'}
              </button>
            {/if}
          </div>

          {#if resolvedParameters.length}
            <section class="mb-4">
              <h4 class="mb-1 text-xs font-bold tracking-wide text-gray-400 uppercase">Paramètres</h4>
              <table class="w-full border-collapse">
                <tbody>
                  {#each resolvedParameters as p, i (i)}
                    <ParamField resolution={p} tryItOut={tryItOut} />
                  {/each}
                </tbody>
              </table>
            </section>
          {/if}

          {#if resolvedRequestBody}
            <section class="mb-4">
              <h4 class="mb-1 text-xs font-bold tracking-wide text-gray-400 uppercase">Corps de la requête</h4>
              <RequestBodyPanel resolution={resolvedRequestBody} tryItOut={tryItOut} />
            </section>
          {/if}

          {#if liveResult}
            <section class="mb-4">
              <h4 class="mb-1 text-xs font-bold tracking-wide text-gray-400 uppercase">Requête envoyée (curl)</h4>
              <pre class="overflow-x-auto rounded bg-gray-900 p-2 text-xs text-gray-100">{liveResult.curl}</pre>

              <h4 class="mt-3 mb-1 text-xs font-bold tracking-wide text-gray-400 uppercase">Réponse du serveur</h4>
              <div class={`rounded border p-2 ${statusBoxColor(liveResult.status)}`}>
                {#if liveResult.ok}
                  <div class="flex flex-wrap items-center gap-2 text-xs">
                    <span class="font-mono font-semibold">{liveResult.status} {liveResult.statusText}</span>
                    <span class="text-gray-500">{liveResult.durationMs.toFixed(0)} ms</span>
                    <span class="text-gray-500">{liveResult.requestUrl}</span>
                  </div>
                  {#if liveResult.responseHeaders?.length}
                    <div class="mt-1 text-xs text-gray-500">
                      {#each liveResult.responseHeaders as [name, value] (name)}
                        <div><code>{name}</code>: {value}</div>
                      {/each}
                    </div>
                  {/if}
                  <pre class="mt-2 max-h-72 overflow-auto rounded bg-white p-2 text-xs">{tryPrettyJson(liveResult.responseBody ?? '')}</pre>
                {:else}
                  <p class="text-xs text-rose-700">⚠ Échec réseau : {liveResult.networkError}</p>
                {/if}
              </div>
            </section>
          {/if}

          {#if resolvedResponses.length}
            <section>
              <h4 class="mb-1 text-xs font-bold tracking-wide text-gray-400 uppercase">Réponses documentées</h4>
              <ResponsesPanel responses={resolvedResponses} />
            </section>
          {/if}
        </div>
      {/if}
    </div>
  {/snippet}
</Operation>
