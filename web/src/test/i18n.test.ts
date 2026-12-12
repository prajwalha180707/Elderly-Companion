import { describe, expect, it } from 'vitest';
import { translate, translations } from '../i18n';
import { en } from '../i18n/locales/en';

const LANGUAGES = ['en', 'hi', 'kn'] as const;

describe('translation dictionaries', () => {
  const englishKeys = Object.keys(en).sort();

  it.each(['hi', 'kn'] as const)('has exactly the English key set for %s', (language) => {
    expect(Object.keys(translations[language]).sort()).toEqual(englishKeys);
  });

  it.each(LANGUAGES)('has no empty strings for %s', (language) => {
    for (const [key, value] of Object.entries(translations[language])) {
      expect(value.trim(), `empty translation for ${language}:${key}`).not.toBe('');
    }
  });

  it('keeps the English placeholder tokens in every language', () => {
    for (const language of ['hi', 'kn'] as const) {
      for (const key of Object.keys(en) as (keyof typeof en)[]) {
        const expected = en[key].match(/\{\w+\}/g) ?? [];
        const actual = translations[language][key].match(/\{\w+\}/g) ?? [];
        expect(actual, `placeholders differ for ${language}:${key}`).toEqual(expected);
      }
    }
  });

  it('returns different text for each language', () => {
    const english = translate('en', 'nav.home');
    expect(english).toBe('Home');
    expect(translate('hi', 'nav.home')).not.toBe(english);
    expect(translate('kn', 'nav.home')).not.toBe(english);
  });

  it('replaces named placeholders', () => {
    expect(translate('en', 'common.openWith', { name: 'Elderly Care' })).toBe(
      'Open Elderly Care',
    );
  });
});
