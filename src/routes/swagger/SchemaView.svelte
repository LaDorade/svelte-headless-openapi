<script lang="ts">
  import type { Schema } from '$lib/index.js';
  import SchemaView from './SchemaView.svelte';

  interface Props {
    schema: Schema;
    name?: string;
    required?: boolean;
    depth?: number;
  }

  let { schema, name, required = false, depth = 0 }: Props = $props();

  // La librairie ne résout QUE la référence de tête d'un noeud (voir la
  // JSDoc de `evaluateNode`) : un `$ref` niché dans `properties`/`items`
  // arrive donc ici tel quel, jamais suivi. On l'affiche comme tel.
  let isUnresolvedRef = $derived(!!schema?.$ref);

  let properties = $derived(Object.entries(schema?.properties ?? {}));
  let requiredSet = $derived(new Set(schema?.required ?? []));
</script>

<div class="text-sm" style={`margin-left: ${depth > 0 ? '0.25rem' : '0'}`}>
  {#if !schema}
    <span class="text-gray-400 italic">(aucun schéma)</span>
  {:else if isUnresolvedRef}
    <div class="flex flex-wrap items-center gap-1.5">
      {#if name}<code class="text-fuchsia-700">{name}</code>{/if}
      {#if required}<span class="text-rose-500 text-xs">*</span>{/if}
      <span
        class="inline-flex items-center gap-1 rounded border border-dashed border-amber-400 bg-amber-50 px-1.5 py-0.5 text-xs text-amber-700"
        title="Cette référence imbriquée n'est pas résolue par la librairie (evaluateNode ne suit que la tête d'un noeud)"
      >
        ⚠ $ref non résolue : <code>{schema.$ref}</code>
      </span>
    </div>
  {:else}
    <div class="flex flex-wrap items-baseline gap-1.5">
      {#if name}<code class="font-semibold text-fuchsia-700">{name}</code>{/if}
      {#if required}<span class="text-rose-500 text-xs" title="Champ requis">*</span>{/if}
      <span class="rounded bg-gray-100 px-1.5 py-0.5 text-xs font-mono text-gray-600">
        {schema.type ?? 'any'}{schema.format ? `<${schema.format}>` : ''}
      </span>
      {#if schema.enum}
        <span class="text-xs text-gray-500">enum: {schema.enum.map((v) => `"${v}"`).join(' | ')}</span>
      {/if}
      {#if schema.default !== undefined}
        <span class="text-xs text-gray-500">défaut: <code>{JSON.stringify(schema.default)}</code></span>
      {/if}
      {#if schema.minimum !== undefined || schema.maximum !== undefined}
        <span class="text-xs text-gray-500">
          [{schema.minimum ?? '-∞'} .. {schema.maximum ?? '+∞'}]
        </span>
      {/if}
    </div>

    {#if schema.description}
      <p class="mt-0.5 text-xs text-gray-500">{schema.description}</p>
    {/if}

    {#if schema.type === 'object' && properties.length}
      <div class="mt-1.5 border-l border-gray-200 pl-3">
        {#each properties as [propName, propSchema] (propName)}
          <div class="py-1">
            <SchemaView schema={propSchema} name={propName} required={requiredSet.has(propName)} depth={depth + 1} />
          </div>
        {/each}
      </div>
    {:else if schema.type === 'array' && schema.items}
      <div class="mt-1.5 border-l border-gray-200 pl-3">
        <span class="text-xs text-gray-500">Éléments du tableau :</span>
        <SchemaView schema={schema.items} depth={depth + 1} />
      </div>
    {/if}
  {/if}
</div>
