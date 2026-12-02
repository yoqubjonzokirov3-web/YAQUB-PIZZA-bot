import type { HTMLAttributes } from 'react';
import { cn } from '@/lib/utils';

type BadgeVariant = 'hot' | 'gold' | 'success' | 'muted' | 'info' | 'outline' | 'glass';

const VARIANTS: Record<BadgeVariant, string> = {
  hot: 'bg-hot text-white',
  gold: 'bg-gold text-brand-900',
  success: 'bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30',
  muted: 'bg-white/[0.08] text-muted ring-1 ring-white/10',
  info: 'bg-sky-400/15 text-sky-200 ring-1 ring-sky-300/30',
  outline: 'bg-transparent text-gold ring-1 ring-gold/50',
  glass: 'bg-black/40 text-cream backdrop-blur-md ring-1 ring-white/15',
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: 'sm' | 'md';
}

export function Badge({ variant = 'muted', size = 'sm', className, children, ...rest }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 whitespace-nowrap rounded-full font-bold leading-none',
        size === 'sm' ? 'px-2 py-1 text-[10.5px]' : 'px-3 py-1.5 text-xs',
        VARIANTS[variant],
        className
      )}
      {...rest}
    >
      {children}
    </span>
  );
}
