import type { Schema } from '$lib/index.js';

/**
 * Génère une valeur d'exemple à partir d'un schéma résolu (au premier
 * niveau). Les `$ref` imbriquées ne peuvent pas être suivies ici : la
 * librairie ne les résout pas (cf. SchemaView.svelte) et n'expose aucune
 * fonction de résolution publique. On les matérialise donc par une chaîne
 * `"<$ref: ...>"` bien visible plutôt que de les faire disparaître.
 */
export function buildExampleValue(schema: Schema | undefined): unknown {
  if (!schema) return null;
  if (schema.$ref) return `<$ref non résolue: ${schema.$ref}>`;

  if (schema.examples?.length) return schema.examples[0];
  if (schema.default !== undefined) return schema.default;
  if (schema.const !== undefined) return schema.const;
  if (schema.enum?.length) return schema.enum[0];

  switch (schema.type) {
  case 'object': {
    const out: Record<string, unknown> = {};
    for (const [key, propSchema] of Object.entries(schema.properties ?? {})) {
      out[key] = buildExampleValue(propSchema);
    }
    return out;
  }
  case 'array':
    return schema.items ? [buildExampleValue(schema.items)] : [];
  case 'integer':
    return schema.minimum ?? 0;
  case 'number':
    return schema.minimum ?? 0;
  case 'boolean':
    return true;
  case 'string':
    return schema.format === 'date-time'
      ? '2024-01-01T00:00:00Z'
      : schema.format === 'date'
        ? '2024-01-01'
        : 'string';
  default:
    return null;
  }
}
