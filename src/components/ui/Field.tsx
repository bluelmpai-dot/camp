import { useId, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react'

interface FieldProps {
  readonly label: string
  readonly error?: string
  readonly className?: string
}

type InputProps = FieldProps & InputHTMLAttributes<HTMLInputElement>

export function TextField({ label, error, className = '', ...input }: InputProps) {
  const id = useId()
  const errorId = `${id}-error`
  return (
    <div className={`field ${className}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <input id={id} className="input" aria-invalid={error ? true : undefined} aria-describedby={error ? errorId : undefined} {...input} />
      {error && (
        <span className="field-error" id={errorId} role="alert">
          {error}
        </span>
      )}
    </div>
  )
}

type SelectProps = FieldProps & SelectHTMLAttributes<HTMLSelectElement> & { readonly children: ReactNode }

export function SelectField({ label, error, className = '', children, ...select }: SelectProps) {
  const id = useId()
  return (
    <div className={`field ${className}`}>
      <label className="field-label" htmlFor={id}>
        {label}
      </label>
      <select id={id} className="input" aria-invalid={error ? true : undefined} {...select}>
        {children}
      </select>
      {error && (
        <span className="field-error" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
