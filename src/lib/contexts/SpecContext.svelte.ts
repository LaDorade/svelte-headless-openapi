import { createContext } from 'svelte';
import { evaluateNodeCore, type ConcretTypes, type ReferenceTypes, type ResolutionResult } from '$lib/resolution/resolveObject.js';
import { Registry } from '$lib/resolution/Registry.js';

import type { OperationObject, PathItemObject, ReferenceObject } from '$lib/types/oas.js';
import type { FullOperation } from '$lib/types/operations.js';


const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query']

export class SpecContext {
  baseUri: string = $state('urn:root');
  registry: Registry = $state(new Registry());
  spec = $derived(this.registry.state.status == 'ready'
    ? this.registry.state.spec
    : null)

  paths = $derived(this.registry.state.status === 'ready'
    ? Object.entries(this.registry.state.spec.paths ?? {})
    : []);
  operations = $derived(this.paths.flatMap(([path, pathItem]) => this.#getOperations(path, pathItem)));

  constructor(baseUri: () => string) {
    this.baseUri = baseUri();
  }

  #getOperations(path: string, pathItem: PathItemObject): FullOperation[] {
    const finalOps: FullOperation[] = [];

    const ops: [string, OperationObject][] = Object
      .entries(pathItem)
      .filter(([key]) => methods
        .includes(key.toLowerCase()));
    const additionnalsOps = Object.entries(pathItem.additionalOperations ?? {});

    for (const [method, operation] of [...additionnalsOps, ...ops]) {
      // TODO: evaluate based on settings ?
      const resolvedOperation = this.evaluateNode<OperationObject, ReferenceObject>(operation);
      finalOps.push({
        path,
        method,
        opData: resolvedOperation,
      })
    }
    return finalOps;
  }

  evaluateNode(node: null | undefined, settings?: any): null;
  evaluateNode<Concrete extends ConcretTypes, Ref extends ReferenceTypes = ReferenceTypes>(
    node: Concrete | Ref,
    settings?: any
  ): ResolutionResult<Concrete, Ref>;
  evaluateNode<Concrete extends ConcretTypes, Ref extends ReferenceTypes = ReferenceTypes>(
    node: Concrete | Ref | undefined | null,
    settings?: any
  ): ResolutionResult<Concrete, Ref> | null;
  evaluateNode<Concrete extends ConcretTypes, Ref extends ReferenceTypes = ReferenceTypes>(
    node: Concrete | Ref | null | undefined,
    settings?: any,
  ): ResolutionResult<Concrete, Ref> | null {
    if (!node) {
      return null;
    }

    return evaluateNodeCore<Concrete, Ref>(
      this.registry,
      node,
      this.baseUri,
    );
  }
}

export const [getSpecContext, setSpecContext] = createContext<SpecContext>();
