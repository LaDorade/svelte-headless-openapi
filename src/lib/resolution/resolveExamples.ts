import { evaluateNodeCore } from './resolveObject.js';

import type { Registry } from './Registry.js';
import type { ExampleObject, ReferenceObject } from '$lib/types/oas.js';
import type { ExampleResolution } from '$lib/types/index.js';

export function resolveExamples(
  registry: Registry,
  examples: Record<string, ExampleObject | ReferenceObject> | undefined,
  baseUri: string,
): ExampleResolution[] {
  return Object.entries(examples ?? {}).map(([exampleName, example]) => ({
    ...evaluateNodeCore<ExampleObject, ReferenceObject>(registry, example, baseUri),
    exampleName,
  }));
}
