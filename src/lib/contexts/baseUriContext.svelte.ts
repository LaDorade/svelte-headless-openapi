import { createContext } from 'svelte';

interface BaseUriContext {
  getBaseUri: () => string;
}

export const [getBaseUriContext, setBaseUriContext] = createContext<BaseUriContext>()
