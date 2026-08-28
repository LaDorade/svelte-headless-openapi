import { createContext } from 'svelte';
import { evaluateNode } from '$lib/resolution/resolveObject.js';

import { Registry } from '$lib/resolution/Registry.js';
import type { OperationObject, PathItemObject, ReferenceObject } from '$lib/types/oas.js';
import type { OperationT } from '$lib/types/operations.js';


const methods = ['get', 'put', 'post', 'delete', 'options', 'head', 'patch', 'trace', 'query']

export class SpecStore {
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

  #getOperations(
    path: string,
    pathItem: PathItemObject,
  ): OperationT[] {
    const finalOps: OperationT[] = [];

    const ops: [string, OperationObject][] = Object
      .entries(pathItem)
      .filter(([key]) => methods
        .includes(key.toLowerCase()));
    const additionnalsOps = Object.entries(pathItem.additionalOperations ?? {});

    for (const [method, operation] of [...additionnalsOps, ...ops]) {
      // TODO: evaluate based on settings ?
      const resolvedOperation = evaluateNode<OperationObject, ReferenceObject>(this.registry, operation, this.baseUri);
      finalOps.push({
        path,
        method,
        opData: resolvedOperation,
      })
    }
    return finalOps;
  }
}

export const [getSpecContext, setSpecContext] = createContext<SpecStore>();
