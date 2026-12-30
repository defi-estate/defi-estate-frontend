import { test, expect } from '@playwright/test';

// Fixtures served by the mock API (src/services/mock-data.ts).
const LISBON = { id: 'sunset-apartments', name: 'Sunset Apartments' };
const PORTO = { id: 'harbor-offices', name: 'Harbor Offices' };

test('redirects the bare root to the default locale', async ({ page }) => {
  await page.goto('/');
  await expect(page).toHaveURL(/\/en$/);
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
});

test('home links to the property list', async ({ page }) => {
  await page.goto('/en');
  await page.getByRole('main').getByRole('link', { name: 'Browse properties' }).click();
  await expect(page).toHaveURL(/\/en\/properties$/);
  await expect(page.getByRole('heading', { name: 'Properties', level: 1 })).toBeVisible();
});

test('property list shows cards', async ({ page }) => {
  await page.goto('/en/properties');
  await expect(page.getByRole('heading', { name: LISBON.name })).toBeVisible();
  await expect(page.getByRole('heading', { name: PORTO.name })).toBeVisible();
});

test('mock mode is labelled as a demo', async ({ page }) => {
  await page.goto('/en');
  await expect(page.getByText(/these properties are fictional/)).toBeVisible();
});

test('filters the list by city through the query string', async ({ page }) => {
  await page.goto('/en/properties');
  await page.getByLabel('City').fill('Porto');
  await page.getByRole('button', { name: 'Apply filters' }).click();

  await expect(page).toHaveURL(/city=Porto/);
  await expect(page.getByRole('heading', { name: PORTO.name })).toBeVisible();
  await expect(page.getByRole('heading', { name: LISBON.name })).toHaveCount(0);

  await page.getByRole('link', { name: 'Clear filters' }).first().click();
  await expect(page.getByRole('heading', { name: LISBON.name })).toBeVisible();
});

test('shows an empty state when no property matches', async ({ page }) => {
  await page.goto('/en/properties?minYield=99');
  await expect(page.getByText('No properties match these filters.')).toBeVisible();
});

test('clicking a card opens the detail page', async ({ page }) => {
  await page.goto('/en/properties');
  await page.getByRole('heading', { name: LISBON.name }).click();
  await expect(page).toHaveURL(new RegExp(`/en/properties/${LISBON.id}$`));
  await expect(page.getByRole('heading', { name: LISBON.name, level: 1 })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Yield calculator' })).toBeVisible();
});

test('yield calculator updates and validates input', async ({ page }) => {
  await page.goto(`/en/properties/${LISBON.id}`);
  const shares = page.getByLabel('Number of shares');

  await shares.fill('4');
  // 4 shares x $250.00
  await expect(page.getByText('$1,000.00')).toBeVisible();

  await shares.fill('0');
  await expect(page.getByText(/Please enter a whole number between 1 and/)).toBeVisible();
});

test('unknown property shows the localized not-found page', async ({ page }) => {
  await page.goto('/en/properties/does-not-exist');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('unknown paths show the not-found page', async ({ page }) => {
  await page.goto('/en/nowhere');
  await expect(page.getByRole('heading', { name: 'Page not found' })).toBeVisible();
});

test('switching language keeps the current page', async ({ page }) => {
  await page.goto(`/en/properties/${LISBON.id}`);
  await page.getByLabel('Language').selectOption('es');
  await expect(page).toHaveURL(new RegExp(`/es/properties/${LISBON.id}$`));
  await expect(page.getByRole('heading', { name: 'Calculadora de rendimiento' })).toBeVisible();
});

test('theme toggle switches and persists the theme', async ({ page }) => {
  await page.goto('/en');
  const html = page.locator('html');
  const initial = await html.getAttribute('data-theme');
  await page.getByRole('button', { name: /Switch to (light|dark) theme/ }).click();
  const toggled = initial === 'light' ? 'dark' : 'light';
  await expect(html).toHaveAttribute('data-theme', toggled);

  await page.reload();
  await expect(html).toHaveAttribute('data-theme', toggled);
});

test('portfolio asks to connect a wallet', async ({ page }) => {
  await page.goto('/en/portfolio');
  await expect(page.getByRole('heading', { name: 'My portfolio' })).toBeVisible();
  await expect(page.getByText('Connect Freighter to see the properties')).toBeVisible();
});

test('operator pages explain that the demo has no backend', async ({ page }) => {
  await page.goto('/en/operator/kyc');
  await expect(page.getByText('Not available in the demo')).toBeVisible();
});

test('the home slider adds your shares to the house', async ({ page }) => {
  await page.goto('/en');
  await page.getByLabel('Choose how many shares to add').fill('40');
  await expect(page.getByText('40 of 176 shares are yours')).toBeVisible();
});

test('the calculator marks your shares in the property photo', async ({ page }) => {
  await page.goto(`/en/properties/${LISBON.id}`);
  await page.getByLabel('Number of shares').fill('900');
  // The legend needs the live supply; without testnet access the photo is shown complete.
  if (await page.getByText('Still available').isVisible()) {
    await expect(page.getByText('Your 900 shares')).toBeVisible();
  }
  await expect(page.getByRole('img', { name: 'Photo 1 of 1' })).toBeVisible();
});
