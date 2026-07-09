import type { ButtonHTMLAttributes } from 'react';

export function PrimaryButton({ className = '', children, ...props }: Readonly<ButtonHTMLAttributes<HTMLButtonElement>>) {
  return <button className={`button button-primary ${className}`} {...props}>{children}</button>;
}
