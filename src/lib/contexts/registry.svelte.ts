import { Registry } from "$lib/resolution/Registry.js";
import { createContext } from "svelte";

export const [getRegistryContext, setRegistryContext] = createContext<Registry>()
export const [getBaseUriContext, setBaseUriContext] = createContext<{baseUri: string}>()
