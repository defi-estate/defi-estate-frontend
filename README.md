# defi-estate-frontend

[![Frontend CI](https://github.com/defi-estate/defi-estate-frontend/actions/workflows/ci.yml/badge.svg)](https://github.com/defi-estate/defi-estate-frontend/actions/workflows/ci.yml)

Web app for [defi-estate](https://github.com/defi-estate), a real estate tokenization and rental yield platform on Stellar. Investors browse tokenized properties, track the shares they hold and claim their rental yield, signing every transaction themselves with the [Freighter](https://www.freighter.app/) wallet.

Built with Next.js 16 (App Router), React 19, Tailwind CSS 4, `next-intl` and `@stellar/stellar-sdk`.

## Contents

- [Features](#features)
- [Related repositories](#related-repositories)
- [Quick start](#quick-start)
- [Environment](#environment)
- [Pages](#pages)
- [How it works](#how-it-works)
- [Project layout](#project-layout)
- [Development](#development)
- [Testing](#testing)
- [Common tasks](#common-tasks)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)

## Features

- **Property marketplace**: filter tokenized properties by city, type and minimum yield, with server-rendered pagination that works without JavaScript.
- **Property details**: valuation, share price, expected yield, on-chain funding progress and a yield calculator.
- **Portfolio**: share balances read straight from the property token contracts, with estimated value and annual yield.
- **Yield claims**: investors claim rental yield from the yield distributor contract, signed in Freighter.
- **Transaction history**: mints, transfers and yield claims, exportable as CSV.
- **Operator tools**: KYC review queue and property registration, for operator accounts.
- **English and Spanish**, dark and light themes, and keyboard and screen reader support throughout.

## Related repositories

| Repository                                                                     | Role                                                                     |
| ------------------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| [defi-estate-backend](https://github.com/defi-estate/defi-estate-backend)     | REST API this app reads from; signs admin actions                        |
| [defi-estate-contract](https://github.com/defi-estate/defi-estate-contract)   | Soroban contracts investors sign against (share transfers, yield claims) |

## Quick start

Requirements: [Bun](https://bun.sh) 1.3+.

```bash
bun install
cp .env.example .env.local
bun run dev            # http://localhost:3000 (redirects to /en)
```

The defaults in `.env.example` expect the backend on port 3001. To run without it, set `NEXT_PUBLIC_USE_MOCK_API=true` in `.env.local`: the app then serves the fixtures in `src/services/mock-data.ts`. CI builds, the e2e suite and Lighthouse use the same mode.

For wallet features, install the [Freighter](https://www.freighter.app/) extension and switch it to the network set in `NEXT_PUBLIC_STELLAR_NETWORK` (Testnet by default).

## Environment

`NEXT_PUBLIC_*` values are inlined into the browser bundle **at build time**, so changing one means rebuilding. The required ones are validated when `next.config.ts` loads (`src/lib/env.ts`), so a misconfigured build fails early with a readable message.

| Variable                           | Required | Purpose                                                                                |
| ---------------------------------- | -------- | -------------------------------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`              | yes      | Backend base URL, e.g. `http://localhost:3001`.                                        |
| `NEXT_PUBLIC_STELLAR_NETWORK`      | yes      | `testnet` or `mainnet`. Selects the RPC, passphrase and contract IDs in `src/shared/contracts/`. |
| `NEXT_PUBLIC_SITE_URL`             | no       | Public URL, used for metadata, `sitemap.xml` and `robots.txt`.                         |
| `NEXT_PUBLIC_PROPERTY_IMAGE_HOSTS` | no       | Comma-separated hosts allowed for property images (`next/image`).                      |
| `NEXT_PUBLIC_USE_MOCK_API`         | no       | `true` serves fixture data instead of calling the backend.                             |
| `SKIP_ENV_VALIDATION`              | no       | `true` skips validation, e.g. for a type-check without a `.env` file.                  |

Never commit `.env*` files other than `.env.example`.

## Pages

Every page lives under a locale prefix (`/en`, `/es`). Visiting a path without one, such as `/properties`, redirects using the browser language or the `NEXT_LOCALE` cookie.

| Route                                 | Who          | What                                                    |
| ------------------------------------- | ------------ | ------------------------------------------------------- |
| `/[locale]`                           | everyone     | Landing page                                            |
| `/[locale]/properties`                | everyone     | Property list with filters (`?city=&type=&minYield=&page=`) |
| `/[locale]/properties/[id]`           | everyone     | Property details, funding progress, yield calculator    |
| `/[locale]/portfolio`                 | wallet       | Holdings, totals and yield claims                       |
| `/[locale]/portfolio/history`         | wallet       | Transaction history and CSV export                      |
| `/[locale]/operator/kyc`              | operator     | KYC review queue                                        |
| `/[locale]/operator/properties/new`   | operator     | Register a property                                     |

Operators sign in by signing a one-time message in Freighter (`src/lib/sign-in.ts`); the token is kept in `sessionStorage`. Operator pages check the role through `GET /auth/me` to decide what to show. The backend authorizes every operator request on its own.

## How it works

```
Browser ── Freighter (signs investor transactions)
   │
   ▼
Next.js app ──► defi-estate-backend (REST: properties, history, KYC, operator actions)
   │
   └──────────► Soroban RPC (reads: supply, balances, claimable yield; submits signed claims)
```

- **Server components fetch, client components sign.** Pages that only show data (property list and details) render on the server through `src/services/api.ts`. Anything that touches the wallet is a client component.
- **Investors sign their own transactions.** Yield claims are built in `src/lib/claim.ts`, prepared by the RPC, signed in Freighter and then submitted. Admin actions are signed by the backend, never in the browser.
- **Reads need no wallet.** `src/lib/soroban.ts` simulates read-only contract calls (`total_supply`, `max_supply`, `balance`, `claimable`), so it is safe to call from server components.
- **Contract IDs are data.** They live in `src/shared/contracts/contracts.<network>.json`, never in code. A contract with no recorded deployment is `null`, and the UI explains that the feature is not available yet.
- **Errors are values.** API calls resolve to `Result<T>` (`{ ok: true, data }` or `{ ok: false, message, status }`) instead of throwing, so every page has an explicit error state.

## Project layout

| Path                         | What it is                                                                   |
| ---------------------------- | ---------------------------------------------------------------------------- |
| `src/app/[locale]/`          | Localized App Router pages, layouts, loading and error states                |
| `src/app/sitemap.ts`, `robots.ts` | SEO routes (outside the locale segment)                                 |
| `src/proxy.ts`               | Locale routing (Next.js 16 proxy, formerly middleware)                       |
| `src/components/ui/`         | Design system components                                                     |
| `src/components/`            | Feature components: `layout`, `property`, `portfolio`, `wallet`, `operator`  |
| `src/services/api.ts`        | Typed backend client; `mock-data.ts` holds the fixtures                      |
| `src/lib/soroban.ts`         | Read-only contract calls (server-safe)                                       |
| `src/lib/claim.ts`           | Investor-signed yield claims (client only)                                   |
| `src/lib/stellar.ts`         | Pure Stellar helpers: active network, explorer links, token amounts, `TxError` |
| `src/lib/`                   | Other pure helpers: formatting, yield math, CSV, filters, env validation     |
| `src/hooks/`                 | Client hooks, such as `useAsyncResult`                                       |
| `src/shared/`                | Domain types, schemas and contract IDs, **mirrored from the backend repo**   |
| `messages/`                  | `en` and `es` translations                                                   |
| `src/app/globals.css`        | Design tokens for the dark and light themes                                  |
| `e2e/`                       | Playwright tests                                                             |
| `docs/design-system.md`      | Tokens, components and UI rules                                              |

## Development

```bash
bun run dev            # dev server on :3000
make check             # everything CI runs: type-check, lint, prettier, unit tests, build
make fix               # format with prettier
bun run storybook      # component explorer on :6006
```

Ground rules (the full list is in [CLAUDE.md](CLAUDE.md)):

- `make check` must pass before a change is done.
- Use the design system: tokens from `globals.css`, components from `src/components/ui`, documented in [docs/design-system.md](docs/design-system.md). No hardcoded colors.
- Icons come from `lucide-react` only; decorative icons get `aria-hidden`.
- All user-facing text goes through `next-intl` (`messages/*.json`).
- Changes to `src/shared` must be made in `defi-estate-backend` too.

## Testing

| Suite      | Command                 | What it covers                                                         |
| ---------- | ----------------------- | ---------------------------------------------------------------------- |
| Unit       | `bun test`              | `src/**/*.test.ts`: helpers, API client, schemas, translation parity   |
| End-to-end | `bun run test:e2e`      | Playwright smoke tests of the main flows, against the mock API         |
| Components | `bun run build-storybook` | Builds every story; the a11y addon flags accessibility violations    |

Unit tests run with a fixed environment (`src/test/setup.ts`), so your `.env` does not affect them.

The first e2e run needs a browser: `bunx playwright install --with-deps chromium`. Playwright builds the app and starts it on port 3100 with the mock API. When adding or changing a page or navigation flow, update the tests in `e2e/`.

## Common tasks

**Record a contract deployment.** Set its ID in `src/shared/contracts/contracts.<network>.json` (mirror the change in the backend). No code change needed.

**Add or change copy.** Edit both `messages/en.json` and `messages/es.json`. `bun test` fails if their keys or `{placeholders}` differ.

**Add a language.** Add the code to `locales` and `localeNames` in `src/i18n/routing.ts`, then add `messages/<code>.json` with every key from `en.json`.

**Add a page.** Create it under `src/app/[locale]/`, link to it with `Link` from `@/i18n/routing` (not `next/link`) so the locale is kept, and add an e2e test.

**Add a design token.** Define it on `:root` and under `[data-theme='light']` in `globals.css`, expose it in `@theme inline`, and document it in `docs/design-system.md`.

## Troubleshooting

| Symptom                                               | Fix                                                                                       |
| ----------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `Invalid environment variables` on build or dev       | Copy `.env.example` to `.env.local` and set the required values.                          |
| Properties page shows "Could not load properties"     | Check the backend is running at `NEXT_PUBLIC_API_URL`, or use `NEXT_PUBLIC_USE_MOCK_API=true`. |
| "Freighter is not installed" when connecting          | Install the extension and reload the page.                                               |
| Banner says Freighter is on the wrong network         | Switch networks in Freighter to match `NEXT_PUBLIC_STELLAR_NETWORK`.                      |
| Claim fails with "Account not funded"                 | Fund the account on that network (on Testnet, use Friendbot).                             |
| Property images do not load                           | Add the image host to `NEXT_PUBLIC_PROPERTY_IMAGE_HOSTS` and rebuild.                     |
| No funding progress on a property                     | The property has no `tokenContractId` yet; if it says "unavailable", the RPC read failed. |
| Claim section says no distributor is set up           | Record the `yieldDistributor` ID in `src/shared/contracts/contracts.<network>.json`.     |

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). In short: one logical change per commit using [Conventional Commits](https://www.conventionalcommits.org/) (`<type>(<scope>): <summary>`, scopes `ui`, `properties`, `wallet`, `shared`, `ci`, `docs`), `make check` and `bun run test:e2e` passing, then a pull request using the template.

Report vulnerabilities privately to the maintainers rather than in a public issue.
