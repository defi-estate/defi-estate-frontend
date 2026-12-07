'use client';

import { useState, useSyncExternalStore, useTransition } from 'react';
import { useParams } from 'next/navigation';
import { useLocale, useTranslations } from 'next-intl';
import clsx from 'clsx';
import { Landmark, Menu, Moon, Sun, X } from 'lucide-react';
import { ConnectWallet } from '@/components/wallet/ConnectWallet';
import { Link, localeNames, routing, usePathname, useRouter, type Locale } from '@/i18n/routing';

const NAV_ITEMS = [
  { href: '/properties', key: 'properties' },
  { href: '/portfolio', key: 'portfolio' },
] as const;

type Theme = 'light' | 'dark';

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function readTheme(): Theme {
  return document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
}

/**
 * The theme lives on <html data-theme> (set before paint by the layout's inline
 * script), so read it as an external store. The server snapshot is the default.
 */
function useTheme(): [Theme, () => void] {
  const theme = useSyncExternalStore(subscribeToTheme, readTheme, () => 'dark' as const);

  function toggle() {
    const next: Theme = theme === 'light' ? 'dark' : 'light';
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem('theme', next);
    } catch {
      // Ignore storage errors (e.g. private mode); the theme still applies.
    }
  }

  return [theme, toggle];
}

export function Header() {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const params = useParams();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [menuOpen, setMenuOpen] = useState(false);
  const [theme, toggleTheme] = useTheme();

  function switchLocale(nextLocale: Locale) {
    if (nextLocale === locale) return;
    startTransition(() => {
      // usePathname() returns the path without the locale prefix, and params
      // fill in dynamic segments such as /properties/[id].
      router.replace(
        // @ts-expect-error -- params always match the current pathname.
        { pathname, params },
        { locale: nextLocale },
      );
    });
  }

  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  return (
    <header className="border-border bg-bg/90 sticky top-0 z-40 border-b backdrop-blur">
      <div className="relative mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-4 sm:px-6">
        <Link
          href="/"
          className="focus-visible:ring-primary flex items-center gap-2 font-semibold focus-visible:rounded-md focus-visible:ring-2 focus-visible:outline-none"
        >
          <Landmark className="text-primary h-5 w-5" aria-hidden />
          defi-estate
        </Link>

        <button
          type="button"
          className="focus-visible:ring-primary text-muted hover:text-text inline-flex items-center justify-center rounded-md p-2 focus-visible:ring-2 focus-visible:outline-none md:hidden"
          aria-expanded={menuOpen}
          aria-controls="primary-navigation"
          aria-label={menuOpen ? t('closeMenu') : t('openMenu')}
          onClick={() => setMenuOpen((open) => !open)}
        >
          {menuOpen ? (
            <X className="h-5 w-5" aria-hidden />
          ) : (
            <Menu className="h-5 w-5" aria-hidden />
          )}
        </button>

        <nav
          id="primary-navigation"
          aria-label={t('primary')}
          className={clsx(
            menuOpen ? 'flex' : 'hidden',
            'border-border bg-bg absolute inset-x-0 top-full flex-col gap-4 border-b px-4 py-4 text-sm md:static md:flex md:flex-row md:items-center md:gap-6 md:border-0 md:bg-transparent md:p-0',
          )}
        >
          {NAV_ITEMS.map(({ href, key }) => (
            <Link
              key={href}
              href={href}
              aria-current={isActive(href) ? 'page' : undefined}
              onClick={() => setMenuOpen(false)}
              className={clsx(
                'hover:text-text focus-visible:ring-primary rounded-md focus-visible:ring-2 focus-visible:outline-none',
                isActive(href) ? 'text-text font-medium' : 'text-muted',
              )}
            >
              {t(key)}
            </Link>
          ))}

          <div className="flex items-center gap-2">
            <label htmlFor="locale-switcher" className="sr-only">
              {t('language')}
            </label>
            <select
              id="locale-switcher"
              value={locale}
              disabled={isPending}
              onChange={(event) => switchLocale(event.target.value as Locale)}
              className="border-border bg-surface text-text focus-visible:ring-primary rounded-md border px-2 py-1 text-sm focus-visible:ring-2 focus-visible:outline-none"
            >
              {routing.locales.map((code) => (
                <option key={code} value={code}>
                  {localeNames[code]}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={toggleTheme}
              className="focus-visible:ring-primary text-muted hover:text-text inline-flex items-center justify-center rounded-md p-2 focus-visible:ring-2 focus-visible:outline-none"
              aria-label={theme === 'light' ? t('switchToDark') : t('switchToLight')}
            >
              {theme === 'light' ? (
                <Moon className="h-5 w-5" aria-hidden />
              ) : (
                <Sun className="h-5 w-5" aria-hidden />
              )}
            </button>
          </div>

          <ConnectWallet />
        </nav>
      </div>
    </header>
  );
}
