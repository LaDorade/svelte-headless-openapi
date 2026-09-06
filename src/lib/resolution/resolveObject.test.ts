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

    expect(result.status).toBe('inline');
    expect(result.ok).toBe(true);
    expect(result.obj).toBe(node);
    expect(result.origin).toBe(node);
    expect(result.name).toBe(undefined);
  });

  it('follows a single $ref', () => {
    const node = { $ref: '#/components/schemas/Pet' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.status).toBe('resolved');
    expect(result.ok).toBe(true);
    expect(result.obj).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
    if (result.status === 'resolved') {
      expect(result.ref).toEqual('urn:root#/components/schemas/Pet');
    }
  });

  it('returns "unresolved" when the $ref points to a missing pointer', () => {
    const node = { $ref: '#/components/schemas/DoesNotExist' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.status).toBe('unresolved');
    expect(result.ok).toBe(false);
    if (result.status === 'unresolved') {
      expect(result.error).toMatch(/not found/i);
    }
  });

  it('stops at "maxDepth" after the default maxFollow (1)', () => {
    const node = { $ref: '#/components/schemas/PetRef' };
    const result = evaluateNodeCore(registry, node, 'urn:root');

    expect(result.ok).toBe(false);
    expect(result.status).toBe('maxDepth');
  });

  it('respects an explicit maxFollow to walk a longer ref-to-ref chain', () => {
    const node = { $ref: '#/components/schemas/PetRef' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: true, maxFollow: 2 });

    expect(result.status).toBe('resolved');
    expect(result.ok).toBe(true);
    expect(result.obj).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
  });

  it('never resolves when follow is false, regardless of maxFollow', () => {
    const node = { $ref: '#/components/schemas/Pet' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: false, maxFollow: 5 });

    expect(result.status).toBe('skipped');
    expect(result.ok).toBe(false);
    expect(result.name).toBe(undefined);
  });

  it('resolves a ref-to-ref chain shorter than maxFollow', () => {
    const node = { $ref: '#/components/schemas/PetRef' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: true, maxFollow: 5 });

    expect(result.status).toBe('resolved');
    expect(result.ok).toBe(true);
    expect(result.obj).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
  });

  it('resolves a ref-to-ref-to-ref chain when maxFollow is "untilCircular"', () => {
    const node = { $ref: '#/components/schemas/PetRef' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: true, maxFollow: 'untilCircular' });

    expect(result.status).toBe('resolved');
    expect(result.ok).toBe(true);
    expect(result.obj).toEqual({ type: 'object', properties: { name: { type: 'string' } } });
    expect(result.name).toBe('Pet');
  });

  it('never resolves a ref-to-ref chain longer than maxFollow', () => {
    const node = { $ref: '#/components/schemas/Cycle' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { follow: true, maxFollow: 5 });

    expect(result.ok).toBe(false);
    expect(result.status).toBe('maxDepth');
    expect(result.obj).toStrictEqual({ $ref: '#/components/schemas/CycleRef' });
  });

  it('stop on circular ref', () => {
    const node = { $ref: '#/components/schemas/Cycle' };
    const result = evaluateNodeCore(registry, node, 'urn:root', { maxFollow: 'untilCircular' });

    expect(result.ok).toBe(false);
    expect(result.status).toBe('circular');
    expect(result.obj).toStrictEqual(node);
    expect(result.name).toBe('Cycle');
  });
});
