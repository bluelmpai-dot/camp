import { useState, type ChangeEvent, type FormEvent } from 'react'
import type { Errors, Result } from './validation'

type FieldElement = HTMLInputElement | HTMLSelectElement

/**
 * Minimal controlled-form state: values as strings, per-field errors,
 * and a submit handler that validates before committing.
 */
export function useFields<T extends Record<string, string>>(initial: T) {
  const [values, setValues] = useState<T>(initial)
  const [errors, setErrors] = useState<Errors<Extract<keyof T, string>>>({})

  const bind = (key: Extract<keyof T, string>) => ({
    name: key,
    value: values[key],
    error: errors[key],
    onChange: (e: ChangeEvent<FieldElement>) => {
      const next = e.target.value
      setValues((v) => ({ ...v, [key]: next }))
      if (errors[key]) setErrors(({ [key]: _cleared, ...rest }) => rest as typeof errors)
    },
  })

  const submit =
    <V>(validate: (values: T) => Result<V, Extract<keyof T, string>>, commit: (value: V) => void) =>
    (e: FormEvent) => {
      e.preventDefault()
      const result = validate(values)
      if (result.ok) commit(result.value)
      else setErrors(result.errors)
    }

  return { values, bind, submit }
}
