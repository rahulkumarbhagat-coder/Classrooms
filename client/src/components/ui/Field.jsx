/** Label + control + hint/error. Pass the control as children and give it the same `htmlFor` id. */
export default function Field({ label, htmlFor, hint, error, optional, className = '', children }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="label">
          {label}
          {optional && <span className="ml-1.5 text-xs font-medium text-ink-400">(optional)</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="field-error" role="alert">
          {error}
        </p>
      ) : (
        hint && <p className="hint">{hint}</p>
      )}
    </div>
  )
}
