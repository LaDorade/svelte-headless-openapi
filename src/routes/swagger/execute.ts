/**
 * La librairie headless n'exécute pas réellement les requêtes : `OperationContext.execute`
 * (voir src/lib/contexts/OperationContext.svelte.ts) se contente d'un `console.log`.
 * Cette page reconstruit donc elle-même un vrai client HTTP à partir de l'état
 * exposé par le contexte (`request.params`, `request.body`).
 */

export interface RequestParams {
  path: Record<string, string>;
  query: Record<string, string>;
  header: Record<string, string>;
  cookie: Record<string, string>;
  querystring: Record<string, string>;
}

export interface ExecuteInput {
  baseUrl: string;
  path: string;
  method: string;
  params: RequestParams;
  bodyValue: string;
  bodyMediaType: string;
  authToken: string;
}

export interface ExecuteResult {
  ok: boolean;
  requestUrl: string;
  requestHeaders: [string, string][];
  requestBody: string | null;
  curl: string;
  status?: number;
  statusText?: string;
  responseHeaders?: [string, string][];
  responseBody?: string;
  durationMs: number;
  networkError?: string;
}

function buildUrl(baseUrl: string, path: string, params: RequestParams): string {
  let resolvedPath = path;
  for (const [name, value] of Object.entries(params.path)) {
    resolvedPath = resolvedPath.replace(`{${name}}`, encodeURIComponent(value));
  }

  const trimmedBase = baseUrl.replace(/\/+$/, '');
  const url = new URL(trimmedBase + resolvedPath);

  for (const [name, value] of Object.entries(params.query)) {
    if (value !== '') url.searchParams.set(name, value);
  }
  if (params.querystring && Object.keys(params.querystring).length) {
    // "querystring" (OAS 3.2) représente une chaîne de requête brute, non décomposée en clé/valeur.
    const raw = Object.values(params.querystring).find((v) => v !== '');
    if (raw) url.search = url.search ? `${url.search}&${raw}` : `?${raw}`;
  }

  return url.toString();
}

function buildCurl(method: string, url: string, headers: [string, string][], body: string | null): string {
  const parts = [`curl -X ${method.toUpperCase()}`, `'${url}'`];
  for (const [name, value] of headers) {
    parts.push(`-H '${name}: ${value}'`);
  }
  if (body) {
    parts.push(`-d '${body.replace(/'/g, '\'\\\'\'')}'`);
  }
  return parts.join(' \\\n  ');
}

export async function executeOperation(input: ExecuteInput): Promise<ExecuteResult> {
  const url = buildUrl(input.baseUrl, input.path, input.params);

  const headers: [string, string][] = Object.entries(input.params.header)
    .filter(([, v]) => v !== '');

  const hasBody = input.bodyValue !== '' && !['GET', 'HEAD'].includes(input.method.toUpperCase());
  if (hasBody && input.bodyMediaType) {
    headers.push(['Content-Type', input.bodyMediaType]);
  }
  if (input.authToken) {
    headers.push(['Authorization', `Bearer ${input.authToken}`]);
  }

  const curl = buildCurl(input.method, url, headers, hasBody ? input.bodyValue : null);
  const start = performance.now();

  try {
    const response = await fetch(url, {
      method: input.method.toUpperCase(),
      headers,
      body: hasBody ? input.bodyValue : undefined,
    });
    const responseBody = await response.text();
    const durationMs = performance.now() - start;

    return {
      ok: true,
      requestUrl: url,
      requestHeaders: headers,
      requestBody: hasBody ? input.bodyValue : null,
      curl,
      status: response.status,
      statusText: response.statusText,
      responseHeaders: [...response.headers.entries()],
      responseBody,
      durationMs,
    };
  } catch (e) {
    const durationMs = performance.now() - start;
    return {
      ok: false,
      requestUrl: url,
      requestHeaders: headers,
      requestBody: hasBody ? input.bodyValue : null,
      curl,
      durationMs,
      networkError: e instanceof Error ? e.message : String(e),
    };
  }
}

export function tryPrettyJson(text: string): string {
  try {
    return JSON.stringify(JSON.parse(text), null, 2);
  } catch {
    return text;
  }
}
