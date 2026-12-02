'use client';

import { motion } from 'framer-motion';
import { haptic } from '@/lib/telegram';
import { cn } from '@/lib/utils';

export interface SwitchProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: string;
  disabled?: boolean;
  className?: string;
}

export function Switch({ checked, onChange, label, disabled = false, className }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={(event) => {
        event.stopPropagation();
        haptic.selection();
        onChange(!checked);
      }}
      className={cn(
        'relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full p-1 transition-colors duration-200',
        checked ? 'justify-end bg-gold shadow-glow' : 'justify-start bg-white/15',
        disabled && 'opacity-50',
        className
      )}
    >
      <motion.span
        layout
        transition={{ type: 'spring', stiffness: 600, damping: 34 }}
        className={cn('h-6 w-6 rounded-full shadow-md', checked ? 'bg-brand-900' : 'bg-white')}
      />
    </button>
  );
}
