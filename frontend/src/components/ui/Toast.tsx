'use client';

import { AnimatePresence, motion } from 'framer-motion';
import { AlertCircle, CheckCircle2, Info } from 'lucide-react';
import { create } from 'zustand';
import { cn } from '@/lib/utils';

type ToastType = 'success' | 'error' | 'info';

interface ToastItem {
  id: number;
  message: string;
  type: ToastType;
}

interface ToastState {
  toasts: ToastItem[];
  push: (message: string, type: ToastType) => void;
  dismiss: (id: number) => void;
}

let seq = 0;

const useToastStore = create<ToastState>((set, get) => ({
  toasts: [],
  push: (message, type) => {
    seq += 1;
    const id = seq;
    set({ toasts: [...get().toasts.slice(-2), { id, message, type }] });
    window.setTimeout(() => get().dismiss(id), type === 'error' ? 3800 : 2200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

export const toast = {
  success: (message: string) => useToastStore.getState().push(message, 'success'),
  error: (message: string) => useToastStore.getState().push(message, 'error'),
  info: (message: string) => useToastStore.getState().push(message, 'info'),
};

const ICONS = {
  success: <CheckCircle2 className="h-5 w-5 text-emerald-300" aria-hidden />,
  error: <AlertCircle className="h-5 w-5 text-hot-soft" aria-hidden />,
  info: <Info className="h-5 w-5 text-gold" aria-hidden />,
};

export function Toaster() {
  const toasts = useToastStore((s) => s.toasts);
  const dismiss = useToastStore((s) => s.dismiss);

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] mx-auto flex max-w-md flex-col items-center gap-2 px-4 pt-[calc(env(safe-area-inset-top)+12px)]"
    >
      <AnimatePresence initial={false}>
        {toasts.map((t) => (
          <motion.button
            key={t.id}
            type="button"
            layout
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.96 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            onClick={() => dismiss(t.id)}
            className={cn(
              'pointer-events-auto flex w-full items-center gap-3 rounded-2xl px-4 py-3 text-left text-sm font-semibold text-cream shadow-card glass ring-1',
              t.type === 'error' ? 'ring-hot/40' : t.type === 'success' ? 'ring-emerald-400/25' : 'ring-gold/30'
            )}
          >
            {ICONS[t.type]}
            <span className="flex-1">{t.message}</span>
          </motion.button>
        ))}
      </AnimatePresence>
    </div>
  );
}
