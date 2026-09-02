<script lang="ts">
  import { Parameter } from '$lib/index.js';
  import type { ParameterResolution } from '$lib/index.js';
  import SchemaView from './SchemaView.svelte';

  interface Props {
    resolution: ParameterResolution;
    tryItOut: boolean;
  }

  let { resolution, tryItOut }: Props = $props();

  function inputType(type: string | undefined, format: string | undefined): string {
    if (type === 'integer' || type === 'number') return 'number';
    if (format === 'date') return 'date';
    if (format === 'date-time') return 'datetime-local';
    if (format === 'password') return 'password';
    return 'text';
  }
</script>

{#if resolution.ok}
  {@const parameter = resolution.obj}
  <Parameter parameter={parameter}>
    {#snippet children({ getValue, setValue, resolvedExamples, resolvedSchema })}
      <tr class="border-b border-gray-100 align-top last:border-b-0">
        <td class="w-1/4 py-2 pr-3">
          <div class="flex items-center gap-1.5">
            <code class="text-sm font-semibold text-gray-800">{parameter.name}</code>
            {#if parameter.required}<span class="text-xs text-rose-500" title="Requis">*</span>{/if}
          </div>
          <div class="mt-0.5 text-xs text-gray-400">
            ({parameter.in})
            {#if parameter.deprecated}<span class="text-amber-600">déprécié</span>{/if}
          </div>
          {#if parameter.description}
            <p class="mt-1 text-xs text-gray-500">{parameter.description}</p>
          {/if}
          {#if resolvedSchema}
            <div class="mt-1">
              <SchemaView schema={resolvedSchema.ok ? resolvedSchema.obj : resolvedSchema.obj} />
            </div>
          {:else if parameter.content}
            <p class="mt-1 text-xs text-amber-600">
              ⚠ Paramètre défini via <code>content</code> : non géré par le composant &lt;Parameter&gt; (ni par
              l'initialisation des valeurs par défaut de la librairie).
            </p>
          {/if}
        </td>
        <td class="py-2">
          {#if resolvedSchema?.ok && resolvedSchema.obj.enum}
            <select
              class="w-full rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-50 disabled:text-gray-400"
              disabled={!tryItOut}
              value={getValue()}
              onchange={(e) => setValue((e.target as HTMLSelectElement).value)}
            >
              <option value="">—</option>
              {#each resolvedSchema.obj.enum as opt (opt)}
                <option value={opt}>{opt}</option>
              {/each}
            </select>
          {:else if resolvedSchema?.ok && resolvedSchema.obj.type === 'boolean'}
            <select
              class="w-full rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-50 disabled:text-gray-400"
              disabled={!tryItOut}
              value={getValue()}
              onchange={(e) => setValue((e.target as HTMLSelectElement).value)}
            >
              <option value="">—</option>
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          {:else}
            <input
              class="w-full rounded border border-gray-300 px-2 py-1 text-sm disabled:bg-gray-50 disabled:text-gray-400"
              type={inputType(resolvedSchema?.ok ? resolvedSchema.obj.type : undefined, resolvedSchema?.ok ? resolvedSchema.obj.format : undefined)}
              placeholder={resolvedSchema?.ok && resolvedSchema.obj.type === 'array' ? 'val1,val2 (les tableaux ne sont pas modélisés par la librairie)' : parameter.name}
              disabled={!tryItOut}
              value={getValue()}
              oninput={(e) => setValue((e.target as HTMLInputElement).value)}
            />
          {/if}

          {#if resolvedExamples.length}
            <select
              class="mt-1 w-full rounded border border-gray-200 bg-gray-50 px-2 py-1 text-xs disabled:text-gray-400"
              disabled={!tryItOut}
              onchange={(e) => {
                const idx = Number((e.target as HTMLSelectElement).value);
                const ex = resolvedExamples[idx];
                if (ex?.ok) setValue(String(ex.obj.value ?? ex.obj.dataValue ?? ''));
              }}
            >
              <option value="">Choisir un exemple…</option>
              {#each resolvedExamples as ex, i (ex.exampleName)}
                <option value={i}>{ex.exampleName}{ex.ok && ex.obj.summary ? ` — ${ex.obj.summary}` : ''}</option>
              {/each}
            </select>
          {/if}
        </td>
      </tr>
    {/snippet}
  </Parameter>
{:else}
  <tr class="border-b border-gray-100">
    <td colspan="2" class="py-2 text-xs text-amber-700">
      ⚠ Paramètre non résolu ({resolution.status}){#if 'error' in resolution}: {resolution.error}{/if}
      {#if resolution.obj?.$ref}<code class="ml-1">{resolution.obj.$ref}</code>{/if}
    </td>
  </tr>
{/if}
