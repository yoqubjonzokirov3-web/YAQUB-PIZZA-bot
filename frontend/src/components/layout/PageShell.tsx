import type { ReactNode } from 'react';
import { BottomNavigation } from './BottomNavigation';
import { cn } from '@/lib/utils';

interface PageShellProps {
  children: ReactNode;
  withNav?: boolean;
  className?: string;
}

/** Sahifa karkasi: markazlashgan mobil kenglik + pastki navigatsiya uchun joy */
export function PageShell({ children, withNav = true, className }: PageShellProps) {
  return (
    <main
      className={cn(
        'relative mx-auto min-h-[100dvh] w-full max-w-md',
        withNav && 'pb-[calc(env(safe-area-inset-bottom)+104px)]',
        className
      )}
    >
      {children}
      {withNav && <BottomNavigation />}
    </main>
  );
}
