'use client';

import { useCallback } from 'react';
import { translate, type TKey, type TVars } from '@/lib/i18n';
import { useLangStore } from '@/store/langStore';

/** Tarjima: const { t, lang } = useT(); t('cart.title') */
export function useT() {
  const lang = useLangStore((s) => s.lang);
  const t = useCallback((key: TKey, vars?: TVars) => translate(lang, key, vars), [lang]);
  return { t, lang };
}
