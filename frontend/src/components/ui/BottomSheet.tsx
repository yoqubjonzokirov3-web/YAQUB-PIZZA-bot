'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useDragControls, type PanInfo } from 'framer-motion';
import { X } from 'lucide-react';
import { useBackButton } from '@/hooks/useTelegram';
import { useT } from '@/hooks/useT';
import { cn } from '@/lib/utils';

export interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  title?: ReactNode;
  /** Pastga yopishtirilgan (sticky) qism — masalan CTA tugma */
  footer?: ReactNode;
  /** Sarlavhasiz, rasm bilan boshlanadigan sheet uchun */
  bare?: boolean;
  className?: string;
  contentClassName?: string;
}

let openSheets = 0;

/**
 * Pastdan tepaga chiquvchi modal (Framer Motion).
 * Tutqichdan pastga sudrab yoki fon/Telegram BackButton orqali yopiladi.
 */
export function BottomSheet({ open, onClose, children, title, footer, bare = false, className, contentClassName }: BottomSheetProps) {
  const [mounted, setMounted] = useState(false);
  const dragControls = useDragControls();
  const { t } = useT();

  useEffect(() => setMounted(true), []);

  // Telegram BackButton sheet'ni yopadi
  useBackButton(onClose, open);

  // Orqa fon scroll'ini bloklash
  useEffect(() => {
    if (!open) return;
    openSheets += 1;
    document.body.style.overflow = 'hidden';
    return () => {
      openSheets -= 1;
      if (openSheets <= 0) document.body.style.overflow = '';
    };
  }, [open]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 110 || info.velocity.y > 600) onClose();
  };

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true">
          <motion.div
            className="absolute inset-0 bg-black/65 backdrop-blur-[2px]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
          />
          <motion.div
            className={cn(
              'absolute inset-x-0 bottom-0 mx-auto flex max-w-md flex-col overflow-hidden rounded-t-[30px] bg-brand-900 shadow-[0_-20px_60px_-20px_rgba(0,0,0,0.8)] ring-1 ring-white/[0.08]',
              className
            )}
            style={{ maxHeight: 'calc(var(--app-height) * 0.94)' }}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 34, stiffness: 340 }}
            drag="y"
            dragListener={false}
            dragControls={dragControls}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={handleDragEnd}
          >
            {/* Tutqich + sarlavha (shu yerdan sudraladi) */}
            <div
              className={cn('z-10 shrink-0 touch-none', bare ? 'absolute inset-x-0 top-0 h-12' : 'relative px-5 pb-2 pt-3')}
              onPointerDown={(event) => dragControls.start(event)}
            >
              <div className={cn('mx-auto h-1.5 w-12 rounded-full', bare ? 'mt-3 bg-white/70 shadow' : 'bg-white/20')} />
              {!bare && title && (
                <div className="mt-3 flex items-center justify-between gap-3">
                  <h2 className="text-lg font-extrabold">{title}</h2>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label={t('common.close')}
                    className="grid h-9 w-9 place-items-center rounded-full bg-white/[0.08] text-muted hover:text-cream"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>
              )}
            </div>

            <div className={cn('min-h-0 flex-1 overflow-y-auto overscroll-contain', !bare && 'px-5 pb-5', contentClassName)}>
              {children}
            </div>

            {footer && (
              <div className="shrink-0 border-t border-white/[0.06] bg-brand-900/95 px-5 pt-3 pb-[calc(env(safe-area-inset-bottom)+14px)] backdrop-blur">
                {footer}
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>,
    document.body
  );
}
