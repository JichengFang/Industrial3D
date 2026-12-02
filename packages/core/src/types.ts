import type { Box3, Group, Vector3 } from 'three'

export type ParameterValue = string | number | boolean
export type ParameterValues = Record<string, ParameterValue>

interface ParameterBase<T> {
  label: string
  description: string
  group: string
  default: T
}

export type Parameter =
  | (ParameterBase<number> & {
      kind: 'number'
      min: number
      max: number
      step: number
      unit?: string
      integer?: true
    })
  | (ParameterBase<string> & { kind: 'select'; options: readonly string[] })
  | (ParameterBase<string> & { kind: 'color' })
  | (ParameterBase<boolean> & { kind: 'boolean' })

export type ParameterSchema = Readonly<Record<string, Parameter>>
export type OptionsOf<S extends ParameterSchema> = {
  -readonly [K in keyof S]: S[K] extends { kind: 'select'; options: readonly (infer O)[] }
    ? O
    : S[K]['default'] extends number
      ? number
      : S[K]['default'] extends boolean
        ? boolean
        : string
}

/** Portable model options, in meters and degrees. Model IDs are scoped to the caller's scene. */
export interface ModelConfig<P extends ParameterValues = ParameterValues> {
  version: 1
  type: string
  id: string
  parameters: P
}

/** Native Three.js object with model-local metadata and owned resources. */
export interface Model<P extends ParameterValues = ParameterValues> {
  readonly object3D: Group
  readonly config: Readonly<ModelConfig<Readonly<P>>>
  readonly bounds: Box3
  readonly anchors: Readonly<Record<string, Vector3>>
  /** Detach this model and release its resources. Safe to call twice. */
  dispose(): void
}
