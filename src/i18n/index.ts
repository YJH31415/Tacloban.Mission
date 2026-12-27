import ko from './ko';
import en from './en';
import waray from './waray';
export type SiteLanguage = 'ko' | 'en' | 'waray';
const dictionaries = { ko, en, waray };
export const localeFor = (language: SiteLanguage): string => language === 'ko' ? 'ko-KR' : language === 'waray' ? 'war-PH' : 'en-US';
export function translate(language: SiteLanguage, key: string, fallback?: string): string {
  const value = dictionaries[language][key];
  if (value) return value;
  return fallback ?? (language === 'ko' ? key : key);
}
export function translatePair(language: SiteLanguage, korean: string, english: string): string {
  if (language === 'ko') return translate('ko', english, korean);
  if (language === 'waray') return translate('waray', english, english);
  return translate('en', english, english);
}
