import { createContext } from 'svelte';

interface FieldValueContext {
  getValue: () => string;
  setValue: (v: string) => void;
  getActiveMediaType?: () => string;
  setActiveMediaType?: (v: string) => void;
}
export const [getFieldValueContext, setFieldValueContext] = createContext<FieldValueContext>()
