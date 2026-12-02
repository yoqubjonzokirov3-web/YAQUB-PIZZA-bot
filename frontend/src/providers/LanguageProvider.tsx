'use client';

import { Fragment, useEffect, type ReactNode } from 'react';
import { initLangFromStorage, useLangStore } from '@/store/langStore';

/**
 * Saqlangan tilni tiklaydi va til almashganda sahifa daraxtini qayta chizadi
 * (narxlar "so'm/сум" va boshqa matnlar ham darhol yangilanishi uchun).
 */
export function LanguageProvider({ children }: { children: ReactNode }) {
  const lang = useLangStore((s) => s.lang);

  useEffect(() => {
    initLangFromStorage();
  }, []);

  return <Fragment key={lang}>{children}</Fragment>;
}
