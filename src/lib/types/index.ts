export interface Schema {
    description?: string;
    type?: string;
    format?: string;
    default?: any;

    const?: string;
    enum?: string[];

    required?: string[];
    properties?: Record<string, Schema>;
    additionalProperties?: boolean; // TODO: support OAS Extension

    items?: Schema,

    minimum?: number;
    maximum?: number;

    examples?: any[];

    $ref?: string;
}

export type ResolvedSchema = Omit<Schema, '$ref'>;
export type UnresolvedSchema = Schema & Required<{ $ref: string }>;

export const allowedOpenAPITypes = [
  'string', 'number', 'integer',
  'boolean', 'object', 'array',
] as const;

export type AllowedOpenAPITypes = typeof allowedOpenAPITypes[number];

export type DeductedType =
    | AllowedOpenAPITypes
    | 'allOf'
    | 'anyOf'
    | 'oneOf'
    | 'invalid'

export * from './operations.js';
export * from './oas.js';
