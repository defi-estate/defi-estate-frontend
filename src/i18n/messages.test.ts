import { describe, expect, it } from 'bun:test';
import en from '../../messages/en.json';
import es from '../../messages/es.json';
import { locales } from './routing';

type Messages = { [key: string]: string | Messages };

function flatten(messages: Messages, prefix = ''): Record<string, string> {
  return Object.entries(messages).reduce<Record<string, string>>((acc, [key, value]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return typeof value === 'string'
      ? { ...acc, [path]: value }
      : { ...acc, ...flatten(value, path) };
  }, {});
}

const catalogs: Record<string, Record<string, string>> = {
  en: flatten(en as Messages),
  es: flatten(es as Messages),
};

describe('message catalogs', () => {
  it('exist for every configured locale', () => {
    expect(Object.keys(catalogs).sort()).toEqual([...locales].sort());
  });

  it('share exactly the same keys as English', () => {
    const reference = Object.keys(catalogs.en).sort();
    for (const [locale, catalog] of Object.entries(catalogs)) {
      expect({ locale, keys: Object.keys(catalog).sort() }).toEqual({ locale, keys: reference });
    }
  });

  it('use the same placeholders as English', () => {
    const placeholders = (text: string) =>
      [...text.matchAll(/\{(\w+)\s*[,}]/g)].map((m) => m[1]).sort();
    for (const [key, text] of Object.entries(catalogs.en)) {
      expect({ key, vars: placeholders(catalogs.es[key] ?? '') }).toEqual({
        key,
        vars: placeholders(text),
      });
    }
  });

  it('have no empty strings', () => {
    for (const [locale, catalog] of Object.entries(catalogs)) {
      for (const [key, text] of Object.entries(catalog)) {
        expect({ locale, key, empty: text.trim() === '' }).toEqual({ locale, key, empty: false });
      }
    }
  });
});
