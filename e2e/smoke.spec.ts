import { expect, test } from '@playwright/test';

for (const band of ['Brothers Past', 'The Disco Biscuits']) {
  test(`browse and play a ${band} show`, async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: new RegExp(band) })
      .first()
      .click();

    // Pick the busiest year, then its first show.
    const yearLinks = page.locator('a[href*="/20"], a[href*="/19"]').filter({ hasText: /^\d{4}/ });
    await expect(yearLinks.first()).toBeVisible();
    await yearLinks.first().click();

    const showLinks = page.locator('a[href*="/show/"]');
    await expect(showLinks.first()).toBeVisible();
    await showLinks.first().click();

    await page.getByRole('button', { name: /Play show/ }).click();
    await expect(page.getByTestId('now-playing')).not.toBeEmpty();

    // The audio element actually makes progress.
    await expect
      .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.currentTime), {
        timeout: 30_000,
      })
      .toBeGreaterThan(1);

    // Deep links survive a reload (SPA fallback).
    await page.reload();
    await expect(page.getByRole('button', { name: /Play show/ })).toBeVisible();
  });
}

test('auto-advances to the next track when one ends', async ({ page }) => {
  await page.goto('/disco-biscuits/show/db2025-12-30.mk22.sxm2d2.r4.flac2496');
  await page.getByRole('button', { name: /Play show/ }).click();
  await expect(page.getByTestId('now-playing')).toHaveText('Crowd');
  // Jump to the last second of the first track.
  await expect
    .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => a.duration), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  await page.locator('audio').evaluate((a: HTMLAudioElement) => (a.currentTime = a.duration - 1));
  await expect(page.getByTestId('now-playing')).toHaveText('Mirrors', { timeout: 15_000 });
  await expect
    .poll(() => page.locator('audio').evaluate((a: HTMLAudioElement) => !a.paused), {
      timeout: 15_000,
    })
    .toBe(true);
});
