import {
  forwardRef,
  useId,
  type ButtonHTMLAttributes,
  type InputHTMLAttributes,
  type ReactNode,
  type SelectHTMLAttributes,
  type TextareaHTMLAttributes,
} from "react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  loading?: boolean;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "secondary",
    loading = false,
    disabled,
    className = "",
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      className={`ui-button ui-button--${variant} ${className}`.trim()}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading && <span className="ui-spinner" aria-hidden="true" />}
      <span>{loading ? "处理中…" : children}</span>
    </button>
  );
});

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: ButtonProps["variant"];
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton(
    { label, variant = "ghost", className = "", children, ...props },
    ref,
  ) {
    return (
      <button
        ref={ref}
        className={`ui-icon-button ui-button--${variant} ${className}`.trim()}
        aria-label={label}
        title={label}
        {...props}
      >
        {children}
      </button>
    );
  },
);

export interface ControlStateProps {
  invalid?: boolean;
}

export const Input = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement> & ControlStateProps
>(function Input({ invalid, className = "", ...props }, ref) {
  return (
    <input
      ref={ref}
      className={`ui-control ${invalid ? "ui-control--error" : ""} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export const Textarea = forwardRef<
  HTMLTextAreaElement,
  TextareaHTMLAttributes<HTMLTextAreaElement> & ControlStateProps
>(function Textarea({ invalid, className = "", ...props }, ref) {
  return (
    <textarea
      ref={ref}
      className={`ui-control ui-textarea ${invalid ? "ui-control--error" : ""} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    />
  );
});

export const Select = forwardRef<
  HTMLSelectElement,
  SelectHTMLAttributes<HTMLSelectElement> & ControlStateProps
>(function Select({ invalid, className = "", children, ...props }, ref) {
  return (
    <select
      ref={ref}
      className={`ui-control ui-select ${invalid ? "ui-control--error" : ""} ${className}`.trim()}
      aria-invalid={invalid || undefined}
      {...props}
    >
      {children}
    </select>
  );
});

export const Checkbox = forwardRef<
  HTMLInputElement,
  InputHTMLAttributes<HTMLInputElement>
>(function Checkbox({ className = "", ...props }, ref) {
  return (
    <input
      ref={ref}
      type="checkbox"
      className={`ui-checkbox ${className}`.trim()}
      {...props}
    />
  );
});

export interface FormFieldProps {
  label: string;
  description?: string;
  error?: string;
  required?: boolean;
  htmlFor?: string;
  children: ReactNode;
}

export function FormField({
  label,
  description,
  error,
  required,
  htmlFor,
  children,
}: FormFieldProps) {
  const fallbackId = useId();
  const descriptionId = `${htmlFor ?? fallbackId}-description`;
  const errorId = `${htmlFor ?? fallbackId}-error`;
  return (
    <div className={`ui-form-field ${error ? "ui-form-field--error" : ""}`}>
      <label htmlFor={htmlFor}>
        {label}
        {required && <span aria-hidden="true"> *</span>}
      </label>
      {description && <p id={descriptionId}>{description}</p>}
      {children}
      {error && (
        <p className="ui-field-error" id={errorId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export interface TabOption<T extends string> {
  id: T;
  label: string;
  count?: number;
}

export interface TabsProps<T extends string> {
  label: string;
  value: T;
  options: readonly TabOption<T>[];
  onChange(value: T): void;
}

export function Tabs<T extends string>({ label, value, options, onChange }: TabsProps<T>) {
  return (
    <div className="ui-tabs" role="tablist" aria-label={label}>
      {options.map((option) => (
        <button
          key={option.id}
          type="button"
          role="tab"
          aria-selected={option.id === value}
          className={option.id === value ? "active" : ""}
          onClick={() => onChange(option.id)}
        >
          {option.label}
          {option.count !== undefined && <span>{option.count}</span>}
        </button>
      ))}
    </div>
  );
}

export const SegmentedControl = Tabs;
