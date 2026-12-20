import { useId } from 'react'

export default function FormInput({
  label,
  error,
  hint,
  multiline = false,
  className = '',
  ...props
}) {
  const generatedId = useId()
  const id = props.id || generatedId
  const Control = multiline ? 'textarea' : 'input'

  return (
    <div className={`form-field ${className}`}>
      {label && <label htmlFor={id}>{label}</label>}
      <Control
        id={id}
        className={`form-control${error ? ' has-error' : ''}`}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        {...props}
      />
      {error && (
        <span className="field-error" id={`${id}-error`}>
          {error}
        </span>
      )}
      {!error && hint && (
        <span className="field-hint" id={`${id}-hint`}>
          {hint}
        </span>
      )}
    </div>
  )
}
