import type { InputHTMLAttributes } from "react";

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export function FormField({ label, error, className = "", ...props }: FormFieldProps) {
  return (
    <label className="block text-xs text-ink/60">
      {label && <span className="block mb-0.5">{label}</span>}
      <input
        className={`w-full border rounded px-3 py-1.5 text-sm ${error ? "border-danger" : "border-line"} ${className}`}
        {...props}
      />
      {error && <p className="text-xs text-danger mt-0.5">{error}</p>}
    </label>
  );
}
