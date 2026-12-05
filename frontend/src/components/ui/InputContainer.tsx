import type { ReactNode } from 'react';

interface Props {
  htmlFor: string;
  label: string;
  required?: boolean;
  helperText?: string;
  errorMessage?: string;
  errorId?: string;
  children: ReactNode;
}

const InputContainer = ({
  htmlFor,
  label,
  required = false,
  helperText,
  errorMessage,
  errorId,
  children,
}: Props) => (
  <div className="mb-4 flex flex-col gap-1.5">
    <label htmlFor={htmlFor} className="text-sm font-medium text-[var(--tp-text)]">
      {label}
      {required && (
        <span aria-hidden="true" className="ml-1 text-[var(--tp-error)]">
          *
        </span>
      )}
    </label>
    {children}
    {helperText && !errorMessage && (
      <span className="text-xs text-[var(--tp-subtext)]">{helperText}</span>
    )}
    {errorMessage && (
      <span id={errorId} role="alert" className="text-xs font-medium text-[var(--tp-error)]">
        {errorMessage}
      </span>
    )}
  </div>
);

export default InputContainer;

