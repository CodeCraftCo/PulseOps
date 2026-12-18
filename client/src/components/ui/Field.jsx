import { useId } from 'react';

function Wrapper({ label, error, hint, id, children }) {
  return (
    <div>
      {label && (
        <label htmlFor={id} className="mb-1 block text-sm font-medium text-slate-700">
          {label}
        </label>
      )}
      {children}
      {hint && !error && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
      {error && (
        <p id={`${id}-error`} role="alert" className="mt-1 text-xs text-critical">
          {error}
        </p>
      )}
    </div>
  );
}

const inputProps = (id, error) => ({
  id,
  'aria-invalid': error ? 'true' : undefined,
  'aria-describedby': error ? `${id}-error` : undefined,
});

export function TextField({ label, error, hint, className = '', ...rest }) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <input {...inputProps(id, error)} className={`input ${error ? 'input-error' : ''} ${className}`} {...rest} />
    </Wrapper>
  );
}

export function TextAreaField({ label, error, hint, rows = 4, ...rest }) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <textarea {...inputProps(id, error)} rows={rows} className={`input ${error ? 'input-error' : ''}`} {...rest} />
    </Wrapper>
  );
}

// options: [{ value, label }]
export function SelectField({ label, error, hint, options, placeholder, className = '', ...rest }) {
  const id = useId();
  return (
    <Wrapper label={label} error={error} hint={hint} id={id}>
      <select {...inputProps(id, error)} className={`input ${error ? 'input-error' : ''} ${className}`} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </Wrapper>
  );
}
