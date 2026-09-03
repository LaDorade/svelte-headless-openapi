import { evaluateNodeCore } from './resolveObject.js';

import type { Registry } from './Registry.js';
import type {
  OperationObject,
  ParameterObject,
  ReferenceObject,
  RequestBodyObject,
  ResponseObject,
} from '$lib/types/oas.js';
import type {
  ParameterResolution,
  RequestBodyResolution,
  ResponseResolution,
} from '$lib/types/index.js';

export interface OperationPartsResolution {
  parameterResolutions: ParameterResolution[];
  requestBodyResolution: RequestBodyResolution | null;
  responseResolutions: ResponseResolution[];
}

export function resolveOperationParts(
  registry: Registry,
  operation: OperationObject,
  baseUri: string,
): OperationPartsResolution {
  const { parameters, requestBody, responses } = operation;

  const parameterResolutions: ParameterResolution[] = (parameters ?? [])
    .map((param) => evaluateNodeCore<ParameterObject, ReferenceObject>(registry, param, baseUri));

  const requestBodyResolution: RequestBodyResolution | null = requestBody
    ? evaluateNodeCore<RequestBodyObject, ReferenceObject>(registry, requestBody, baseUri)
    : null;

  const responseResolutions: ResponseResolution[] = Object.entries(responses ?? {})
    .map(([code, response]) => ({
      ...evaluateNodeCore<ResponseObject, ReferenceObject>(registry, response, baseUri),
      code,
    }));

  return { parameterResolutions, requestBodyResolution, responseResolutions };
}
