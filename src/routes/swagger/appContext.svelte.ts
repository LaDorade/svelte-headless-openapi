import { getContext, setContext } from 'svelte';
import { SvelteSet } from 'svelte/reactivity';

/**
 * État "app-level" (jeton d'authentification, serveur choisi) partagé entre
 * les composants de la page swagger. Ceci utilise l'API de contexte native de
 * Svelte (autorisée par la consigne), pas celle de la librairie headless.
 */
export class SwaggerAppState {
  authToken = $state('');
  selectedServerUrl = $state('');
  tryItOutOperations = new SvelteSet<string>();

  isTryItOut(key: string): boolean {
    return this.tryItOutOperations.has(key);
  }

  toggleTryItOut(key: string): void {
    if (this.tryItOutOperations.has(key)) this.tryItOutOperations.delete(key);
    else this.tryItOutOperations.add(key);
  }
}

const KEY = Symbol('swagger-app-state');

export function setSwaggerAppState(state: SwaggerAppState): SwaggerAppState {
  return setContext(KEY, state);
}

export function getSwaggerAppState(): SwaggerAppState {
  return getContext<SwaggerAppState>(KEY);
}
