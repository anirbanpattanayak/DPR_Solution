import type { SelectHTMLAttributes } from "react";

interface SelectOption {
  value: string;
  label: string;
}

interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, "children"> {
  label?: string;
  options: SelectOption[];
  placeholder?: string;
  error?: string;
}

export function Select({ label, options, placeholder, error, className = "", ...props }: SelectProps) {
  return (
    <label className="block text-xs text-ink/60">
      {label && <span className="block mb-0.5">{label}</span>}
      <select
        className={`w-full border rounded px-2 py-1 text-sm ${error ? "border-danger" : "border-line"} ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>{opt.label}</option>
        ))}
      </select>
      {error && <p className="text-xs text-danger mt-0.5">{error}</p>}
    </label>
  );
}
