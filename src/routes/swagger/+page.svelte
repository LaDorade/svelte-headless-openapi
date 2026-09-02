<script lang="ts">
  import { Root } from '$lib/index.js';
  import type { OperationT, OperationTResolved } from '$lib/index.js';
  import { SvelteMap } from 'svelte/reactivity';
  import { sampleSpec } from './sample-spec.js';
  import { SwaggerAppState, setSwaggerAppState } from './appContext.svelte.js';
  import OperationRow from './OperationRow.svelte';
  import AuthDialog from './AuthDialog.svelte';

  const app = setSwaggerAppState(new SwaggerAppState());
  app.selectedServerUrl = sampleSpec.servers[0]?.url ?? '';

  let authOpen = $state(false);
  let filterText = $state('');
  let collapsedTags = $state(new Set<string>());


  function isResolvedOperation(op: OperationT): op is OperationTResolved {
    return op.opData.ok;
  }

  function toggleTag(name: string) {
    if (collapsedTags.has(name)) collapsedTags.delete(name);
    else collapsedTags.add(name);
  }

  interface TagGroup {
    name: string;
    description?: string;
    operations: OperationTResolved[];
  }
</script>

<svelte:head>
  <title>{sampleSpec.info.title}</title>
</svelte:head>

<Root spec={sampleSpec}>
  {#snippet loading()}
    <div class="flex h-screen items-center justify-center text-gray-400">Chargement de la spécification…</div>
  {/snippet}

  {#snippet error(err)}
    <div class="flex h-screen items-center justify-center text-rose-500">
      Erreur de chargement de la spécification : {err instanceof Error ? err.message : err}
    </div>
  {/snippet}

  {#snippet children({ resolvedOperations, spec })}
    {@const resolvedOps = resolvedOperations.filter(isResolvedOperation)}
    {@const groups = (() => {
      const byTag = new SvelteMap<string, OperationTResolved[]>();
      for (const op of resolvedOps) {
        const tags = op.opData.obj.tags?.length ? op.opData.obj.tags : ['default'];
        for (const t of tags) {
          if (!byTag.has(t)) byTag.set(t, []);
          byTag.get(t)!.push(op);
        }
      }
      const declared: TagGroup[] = (spec.tags ?? []).map((t) => ({
        name: t.name,
        description: t.description,
        operations: byTag.get(t.name) ?? [],
      }));
      const declaredNames = new Set(declared.map((g) => g.name));
      const extra: TagGroup[] = [...byTag.keys()]
        .filter((name) => !declaredNames.has(name))
        .map((name) => ({ name, operations: byTag.get(name)! }));
      return [...declared, ...extra].filter((g) => g.operations.length);
    })()}
    {@const filtered = filterText.trim()
      ? groups
        .map((g) => ({
          ...g,
          operations: g.operations.filter((op) =>
            `${op.path} ${op.opData.obj.summary ?? ''} ${g.name}`
              .toLowerCase()
              .includes(filterText.toLowerCase())),
        }))
        .filter((g) => g.operations.length)
      : groups}

    <div class="min-h-screen bg-[#f7f7f8]">
      <div class="flex items-center justify-between bg-[#1b1b1b] px-6 py-3">
        <span class="text-sm font-semibold tracking-wide text-white">
          API Explorer <span class="font-normal text-gray-400">— inspiré de Swagger UI, propulsé par svelte-headless-openapi</span>
        </span>
        <button
          type="button"
          class="rounded border border-gray-500 px-3 py-1 text-xs font-semibold text-white hover:bg-white/10"
          onclick={() => (authOpen = true)}
        >
          Authorize {app.authToken ? '✓' : ''}
        </button>
      </div>

      <header class="border-b border-gray-200 bg-white px-6 py-6">
        <div class="mx-auto max-w-5xl">
          <div class="flex flex-wrap items-baseline gap-3">
            <h1 class="text-3xl font-bold text-gray-900">{spec.info.title}</h1>
            <span class="rounded bg-gray-100 px-2 py-0.5 text-xs font-semibold text-gray-600">v{spec.info.version}</span>
            <span class="rounded bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-600">OAS {spec.openapi}</span>
          </div>
          {#if spec.info.summary}
            <p class="mt-1 text-sm font-medium text-gray-500">{spec.info.summary}</p>
          {/if}
          {#if spec.info.description}
            <p class="mt-2 max-w-3xl text-sm text-gray-600">{spec.info.description}</p>
          {/if}
          <div class="mt-2 flex gap-3 text-xs text-gray-400">
            {#if spec.info.contact?.url}<span>{spec.info.contact.name}</span>{/if}
            {#if spec.info.license}<span>Licence : {spec.info.license.name}</span>{/if}
          </div>

          {#if spec.servers?.length}
            <div class="mt-4 flex items-center gap-2">
              <label for="server-select" class="text-xs font-semibold text-gray-500">Serveur</label>
              <select
                id="server-select"
                class="rounded border border-gray-300 px-2 py-1 text-sm"
                bind:value={app.selectedServerUrl}
              >
                {#each spec.servers as server (server.url)}
                  <option value={server.url}>{server.url} {server.description ? `— ${server.description}` : ''}</option>
                {/each}
              </select>
            </div>
          {/if}
        </div>
      </header>

      <main class="mx-auto max-w-5xl px-6 py-6">
        <input
          type="text"
          placeholder="Filtrer par chemin, résumé ou tag…"
          class="mb-5 w-full rounded border border-gray-300 px-3 py-2 text-sm shadow-sm"
          bind:value={filterText}
        />

        {#each filtered as group (group.name)}
          <section class="mb-6">
            <button
              type="button"
              class="flex w-full items-baseline justify-between border-b border-gray-200 pb-1.5 text-left"
              onclick={() => toggleTag(group.name)}
            >
              <span class="flex items-baseline gap-2">
                <h2 class="text-lg font-semibold text-gray-800">{group.name}</h2>
                {#if group.description}<span class="text-xs text-gray-400">{group.description}</span>{/if}
              </span>
              <span class="text-xs text-gray-400">
                {group.operations.length} opération{group.operations.length > 1 ? 's' : ''}
                <span class="ml-1 inline-block transition-transform" class:rotate-180={collapsedTags.has(group.name)}>▾</span>
              </span>
            </button>

            {#if !collapsedTags.has(group.name)}
              <div class="mt-3 flex flex-col gap-2">
                {#each group.operations as op (`${op.method}:${op.path}`)}
                  <OperationRow operation={op} />
                {/each}
              </div>
            {/if}
          </section>
        {/each}

        {#if !filtered.length}
          <p class="text-sm text-gray-400 italic">Aucune opération ne correspond au filtre.</p>
        {/if}
      </main>
    </div>

    <AuthDialog open={authOpen} securitySchemes={sampleSpec.components.securitySchemes} onclose={() => (authOpen = false)} />
  {/snippet}
</Root>
