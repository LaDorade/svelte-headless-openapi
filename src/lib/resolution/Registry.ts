import type { OpenAPIObject } from '$lib/types/oas.js';

export type RegistryState =
  | { status: 'ready'; spec: OpenAPIObject }
  | { status: 'error'; error: Error | string }
  | { status: 'loading'; }

export type CacheEntry =
  | { status: 'success'; data: unknown }
  | { status: 'error'; reason: string };

export type ResolvedRef =
    ( { obj: unknown; ref: string;  ok: true }
    | { obj: null;    error: string; ok: false })
    & {
        name?: string;
    }

export type Result<T = unknown> =
  | { ok: true,  data: T }
  | { ok: false, reason: string }

export class Registry {
  #cache = new Map<string, CacheEntry>();
  state: RegistryState = {status: 'loading'}

  async initialize(objOrUrl: object | string, baseUri: string = 'urn:root'): Promise<RegistryState> {
    this.state = { status: 'loading' };

    try {
      const spec = await this.#getSpec(objOrUrl);
      const validatedSpec = await this.#validate(spec);
      if (!validatedSpec) {
        throw new Error('Invalid spec');
      }

      this.#cache.set(baseUri, { status: 'success', data: spec });
      await this.#traverse(spec, baseUri);
      this.state = {
        status: 'ready',
        spec: validatedSpec,
      }
    } catch (e) {
      this.state = {
        status: 'error',
        error: e instanceof Error ? e : String(e),
      }
    }
    return this.state;
  }

  /**
   * Get & set the spec object, from url or object
   */
  async #getSpec(objOrUrl: object | string): Promise<object> {
    if (typeof objOrUrl === 'string') {
      const res = await fetch(objOrUrl, {method: 'get'})

      if (!res.ok) {
        throw new Error('Unabled to fetch res', {cause: res})
      }
      return await res.json();
    }

    return objOrUrl;
  }

  /**
   * @todo validate spec, returns spec or a report
   */
  async #validate(spec: object): Promise<OpenAPIObject | null> {
    // TODO
    return spec as any;
  }

  /**
   * Traverse an unknown object, recursively fetching & caching other
   * referenced documents
   * @todo make a report
   */
  async #traverse(node: unknown, currentBaseUri: string): Promise<void> {
    if (!node || typeof node !== 'object') return;

    if (Array.isArray(node)) {
      for (const item of node) {
        await this.#traverse(item, currentBaseUri);
      }
      return;
    }

    if ('$ref' in node && typeof node.$ref === 'string') {
      const ref = node.$ref;
      if (ref.startsWith('#')) return;

      const newUri = new URL(ref, currentBaseUri).href;

      if (this.#cache.has(newUri)) return;
      //eslint-disable-next-line @typescript-eslint/no-explicit-any
      this.#cache.set(newUri, { status: 'loading' } as any);

      const result = await this.fetchRef(newUri);
      if (result.ok) {
        this.#cache.set(newUri, { status: 'success', data: result.data });
        await this.#traverse(result.data, newUri);
      } else {
        this.#cache.set(newUri, { status: 'error', reason: result.reason });
      }

      return;
    }

    for (const value of Object.values(node)) {
      await this.#traverse(value, currentBaseUri);
    }
  }

  /**
   * @todo Fetch a referenced document
   * Merge with #getSpec ?
   */
  async fetchRef(uri: string): Promise<Result> {
    console.error('TODO: Missing implementation of fetchRef. Uri:', uri);
    return {
      ok: false,
      reason: 'Not implemented',
    }
  }

  /**
   * Get the referenced object, a cast is mandatory to use
   * (you must know what you want)
   */
  get(uri: string): ResolvedRef {
    const [root, pointer] = uri.split('#', 2);
    const entry = this.#cache.get(root);

    if (!entry) {
      return { ok: false, obj: null, error: `Root document not found in cache: ${root}` };
    }

    if (entry.status === 'error') {
      return { ok: false, obj: null, error: `Document failed to load: ${entry.reason}` };
    }

    if (!pointer || pointer === '/') {
      return { ok: true, obj: entry.data, ref: uri };
    }

    // (ex: /components/schemas)
    const rawPath = pointer.startsWith('/') ? pointer.slice(1) : pointer;
    const path = rawPath.split('/');

    const name = path[path.length - 1];
    //eslint-disable-next-line @typescript-eslint/no-explicit-any
    let current: any = entry.data;

    for (const seg of path) {
      // RFC 6901
      const decodedSeg = seg.replace(/~1/g, '/').replace(/~0/g, '~');

      current = current?.[decodedSeg];

      if (current === undefined) {
        return {
          ok: false,
          obj: null,
          name,
          error: `JSON Pointer segment '${decodedSeg}' not found in ${root}`,
        };
      }
    }

    return {
      ok: true,
      obj: current,
      name,
      ref: uri,
    };
  }
}
