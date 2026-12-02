import type { OptionsOf, ParameterSchema, ParameterValues } from './types.js'

/** A field-qualified validation failure. */
export class ModelConfigError extends Error {
  constructor(
    readonly field: string,
    message: string,
  ) {
    super(field + ': ' + message)
    this.name = 'ModelConfigError'
  }
}

/** Preserve literal option names for TypeScript and runtime consumers. */
export function defineParameters<const S extends ParameterSchema>(schema: S): S {
  return schema
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const prototype: unknown = Object.getPrototypeOf(value)
  return prototype === Object.prototype || prototype === null
}

/** Resolve defaults and validate parameters from either typed options or untrusted JSON. */
export function resolveParameters<S extends ParameterSchema>(
  schema: S,
  input: unknown = {},
): OptionsOf<S> {
  if (!isRecord(input)) throw new ModelConfigError('parameters', 'Expected an object')
  for (const key of Object.keys(input)) {
    if (!Object.hasOwn(schema, key)) throw new ModelConfigError(key, 'Unknown parameter')
  }
  const values: ParameterValues = {}
  for (const [key, field] of Object.entries(schema)) {
    const value = Object.hasOwn(input, key) ? input[key] : field.default
    switch (field.kind) {
      case 'number':
        if (
          typeof value !== 'number' ||
          !Number.isFinite(value) ||
          value < field.min ||
          value > field.max ||
          (field.integer && !Number.isInteger(value))
        ) {
          throw new ModelConfigError(
            key,
            'Expected ' +
              (field.integer ? 'an integer' : 'a number') +
              ' from ' +
              field.min +
              ' to ' +
              field.max,
          )
        }
        values[key] = value
        break
      case 'select':
        if (typeof value !== 'string' || !field.options.includes(value)) {
          throw new ModelConfigError(key, 'Expected one of ' + field.options.join(', '))
        }
        values[key] = value
        break
      case 'color':
        if (typeof value !== 'string' || !/^#[\da-f]{6}$/i.test(value)) {
          throw new ModelConfigError(key, 'Expected a color in #RRGGBB format')
        }
        values[key] = value.toLowerCase()
        break
      case 'boolean':
        if (typeof value !== 'boolean') throw new ModelConfigError(key, 'Expected a boolean')
        values[key] = value
    }
  }
  return values as OptionsOf<S>
}
