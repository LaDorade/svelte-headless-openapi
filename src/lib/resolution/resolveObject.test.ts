import { beforeEach, describe, expect, it } from 'vitest';

import { evaluateNodeCore } from './resolveObject.js';
import { Registry } from './Registry.js';

describe('evaluateNodeCore', () => {
  let registry: Registry;

  beforeEach(async () => {
    registry = new Registry();
    await registry.initialize({
      openapi: '3.1.0',
      info: { title: 'test', version: '1.0.0' },
      components: {
        schemas: {
          Pet: { type: 'object', properties: { name: { type: 'string' } } },
          PetRef: { $ref: '#/components/schemas/Pet' },
          Cycle: { $ref: '#/components/schemas/CycleRef' },
          CycleRef: { $ref: '#/components/schemas/Cycle' },
        },
      },
    }, 'urn:root');
  });

  it('returns "inline" immediately for a node without $ref', () => {
    const node = { type: 'string' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.ok).toBe(true);
    expect(result.status).toBe('inline');
    expect(result.obj).toBe(node);
    expect(result.origin).toBe(node);
  });

  it('follows a single $ref down to its concrete target', () => {
    const node = { $ref: '#/components/schemas/Pet' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.ok).toBe(true);
    expect(result.status).toBe('resolved');
    expect(result.obj).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
  });

  it('returns "unresolved" when the $ref points to a missing pointer', () => {
    const node = { $ref: '#/components/schemas/DoesNotExist' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.ok).toBe(false);
    expect(result.status).toBe('unresolved');
    if (result.status === 'unresolved') {
      expect(result.error).toMatch(/not found/i);
    }
  });

  it('stops at "maxDepth" after the default maxFollow (1), even when a concrete target is one hop further', () => {
    // PetRef -> Pet is a two-hop chain ($ref -> $ref -> concrete). The default
    // maxFollow is 1, so this is cut short instead of reaching Pet.
    // This documents a known limitation (see CAHIER-DES-CHARGES.md RF-05):
    // evaluateNodeCore never resolves nested $refs recursively by design,
    // and a ref-to-a-ref chain longer than maxFollow is *also* left unresolved.
    const node = { $ref: '#/components/schemas/PetRef' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.ok).toBe(false);
    expect(result.status).toBe('maxDepth');
  });

  it('respects an explicit maxFollow to walk a longer ref-to-ref chain', () => {
    const node = { $ref: '#/components/schemas/PetRef' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: true, maxFollow: 2 });

    expect(result.ok).toBe(true);
    expect(result.status).toBe('resolved');
    expect(result.obj).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
  });

  it('never resolves when follow is false, regardless of maxFollow', () => {
    const node = { $ref: '#/components/schemas/Pet' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: false, maxFollow: 5 });

    expect(result.ok).toBe(false);
    expect(result.status).toBe('maxDepth');
  });

  it('does not report status "circular" on a real reference cycle (known limitation, see CAHIER-DES-CHARGES.md RF-04)', () => {
    // Cycle -> CycleRef -> Cycle -> ... : there is no cycle *detection*, only a
    // depth counter, so this returns "maxDepth" rather than ever crashing or
    // reporting the "circular" status the type system otherwise allows.
    const node = { $ref: '#/components/schemas/Cycle' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.ok).toBe(false);
    expect(result.status).toBe('maxDepth');
  });
});
