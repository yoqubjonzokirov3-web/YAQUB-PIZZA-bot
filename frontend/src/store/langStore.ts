import { create } from 'zustand';

export type Lang = 'uz' | 'ru';
export const LANGS: Lang[] = ['uz', 'ru'];

const STORAGE_KEY = 'yp_lang';

interface LangState {
  lang: Lang;
  setLang: (lang: Lang) => void;
}

function applyDocumentLang(lang: Lang) {
  try {
    document.documentElement.lang = lang;
  } catch {
    /* SSR */
  }
}

/**
 * Ilova tili (o'zbekcha / ruscha). Standart — o'zbekcha.
 * Tanlov localStorage'da saqlanadi; SSR bilan mos bo'lishi uchun
 * birinchi render doim 'uz', keyin initLangFromStorage() tiklaydi.
 */
export const useLangStore = create<LangState>((set) => ({
  lang: 'uz',
  setLang: (lang) => {
    set({ lang });
    applyDocumentLang(lang);
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      /* private mode */
    }
  },
}));

export function initLangFromStorage() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'uz' || saved === 'ru') {
      useLangStore.setState({ lang: saved });
      applyDocumentLang(saved);
    }
  } catch {
    /* private mode */
  }
}

/** React'dan tashqarida (formatPrice, api xatolari) joriy til */
export const getLang = (): Lang => useLangStore.getState().lang;
