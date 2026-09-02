import type { OperationTResolved } from '$lib/index.js';

/**
 * Le barrel public de la librairie (`src/lib/types/index.ts`) ne réexporte
 * pas les interfaces "brutes" d'`oas.ts` (ParameterObject, RequestBodyObject,
 * ResponseObject, ReferenceObject, OpenAPIObject...). On ne peut donc pas les
 * importer par leur nom depuis `$lib`. On les retrouve ici par extraction
 * structurelle à partir d'un type qui, lui, est exporté (`OperationTResolved`),
 * ce qui conserve un typage correct sans dépendre des fichiers internes de la
 * librairie.
 */
type OperationData = OperationTResolved['opData']['obj'];

export type ParamLike = NonNullable<OperationData['parameters']>[number];
export type RequestBodyLike = NonNullable<OperationData['requestBody']>;
export type ResponsesLike = NonNullable<OperationData['responses']>;
export type ResponseLike = ResponsesLike[string];
