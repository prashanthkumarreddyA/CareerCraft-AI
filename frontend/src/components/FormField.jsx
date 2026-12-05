export default function FormField({ as: Element = 'input', id, label, error, hint, className = '', wrapperClassName = '', 'aria-describedby': describedBy, ...inputProps }) {
  const description = [describedBy, hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
  return (
    <div className={`min-w-0 ${wrapperClassName}`}>
      <label htmlFor={id} className="block text-sm font-medium text-ink">{label}</label>
      {hint && <p id={`${id}-hint`} className="mt-1 text-sm text-secondary">{hint}</p>}
      <Element
        {...inputProps}
        id={id}
        className={`mt-1 block min-h-11 w-full rounded-control border bg-surface px-3 py-2 text-base text-ink disabled:bg-canvas lg:min-h-10 lg:text-sm ${error ? 'border-danger' : 'border-control'} ${className}`}
        aria-invalid={Boolean(error)}
        aria-describedby={description || undefined}
      />
      {error && <p id={`${id}-error`} className="mt-1 text-sm text-danger" role="alert">{error}</p>}
    </div>
  );
}
