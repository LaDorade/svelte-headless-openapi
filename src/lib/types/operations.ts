import type { ResolutionResult } from '$lib/resolution/resolveObject.js';
import type { ResolvedSchema, UnresolvedSchema } from './index.js';
import type {
  ExampleObject,
  MediaTypeObject,
  OperationObject,
  ParameterObject,
  ReferenceObject,
  RequestBodyObject,
  ResponseObject,
} from './oas.js';

export interface OperationT<T extends OperationResolution | (OperationResolution & {obj: OperationObject})= OperationResolution> {
    path: string,
    method: string,
    opData: T;
};
export type OperationTResolved = OperationT<OperationResolution & {obj: OperationObject}>

export type OperationResolution   = ResolutionResult<OperationObject, ReferenceObject>;
export type ParameterResolution   = ResolutionResult<ParameterObject, ReferenceObject>;
export type RequestBodyResolution = ResolutionResult<RequestBodyObject, ReferenceObject>;
export type ResponseResolution    = ResolutionResult<ResponseObject, ReferenceObject> & {code: string};
export type ExampleResolution     = ResolutionResult<ExampleObject, ReferenceObject> & {exampleName: string};
export type MediaTypeResolution   = ResolutionResult<MediaTypeObject, ReferenceObject> & {name: string};

export type SchemaResolution      = ResolutionResult<ResolvedSchema, UnresolvedSchema>;
