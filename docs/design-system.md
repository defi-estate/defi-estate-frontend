# Design system

## Foundations

Tokens are CSS custom properties in `src/app/globals.css`, exposed to Tailwind through `@theme inline`, so use utility classes such as `bg-surface`, `text-muted`, `border-border`, `text-primary`.

| Token                                       | Use                               |
| ------------------------------------------- | --------------------------------- |
| `--color-bg`                                | page background                   |
| `--color-surface`, `--color-surface-raised` | cards, inputs, hover states       |
| `--color-border`                            | dividers and card borders         |
| `--color-text`, `--color-text-muted`        | primary and secondary text        |
| `--color-primary`, `--color-primary-strong` | actions, positive figures (yield) |
| `--color-accent`                            | highlights                        |
| `--color-danger`                            | errors                            |
| `--radius-card`                             | card corner radius                |

## Theming

The app ships two themes, dark (default) and light. Every token above is defined twice in `src/app/globals.css`: once on `:root` for dark and once under `[data-theme='light']` for light. Components never branch on the theme; they only use the token utilities, so both themes come for free.

- Default: with no stored choice, the theme follows the OS via `prefers-color-scheme`.
- Toggle: the header renders a `Sun` / `Moon` button (from `lucide-react`) that switches the theme and writes the choice to `localStorage`.
- No flash: an inline script in the document head applies the stored (or OS) theme to `<html data-theme>` before first paint, so the wrong theme is never shown.

Rules for contributors:

- Any new token must get a light value under `[data-theme='light']` in the same change.
- Never hardcode colors (hex, `rgb()`, named colors) in components; use token utilities so both themes stay correct.
- Check new UI in both themes and keep text/background pairs at WCAG AA contrast.

## Components

Shared components live in `src/components/ui`. Each has a story in Storybook (`bun run storybook`), with a toolbar switch for both themes.

| Component                       | Use                                                                                       |
| ------------------------------- | ----------------------------------------------------------------------------------------- |
| `Button`                        | Actions. Variants `primary`, `secondary`, `ghost`, `danger`; sizes `sm`, `md`. Defaults to `type="button"`. |
| `ButtonLink`                    | Navigation that looks like a button. Locale-aware (`@/i18n/routing` `Link`). Never wrap a `Button` in a link. |
| `buttonClasses()`               | Button styling for other elements, such as an in-page anchor.                             |
| `Card`                          | Surfaces: `bg-surface`, `border-border`, `rounded-card`.                                  |
| `Field`                         | Label, control, hint and error, linked with `aria-describedby` / `aria-invalid`.          |
| `Input`, `Textarea`, `Select`   | Form controls sharing one style; invalid state comes from `Field`.                       |
| `Alert`                         | Inline messages: `info`, `success`, `warning`, `error` (errors use `role="alert"`).       |
| `Badge`                         | Status pills: `neutral`, `primary`, `warning`, `danger`.                                  |
| `EmptyState`                    | Nothing-to-show placeholder with optional icon and action.                                |
| `ProgressBar`                   | Accessible progress (`role="progressbar"`), e.g. funding.                                 |
| `Skeleton`                      | Loading placeholder.                                                                      |
| `Toast`                         | Transient notifications via `Toaster` + `useToast`.                                       |

Tints such as `bg-primary/10` or `border-danger/40` are fine: they are derived from tokens, so they follow the theme.

### Property photos: the share mosaic

Photos of properties go through `ShareMosaic` (`src/components/property`). It is the one place the app spends motion, because the motion carries information:

1. The photo is traced into a blueprint in the browser, so it works for any uploaded image.
2. Photo tiles are laid from the ground up until they match the shares sold on-chain. Unsold shares stay a drawing.
3. Shares the visitor is considering are added next, outlined in `accent`.

The canvas is decorative and `aria-hidden`; the image keeps its alt text and the numbers are always given as text too. With `prefers-reduced-motion` the final picture is drawn at once. Demo photo credits are in `docs/photos.md`.

### Forms

```tsx
<Field label={t('fields.name')} hint={t('hints.name')} error={errors.name?.message}>
  <Input {...register('name')} />
</Field>
```

`Field` fills in the control's `id` when it has none, so labels always work.

### Toast

Toasts are short-lived success, error and info messages, for example after connecting a wallet or claiming yield. Wrap the app in `Toaster` (once, near the root) and call `useToast` from any client component inside it.

```tsx
const { toast } = useToast();

toast({ title: "Wallet connected", variant: "success" });
toast({ title: "Connection failed", description: error.message, variant: "error" });
```

Variants:

| Variant   | Icon (lucide)    | Token usage                          |
| --------- | ---------------- | ------------------------------------ |
| `success` | `CircleCheck`    | `text-primary` accent                |
| `error`   | `CircleAlert`    | `text-danger` accent                 |
| `info`    | `Info`           | `text-muted` accent                  |

All variants use `bg-surface-raised`, `border-border`, `text-text` and `rounded-card`; icons are decorative (`aria-hidden`).

Behaviour:

- Toasts auto-dismiss after 5 seconds.
- Each toast has a close button that is keyboard focusable, so it can be dismissed with `Enter`/`Space` (or `Escape` while focused).
- The toast region uses `aria-live="polite"` (and `role="status"`) so screen readers announce new toasts; error toasts use `aria-live="assertive"` for immediate announcement.

Where it is used:

- `src/components/wallet/ConnectWallet.tsx` — connection errors, disconnect
- `src/components/portfolio/ClaimYield.tsx` — successful claims
- `src/app/[locale]/operator/*` — review and registration results

### Skeleton

`Skeleton` renders a placeholder block used while content is loading. It is purely decorative: it is hidden from assistive technology (`aria-hidden`) and marked with `role="presentation"`, so it should always be paired with a meaningful loading announcement elsewhere (for example the `loading.tsx` route files).

Props:

| Prop        | Type                  | Default | Description                                              |
| ----------- | --------------------- | ------- | -------------------------------------------------------- |
| `size`      | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | — | Preset size. Omit it when sizing with `className` |
| `className` | `string`              | —       | Extra utility classes; use to set size, shape and layout |
| `...props`  | `HTMLAttributes<HTMLDivElement>` | — | Any other `div` attributes are forwarded to the root element |

Token usage:

- Background: `bg-surface-raised` (never a raw color value)
- Corner radius: `rounded-card` (from `--radius-card`)
- Subtle pulse animation via `animate-pulse`, disabled under `prefers-reduced-motion`

Example:

```tsx
<Skeleton className="h-4 w-2/3" />
<Skeleton className="h-48 w-full" />
```

Where it is used:

- `src/app/[locale]/properties/loading.tsx` — property list loading state
- `src/app/[locale]/properties/[id]/loading.tsx` — property detail loading state
- portfolio, history and KYC pages while data loads

Icons come from `lucide-react` only. Decorative icons get `aria-hidden`.

Add a token or component here before using a new color or pattern in a feature.
## Copy and formatting

- All user-facing text comes from `messages/<locale>.json` via `next-intl`. A unit test fails when locales drift apart in keys or placeholders.
- Format money, percentages, numbers and dates with `src/lib/format.ts`, passing the current locale (`useLocale()` / `getLocale()`).
- Token amounts from contracts are `bigint`; format them with `formatTokenAmount` (`src/lib/stellar.ts`), never through `Number`.
