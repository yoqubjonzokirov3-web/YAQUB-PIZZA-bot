import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

interface EmptyStateProps {
  emoji?: string;
  icon?: ReactNode;
  title: string;
  text?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ emoji, icon, title, text, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-10 text-center', className)}>
      <div className="relative mb-4 grid h-24 w-24 place-items-center rounded-full bg-brand-800 ring-1 ring-white/[0.08]">
        <div className="absolute inset-0 rounded-full bg-gold/10 blur-xl" />
        <span className="relative text-5xl">{icon ?? emoji ?? '🍕'}</span>
      </div>
      <h2 className="text-xl font-extrabold">{title}</h2>
      {text && <p className="mt-1.5 max-w-[280px] text-sm leading-relaxed text-muted">{text}</p>}
      {action && <div className="mt-5 w-full max-w-[280px]">{action}</div>}
    </div>
  );
}
