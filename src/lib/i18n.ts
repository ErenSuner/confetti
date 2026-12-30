import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import * as Localization from 'expo-localization';

import en from '../locales/en.json';
import tr from '../locales/tr.json';
import es from '../locales/es.json';
import fr from '../locales/fr.json';
import de from '../locales/de.json';
import pt from '../locales/pt.json';
import it from '../locales/it.json';
import id from '../locales/id.json';
import nl from '../locales/nl.json';
import pl from '../locales/pl.json';

export type AppLanguage = 'tr' | 'en' | 'es' | 'fr' | 'de' | 'pt' | 'it' | 'id' | 'nl' | 'pl';

export const SUPPORTED_LANGUAGES: { code: AppLanguage; label: string }[] = [
  { code: 'tr', label: 'Türkçe' },
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Español' },
  { code: 'fr', label: 'Français' },
  { code: 'de', label: 'Deutsch' },
  { code: 'pt', label: 'Português' },
  { code: 'it', label: 'Italiano' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'nl', label: 'Nederlands' },
  { code: 'pl', label: 'Polski' },
];

const SUPPORTED_CODES = new Set<string>(SUPPORTED_LANGUAGES.map((l) => l.code));

export function resolveAppLanguage(raw: string | null | undefined): AppLanguage {
  const base = raw?.split(/[-_]/)[0]?.toLowerCase();
  if (base && SUPPORTED_CODES.has(base)) return base as AppLanguage;
  return 'en';
}

const resources = {
  en: { translation: en },
  tr: { translation: tr },
  es: { translation: es },
  fr: { translation: fr },
  de: { translation: de },
  pt: { translation: pt },
  it: { translation: it },
  id: { translation: id },
  nl: { translation: nl },
  pl: { translation: pl },
};

// Matches the first supported language in the phone's locale list, falling
// back to English when none of them are supported.
function initialLanguage(): AppLanguage {
  try {
    for (const locale of Localization.getLocales()) {
      const base = locale.languageCode?.toLowerCase();
      if (base && SUPPORTED_CODES.has(base)) return base as AppLanguage;
    }
    return 'en';
  } catch {
    return 'en';
  }
}

i18n
  .use(initReactI18next)
  .init({
    compatibilityJSON: 'v4',
    resources,
    lng: initialLanguage(),
    fallbackLng: 'en',
    interpolation: {
      escapeValue: false, // RN has no HTML to escape; our values are plain text
    },
  });

export default i18n;
