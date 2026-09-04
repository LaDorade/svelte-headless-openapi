import type { ResolvedSchema, UnresolvedSchema } from '$lib/types/index.js';
import type {
  HeaderObject,
  MediaTypeObject,
  ParameterObject,
  ReferenceObject,
  RequestBodyObject,
  ResponseObject,
} from '$lib/types/oas.js'
import type { Registry } from './Registry.ts';

export const resolutionType = [
  'inline',
  'resolved',
  'maxDepth',
  'unresolved',
  'circular',
  'skipped',
] as const;

export type ResolutionStatus = typeof resolutionType[number];

export type ConcretTypes =
| ParameterObject
| ResponseObject
| RequestBodyObject
| MediaTypeObject
| HeaderObject
| ResolvedSchema

export type ReferenceTypes =
| ReferenceObject
| UnresolvedSchema

export type ResolutionResult<
  Concrete extends ConcretTypes,
  Ref extends ReferenceTypes = ReferenceTypes
> = { name?: string; } & (
| { status: 'inline';     obj: Concrete, ok: true,  origin: Concrete }
| { status: 'resolved';   obj: Concrete, ok: true,  origin: Ref, ref: string }
| { status: 'maxDepth';   obj: Ref,      ok: false, origin: Ref }
| { status: 'unresolved'; obj: Ref,      ok: false, origin: Ref, error: string }
| { status: 'circular';   obj: Ref,      ok: false, origin: Ref }
| { status: 'skipped';    obj: Ref,      ok: false, origin: Ref }
)

interface EvaluationOption {
  follow?: boolean;
  maxFollow?: number | 'untilCircular';
}


/**
 * Evaluate a note (openAPI Object), following `$ref` if present
 * This will NOT resolve inner `$ref`s (like in 'items' or 'properties')
 * Inline objects (a.k.a. without `$ref`) are returned instantly with metadata
 */
export function evaluateNodeCore<
  Concrete extends ConcretTypes,
  Ref extends ReferenceTypes = ReferenceTypes
>(
  registry: Registry,
  node: Concrete | Ref,
  currentBaseUri: string,
  options?: EvaluationOption,
): ResolutionResult<Concrete, Ref> {
  const opt = {
    follow: options?.follow ?? true,
    maxFollow: options?.maxFollow ?? 1,
  };

  return goEvaluateNodeCore<Concrete, Ref>(registry, node, currentBaseUri, opt, {
    seenRefs: new Set(),
  });
}

function goEvaluateNodeCore<
  Concrete extends ConcretTypes,
  Ref extends ReferenceTypes = ReferenceTypes
>(
  registry: Registry,
  node: Concrete | Ref,
  currentBaseUri: string,
  options: Required<EvaluationOption>,
  context: { seenRefs: Set<string> },
): ResolutionResult<Concrete, Ref> {
  // inline objects
  if (!('$ref' in node) || !node.$ref) {
    return {
      ok: true,
      status: 'inline',
      obj: node as Concrete,
      origin: node as Concrete,
    }
  }

  /* after that, we are SURE that obj is a ref */

  if (!options.follow) {
    return {
      ok: false,
      status: 'skipped',
      origin: node,
      obj: node,
    }
  }

  const origin = node;
  const absoluteUri = new URL(node.$ref, currentBaseUri).href;
  const resolvedRef = registry.get(absoluteUri);

  if (!resolvedRef.ok) {
    return {
      ok: false,
      status: 'unresolved',
      obj: node,
      origin: origin as Ref,
      error: resolvedRef.error,
      name: resolvedRef.name,
    }
  }

  if (options.maxFollow === 'untilCircular' && context.seenRefs.has(absoluteUri)) {
    return {
      ok: false,
      status: 'circular',
      obj: node,
      origin: origin as Ref,
      name: resolvedRef.name,
    }
  } else {
    context.seenRefs.add(absoluteUri);
  }


  if (typeof options.maxFollow === 'number' && options.maxFollow <= 0) {
    return {
      status: 'maxDepth',
      origin: origin as Ref,
      obj: node,
      ok: false,
      name: resolvedRef.name,
    }
  }

  const resolved = goEvaluateNodeCore<Concrete, Ref>(
    registry,
    resolvedRef.obj as Concrete | Ref,
    absoluteUri,
    {
      follow: true,
      maxFollow: typeof options.maxFollow === 'number'
        ? options.maxFollow - 1
        : 'untilCircular',
    },
    context,
  );

  // found leaf
  if (resolved.status === 'inline') {
    return {
      ok: true,
      status: 'resolved',
      obj: resolved.obj,
      origin: origin as Ref,
      name: resolvedRef.name,
      ref: resolvedRef.ref,
    }
  }

  return {
    ...resolved,
    origin: origin as Ref,
    name: resolved.name ?? resolvedRef.name,
  }
}
