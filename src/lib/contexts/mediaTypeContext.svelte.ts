import { createContext } from 'svelte';

interface MediaTypeContext {
  getValue: () => string;
  setValue: (v: string) => void;
  getActiveContentType?: () => string;
  setActiveContentType?: (v: string) => void;
}
const [_getMediaTypeContext, setMediaTypeContext] = createContext<MediaTypeContext>()

function getMediaTypeContext() {
  try {
    return _getMediaTypeContext();
  } catch(e) {
    console.error('MediaTypeContext must be set by a parent wrapper component: <Parameter/>, <RequestBody/> or <Response/>')
    throw e;
  }
}

export { getMediaTypeContext, setMediaTypeContext}
