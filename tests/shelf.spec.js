import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

// Written by `npm run convert`, which runs before the dev server starts.
const loadGames = () =>
  JSON.parse(readFileSync(new URL('../src/games.json', import.meta.url), 'utf8'));

const SCREENS = {
  phone: { width: 390, height: 844 },
  tablet: { width: 768, height: 1024 },
  desktop: { width: 1440, height: 900 },
};

const boxes = (page) => page.locator('.boxes button');

for (const [name, viewport] of Object.entries(SCREENS)) {
  test.describe(name, () => {
    test.use({ viewport });

    test('every owned game stands on a shelf inside the bookcase', async ({ page }) => {
      await page.goto('/');
      await expect(boxes(page)).toHaveCount(loadGames().length);

      const problems = await page.locator('.case').evaluate((bookcase) => {
        const { left, right } = bookcase.getBoundingClientRect();
        const row = bookcase.querySelector('li').offsetHeight;
        return [...bookcase.querySelectorAll('.boxes button')]
          .filter((box) => {
            const edges = box.getBoundingClientRect();
            return edges.left < left || edges.right > right || edges.height > row;
          })
          .map((box) => box.title);
      });
      expect(problems).toEqual([]);

      const sideways = await page
        .locator('html')
        .evaluate((html) => html.scrollWidth - html.clientWidth);
      expect(sideways, 'page scrolls sideways').toBeLessThanOrEqual(0);
    });

    test('clicking a box shows its details', async ({ page }) => {
      await page.goto('/');
      const box = boxes(page).nth(2);
      const title = await box.getAttribute('title');
      await box.click();

      const dialog = page.getByRole('dialog', { name: title });
      await expect(dialog).toBeVisible();
      await expect(dialog.getByRole('link', { name: 'View on BoardGameGeek' })).toBeInViewport();
      const { x, width } = await dialog.boundingBox();
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(viewport.width);

      await page.keyboard.press('Escape');
      await expect(dialog).toHaveCount(0);
      await box.click();
      await page.getByRole('button', { name: 'Close' }).click();
      await expect(page.getByRole('dialog')).toHaveCount(0);
    });
  });
}

test.describe('phone spines', () => {
  test.use({ viewport: SCREENS.phone });

  test('show whole titles instead of covers', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.boxes .front').first()).toBeHidden();
    await expect(page.locator('.label').first()).toBeHidden();
    await page.evaluate(() => document.fonts.ready); // Fonts change how titles wrap.

    const clipped = await page.locator('.spine').evaluateAll((spines) =>
      spines
        .filter((s) => s.scrollHeight > s.clientHeight + 1 || s.scrollWidth > s.clientWidth + 1)
        .map((s) => s.textContent)
    );
    expect(clipped).toEqual([]);
  });
});

test.describe('desktop shelves', () => {
  test.use({ viewport: SCREENS.desktop });

  test('each shelf has a label that follows the sort and hides no cover', async ({ page }) => {
    await page.goto('/');
    const labels = page.locator('.label');
    await expect(labels.last()).toHaveText(/^\S( – \S)?$/);

    const { shelves, hidden } = await page.locator('.case').evaluate((bookcase) => {
      const rects = (selector) =>
        [...bookcase.querySelectorAll(selector)].map((el) => el.getBoundingClientRect());
      const covers = rects('.boxes button');
      return {
        shelves: new Set(covers.map(({ bottom }) => Math.round(bottom))).size,
        hidden: rects('.label').filter((label) =>
          covers.some(
            (cover) =>
              Math.min(label.bottom, cover.bottom) - Math.max(label.top, cover.top) > 1 &&
              Math.min(label.right, cover.right) > Math.max(label.left, cover.left)
          )
        ).length,
      };
    });
    await expect(labels).toHaveCount(shelves);
    expect(hidden).toBe(0);

    await page.getByLabel('Sort by').selectOption('rating');
    await expect(labels.first()).toHaveText(/^Rated/);
    await page.getByLabel('Sort by').selectOption('time');
    await expect(labels.first()).toHaveText(/min$/);
  });

  test('covers load', async ({ page }) => {
    await page.goto('/');
    const cover = page.locator('.boxes img').first();
    await expect.poll(() => cover.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
  });

  test('search and player count narrow the shelf', async ({ page }) => {
    const games = loadGames();
    await page.goto('/');

    await page.getByLabel('Search games').fill(` ${games[0].name.toUpperCase()} `);
    await expect(boxes(page).first()).toHaveAttribute('title', games[0].name);

    await page.getByLabel('Search games').fill('zzzz');
    await expect(page.getByText('No games match')).toBeVisible();

    await page.getByLabel('Search games').fill('');
    await page.getByLabel('Number of players').selectOption('2');
    await expect(boxes(page)).toHaveCount(
      games.filter((game) => game.minPlayers <= 2 && game.maxPlayers >= 2).length
    );
  });
});
