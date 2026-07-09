import { forwardRef, type InputHTMLAttributes } from 'react';

interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
}

export const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput({ label, error, ...props }, ref) {
  return (
    <label className="form-field">
      <span>{label}</span>
      <input ref={ref} {...props} />
      {error && <small>{error}</small>}
    </label>
  );
});
