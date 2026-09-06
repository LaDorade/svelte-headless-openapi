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

export type ConcreteTypes =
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
  C extends ConcreteTypes,
  R extends ReferenceTypes,
> =
  { name?: string; } & (
| { status: 'inline';     obj: C, ok: true,  origin: C }
| { status: 'resolved';   obj: C, ok: true,  origin: R, ref: string }
| { status: 'maxDepth';   obj: R, ok: false, origin: R }
| { status: 'unresolved'; obj: R, ok: false, origin: R, error: string }
| { status: 'circular';   obj: R, ok: false, origin: R }
| { status: 'skipped';    obj: R, ok: false, origin: R }
)

const ABSOLUTE_FOLLOW_LIMIT = 100;
function goEvaluateNodeCore<
  Concrete extends ConcreteTypes,
  Ref extends ReferenceTypes = ReferenceTypes
>(
  registry: Registry,
  node: Concrete | Ref,
  baseUri: string,
  follow: false | number | 'untilCircular' = 1,
): ResolutionResult<Concrete, Ref> {

  const origin = node;
  const seenRefs = new Set<string>();
  let name: string | undefined;
  let ref: string | undefined;


  let depth = 0;
  let absoluteLimitReached = false;
  let currentNode = node;
  let currentBaseUri = baseUri;
  while(!absoluteLimitReached) {
    // leaf, no more ref to follow
    if (!('$ref' in currentNode)) {
      if (seenRefs.size > 0) {
        return {
          ok: true,
          status: 'resolved',
          obj: currentNode,
          origin: origin as Ref,
          name,
          ref: ref!,
        }
      }
      return {
        ok: true,
        status: 'inline',
        obj: currentNode,
        origin: origin as Concrete,
      }
    }

    /* after that, we are SURE that obj is a ref */

    if (follow === false) {
      return {
        ok: false,
        status: 'skipped',
        origin: origin as Ref,
        obj: currentNode as Ref,
      }
    }


    const followLimitReached = typeof follow === 'number' && depth >= follow;
    if (followLimitReached) {
      break;
    }


    const absoluteUri = new URL(currentNode.$ref, currentBaseUri).href;
    const resolvedRef = registry.get(absoluteUri);

    if (!resolvedRef.ok) {
      return {
        ok: false,
        status: 'unresolved',
        obj: currentNode,
        origin: origin as Ref,
        name: resolvedRef.name ?? name,
        error: resolvedRef.error,
      }
    }
    if (follow === 'untilCircular' && seenRefs.has(absoluteUri)) {
      return {
        ok: false,
        status: 'circular',
        obj: currentNode,
        origin: origin as Ref,
        name: resolvedRef.name ?? name,
      }
    }


    seenRefs.add(absoluteUri);
    name = resolvedRef.name; // Will give the most "profound" name
    ref = resolvedRef.ref; // Will give the most "profound" ref
    // TODO: set real baseUri
    currentBaseUri = baseUri;

    currentNode = resolvedRef.obj as Concrete | Ref;
    depth += 1;
    absoluteLimitReached = depth >= ABSOLUTE_FOLLOW_LIMIT;
  } // end while


  return {
    ok: false,
    status: 'maxDepth',
    obj: currentNode as Ref,
    origin: origin as Ref,
    name,
  }
}

interface EvaluationOption {
  follow?: boolean;
  maxFollow?: number | 'untilCircular';
}

/**
 * Evaluate a node (openAPI Object), following `$ref` if present
 * This will NOT resolve inner `$ref`s (like in 'items' or 'properties')
 * Inline objects (a.k.a. without `$ref`) are returned instantly with metadata
 */
export function evaluateNodeCore<
  Concrete extends ConcreteTypes,
  Ref extends ReferenceTypes = ReferenceTypes
>(
  registry: Registry,
  node: Concrete | Ref,
  currentBaseUri: string,
  options?: EvaluationOption,
): ResolutionResult<Concrete, Ref> {
  const follow = options?.follow === false
    ? false : options?.maxFollow

  return goEvaluateNodeCore<Concrete, Ref>(registry, node, currentBaseUri, follow)
}
