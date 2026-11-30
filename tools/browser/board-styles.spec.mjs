import { expect, test } from '@playwright/test'

import { open } from './app.mjs'

test.use({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' })

const button = (page, name) => page.getByRole('button', { name, exact: true })
// The radios are hidden behind their swatches, so a test taps the swatch as a finger would.
const swatch = (page, group, name) => page.getByRole('radiogroup', { name: group, exact: true }).locator('label').filter({ hasText: name })
const radio = (page, group, name) => page.getByRole('radiogroup', { name: group, exact: true }).getByRole('radio', { name, exact: true })

// A 4 by 2 red PNG standing in for the Storyteller's own cloth.
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAACCAIAAADwyuo0AAAAEElEQVR4nGM4oKAARwzIHABtGggBzICBrwAAAABJRU5ErkJggg==', 'base64')

// The board has one cloth by day and another by night, a velvet or the Storyteller's own image,
// and the night's fades in over the day's as night falls.
test('Settings take a day image and a night velvet, and the board changes cloth with the phase', async ({ page }) => {
  await open(page, '/settings')
  await swatch(page, 'By night', 'Forest').click()
  await expect(radio(page, 'By night', 'Forest')).toBeChecked()
  await page.locator('input[type="file"]').first().setInputFiles({ name: 'cloth.png', mimeType: 'image/png', buffer: png })
  await expect(radio(page, 'By day', 'Your image')).toBeChecked()
  await expect(button(page, 'Remove image')).toBeVisible()

  await open(page, '/new')
  await button(page, 'Trouble Brewing').click()
  await button(page, 'Shuffle characters').click()
  await button(page, 'Open grimoire').click()
  await button(page, 'Deal at random').click()
  const night = page.locator('[data-night-cloth]')
  await expect(page.locator('img[src^="data:image/"]')).toHaveCount(1)
  await expect(night).toHaveCSS('opacity', '0')
  await button(page, 'Setup').click()
  await button(page, 'Start the first night').click()
  await expect(night).toHaveCSS('opacity', '1')
})
