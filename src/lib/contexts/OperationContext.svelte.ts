import { createContext } from 'svelte';

import type { FullOperationResolved } from '$lib/types/index.js';

export class OperationContext {
  #getOperation: () => FullOperationResolved;

  request = $state({
    body: {
      value: '',
      mediaType: '',
    },
    params: {
      path: {},
      query: {},
      header: {},
      cookie: {},
      querystring: {},
    } as Record<'path' | 'query' | 'header' | 'cookie' | 'querystring', Record<string, string>>,
  });

  get operation() { return this.#getOperation() }
  method = $derived(this.operation.method)
  path = $derived(this.operation.path)
  opData = $derived(this.operation.opData)

  constructor(operation: () => FullOperationResolved) {
    this.#getOperation = operation;
  }

  /**
   * @todo
   * -> validate request
   * -> serialize request
   * -> return serialized request
   */
  prepare = (event?: SubmitEvent) => {
    if (event) event.preventDefault();
    console.log('Exécution de la requête avec :', this.request);
  }
}

export const [getOperationContext, setOperationContext] = createContext<OperationContext>()
