'use client';

import { forwardRef, useId, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

const FIELD_BASE =
  'w-full rounded-2xl bg-white/[0.06] text-[15px] text-cream placeholder:text-muted/70 ring-1 ring-white/10 ' +
  'transition focus:bg-white/[0.08] focus:outline-none focus:ring-2 focus:ring-gold/70 disabled:opacity-60';

interface FieldWrapperProps {
  id: string;
  label?: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
}

function FieldWrapper({ id, label, hint, error, children, className }: FieldWrapperProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {label && (
        <label htmlFor={id} className="pl-1 text-[13px] font-semibold text-muted">
          {label}
        </label>
      )}
      {children}
      {error ? (
        <p className="pl-1 text-xs font-medium text-hot-soft">{error}</p>
      ) : hint ? (
        <p className="pl-1 text-xs text-muted/80">{hint}</p>
      ) : null}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
  icon?: ReactNode;
  rightSlot?: ReactNode;
  wrapperClassName?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { label, hint, error, icon, rightSlot, className, wrapperClassName, id, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldWrapper id={inputId} label={label} hint={hint} error={error} className={wrapperClassName}>
      <div className="relative">
        {icon && <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted">{icon}</span>}
        <input
          ref={ref}
          id={inputId}
          aria-invalid={!!error || undefined}
          className={cn(FIELD_BASE, 'h-12', icon ? 'pl-11' : 'pl-4', rightSlot ? 'pr-12' : 'pr-4', error && 'ring-hot/60', className)}
          {...rest}
        />
        {rightSlot && <span className="absolute right-2 top-1/2 -translate-y-1/2">{rightSlot}</span>}
      </div>
    </FieldWrapper>
  );
});

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
  wrapperClassName?: string;
}

export const Textarea = forwardRef<HTMLTextAreaElement, TextareaProps>(function Textarea(
  { label, hint, error, className, wrapperClassName, id, rows = 3, ...rest },
  ref
) {
  const autoId = useId();
  const inputId = id ?? autoId;
  return (
    <FieldWrapper id={inputId} label={label} hint={hint} error={error} className={wrapperClassName}>
      <textarea
        ref={ref}
        id={inputId}
        rows={rows}
        aria-invalid={!!error || undefined}
        className={cn(FIELD_BASE, 'resize-none px-4 py-3 leading-relaxed', error && 'ring-hot/60', className)}
        {...rest}
      />
    </FieldWrapper>
  );
});
