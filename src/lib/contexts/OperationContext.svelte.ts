import { createContext } from 'svelte';
import { evaluateNode } from '$lib/resolution/resolveObject.js';

import type { ResolvedSchema, UnresolvedSchema, OperationTResolved } from '$lib/types/index.js';
import type { Registry } from '$lib/resolution/Registry.js';
import type { ParameterObject, ReferenceObject } from '$lib/types/oas.js';

export class OperationContext {
  #getOperation: () => OperationTResolved;
  #registry: Registry;
  isOpen = $state(false); //TODO: somehow make this bindable from outside of OperationRoot.svelte
  activeTab = $state('');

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
  tabs = $derived.by(() => {
    const t = [];
    const data = this.operation.opData.obj;
    if (data.parameters?.length) t.push({ label: 'Parameters', id: 'parameters' });
    if (data.requestBody) t.push({ label: 'Request Body', id: 'requestBody' });
    if (data.responses) t.push({ label: 'Responses', id: 'responses' });
    return t;
  })
  method = $derived(this.operation.method)
  path = $derived(this.operation.path)
  opData = $derived(this.operation.opData)

  constructor(operation: () => OperationTResolved, registry: Registry, baseUri: string) {
    this.#getOperation = operation;
    this.#registry = registry;
    this.activeTab = this.tabs[0]?.id ?? '';

    this.#initializeDefaultParams(baseUri)
  }

  /**
   * arbitrary default, aims to guaranty resolution (best effort)
   * I think that if your data is more than 5 ref deep, it's time to do some refactor
   */
  paramsEvaluationOptions = $state({
    follow: true,
    maxFollow: 5,
  })
  #initializeDefaultParams(baseUri: string) {
    const data = this.opData.obj;
    if (!data.parameters || !Array.isArray(data.parameters)) return;

    for (const rawParam of data.parameters) {
      const paramResolved = evaluateNode<ParameterObject, ReferenceObject>(
        this.#registry,
        rawParam,
        baseUri,
        this.paramsEvaluationOptions,
      );

      if (!paramResolved.ok) continue; // TODO: dont silently ignore

      const param = paramResolved.obj;
      const location = param.in as keyof typeof this.request.params; // TODO: extract a type

      if (!this.request.params[location]) continue;

      const schema = param.schema;
      if (schema) {
        const schemaContextUri = paramResolved.status === 'resolved' ? paramResolved.ref : baseUri;
        const resolvedSchema = evaluateNode<ResolvedSchema, UnresolvedSchema>(
          this.#registry,
          schema,
          schemaContextUri,
          this.paramsEvaluationOptions,
        )
        if (
          resolvedSchema.ok &&
          'default' in resolvedSchema.obj &&
          resolvedSchema.obj.default !== undefined
        ) {
          this.request.params[location][param.name] = String(resolvedSchema.obj.default);
        }
      } else if (param.content) {
        console.warn('TODO: support content');
      } else {
        console.warn('param found, but no schema nor content was found:', param)
      }
    }
  }

  toggleOpen = () => {
    this.isOpen = !this.isOpen;
  }

  switchTab = (t: string) => {
    this.activeTab = t;
  }

  execute = (event?: SubmitEvent) => {
    if (event) event.preventDefault();
    console.log('Exécution de la requête avec :', this.request);
  }
}

export const [getOperationContext, setOperationContext] = createContext<OperationContext>()
