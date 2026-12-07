# defi-estate-frontend

Web app for [defi-estate](https://github.com/defi-estate), a real estate tokenization and rental yield platform on Stellar. Built with Next.js 16, React 19, Tailwind CSS 4 and `lucide-react`, with Freighter wallet connect.

## Related repositories

- [defi-estate-backend](https://github.com/defi-estate/defi-estate-backend): REST API this app reads from
- [defi-estate-contract](https://github.com/defi-estate/defi-estate-contract): Soroban contracts investors sign against (transfers, yield claims)

## Quick start

Requirements: [Bun](https://bun.sh) 1.3+, and the backend running on port 3001.

```bash
bun install
cp .env.example .env.local
bun run dev            # http://localhost:3000 (redirects to /en)
```

Install the [Freighter](https://www.freighter.app/) extension and switch it to Testnet to use wallet features.

No backend handy? Set `NEXT_PUBLIC_USE_MOCK_API=true` to serve the fixtures in `src/services/mock-data.ts`. The e2e suite, CI builds and Lighthouse use the same mode.

## Environment

| Variable                           | Required | Purpose                                                        |
| ---------------------------------- | -------- | -------------------------------------------------------------- |
| `NEXT_PUBLIC_API_URL`              | yes      | Backend base URL. Validated at build time (`src/lib/env.ts`).  |
| `NEXT_PUBLIC_STELLAR_NETWORK`      | yes      | `testnet` or `mainnet`; selects `src/shared/contracts/*.json`. |
| `NEXT_PUBLIC_SITE_URL`             | no       | Canonical URL for metadata, `sitemap.xml` and `robots.txt`.    |
| `NEXT_PUBLIC_PROPERTY_IMAGE_HOSTS` | no       | Comma-separated hosts allowed for property images.             |
| `NEXT_PUBLIC_USE_MOCK_API`         | no       | `true` serves fixture data instead of calling the backend.     |

## Layout

| Path                                | What it is                                                                 |
| ----------------------------------- | -------------------------------------------------------------------------- |
| `src/app/[locale]/`                 | Localized App Router pages: home, properties, portfolio, operator tools    |
| `src/proxy.ts`                      | Locale routing (`/properties` → `/en/properties`)                          |
| `src/components/ui/`                | Design system components (see the design system doc)                       |
| `src/components/`                   | Feature components: layout, property, portfolio, wallet, operator          |
| `src/services/api.ts`               | Typed backend client returning `Result<T>` instead of throwing             |
| `src/lib/soroban.ts`                | Read-only contract calls (supply, balances, claimable yield), server-safe  |
| `src/lib/claim.ts`                  | Investor-signed yield claims through Freighter (client only)               |
| `src/lib/stellar.ts`                | Pure Stellar helpers: active network, explorer links, token amounts        |
| `src/hooks/`                        | Client hooks such as `useAsyncResult`                                      |
| `src/shared/`                       | Domain types, schemas and contract IDs (mirrored from the backend repo)    |
| `messages/`                         | `en` and `es` translations                                                 |
| `src/app/globals.css`               | Design tokens for the dark and light themes                                |

## Commands

```bash
make check             # same as CI: type-check, lint, prettier, unit tests, build
bun test               # unit tests (src/**/*.test.ts)
bun run test:e2e       # Playwright smoke tests against the mock API
bun run storybook      # component explorer on :6006
make fix               # prettier
```

Design system: [docs/design-system.md](docs/design-system.md).
