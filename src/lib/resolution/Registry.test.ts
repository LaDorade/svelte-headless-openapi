import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Registry } from './Registry.js';

describe('Registry#initialize', () => {
  it('reaches state "ready" with the given spec object', async () => {
    const registry = new Registry();
    const spec = { openapi: '3.1.0', info: { title: 't', version: '1' }, paths: {} };

    const state = await registry.initialize(spec, 'urn:root');

    expect(state.status).toBe('ready');
    if (state.status === 'ready') {
      expect(state.spec).toEqual(spec);
    }
    expect(registry.state).toEqual(state);
  });

  it('fetches a spec passed as a URL string', async () => {
    const spec = { openapi: '3.1.0', info: { title: 't', version: '1' }, paths: {} };
    const fetchMock = vi.fn(async () => ({ ok: true, json: async () => spec }));
    vi.stubGlobal('fetch', fetchMock);

    const registry = new Registry();
    const state = await registry.initialize('https://example.test/spec.json');

    expect(fetchMock).toHaveBeenCalledWith('https://example.test/spec.json', { method: 'get' });
    expect(state.status).toBe('ready');

    vi.unstubAllGlobals();
  });

  it('reaches state "error" when fetching the spec URL fails', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false })));

    const registry = new Registry();
    const state = await registry.initialize('https://example.test/spec.json');

    expect(state.status).toBe('error');

    vi.unstubAllGlobals();
  });
});

describe('Registry#get', () => {
  let registry: Registry;

  beforeEach(async () => {
    await (registry = new Registry()).initialize({
      openapi: '3.1.0',
      info: { title: 't', version: '1' },
      components: {
        schemas: {
          Pet: { type: 'object' },
          'weird/name': { type: 'string' },
          'weird~name': { type: 'number' },
        },
      },
    }, 'urn:root');
  });

  it('resolves a plain JSON pointer to a nested value', () => {
    const result = registry.get('urn:root#/components/schemas/Pet');

    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.obj).toEqual({ type: 'object' });
      expect(result.name).toBe('Pet');
    }
  });

  it('decodes RFC 6901 escaped segments (~1 for "/", ~0 for "~")', () => {
    const slash = registry.get('urn:root#/components/schemas/weird~1name');
    const tilde = registry.get('urn:root#/components/schemas/weird~0name');

    expect(slash.ok).toBe(true);
    if (slash.ok) expect(slash.obj).toEqual({ type: 'string' });

    expect(tilde.ok).toBe(true);
    if (tilde.ok) expect(tilde.obj).toEqual({ type: 'number' });
  });

  it('returns ok:false with a descriptive error for a missing segment', () => {
    const result = registry.get('urn:root#/components/schemas/DoesNotExist');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error).toMatch(/DoesNotExist/);
    }
  });

  it('returns ok:false when the root document itself was never cached', () => {
    const result = registry.get('urn:other-document#/foo');

    expect(result.ok).toBe(false);
  });
});

describe('Registry#fetchRef (known limitation, see CAHIER-DES-CHARGES.md RF-03)', () => {
  const originalConsoleError = console.error;

  beforeEach(() => {
    console.error = vi.fn();
  });

  afterEach(() => {
    console.error = originalConsoleError;
  });

  it('always fails: external (non "#...") $ref are never actually fetched today', async () => {
    const registry = new Registry();
    const result = await registry.fetchRef('https://example.test/other-doc.json');

    expect(result.ok).toBe(false);
  });
});
