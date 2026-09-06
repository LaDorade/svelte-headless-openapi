import { evaluateNodeCore } from './resolveObject.js';

import type { Registry } from './Registry.js';
import type { MediaTypeObject, ReferenceObject } from '$lib/types/oas.js';
import type { MediaTypeResolution } from '$lib/types/index.js';

export function resolveMediaTypes(
  registry: Registry,
  content: Record<string, MediaTypeObject | ReferenceObject> | undefined,
  baseUri: string,
): MediaTypeResolution[] {
  return Object.entries(content ?? {}).map(([contentType, mediaType]) => ({
    ...evaluateNodeCore<MediaTypeObject, ReferenceObject>(registry, mediaType, baseUri),
    contentType,
  }));
}
