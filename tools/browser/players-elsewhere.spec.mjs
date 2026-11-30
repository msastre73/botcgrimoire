import { expect, test } from '@playwright/test'

import { open } from './app.mjs'

test.use({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' })

const button = (page, name) => page.getByRole('button', { name, exact: true })

// A players' view on another device pairs with the board by trading two codes, screen to camera,
// and then follows the game over the local network. The test has no camera, so each code is
// pasted, as the screens also allow.
test('another device pairs with the board by trading codes and follows the game, seeing no character', async ({ page, context }) => {
  await open(page, '/new')
  await button(page, 'Trouble Brewing').click()
  await button(page, 'Shuffle characters').click()
  await button(page, 'Open grimoire').click()
  await button(page, 'Deal at random').click()
  await expect(page.locator('[data-seat-context-target]')).toHaveCount(7)
  const characters = (await page.locator('[data-seat-context-target]').evaluateAll(seats =>
    seats.map(seat => seat.querySelector('[aria-label]')?.getAttribute('aria-label')))).map(label => label.split(', ')[1])

  // The other device starts from Home, holding no game, and shows its code.
  const screen = await context.newPage()
  await open(screen, '/')
  await button(screen, 'Players\' view').click()
  const offer = screen.getByLabel('Connection code', { exact: true }).last()
  await expect(offer).toHaveText(/^botc1 o /)

  await button(page, 'Players\' view').click()
  await button(page, 'On another screen').click()
  const pairing = page.getByRole('dialog', { name: 'Connect another screen' })
  await pairing.getByRole('textbox', { name: 'Or paste its code' }).fill(await offer.textContent())
  await pairing.getByRole('button', { name: 'Connect', exact: true }).click()
  const answer = pairing.getByLabel('Connection code', { exact: true }).last()
  await expect(answer).toHaveText(/^botc1 r /)

  await screen.getByRole('textbox', { name: 'Or paste its code' }).fill(await answer.textContent())
  await button(screen, 'Connect').click()
  await expect(screen.locator('[data-seat-context-target]')).toHaveCount(7)
  await expect(pairing).toBeHidden()
  await expect(button(page, 'Players\' view')).toBeVisible()

  // The board's next edits reach the other device, and no character ever does.
  await button(page, 'Setup').click()
  await button(page, 'Start the first night').click()
  await expect(screen.getByText('Night 1', { exact: true })).toBeVisible()
  const text = await screen.locator('body').innerText()
  for (const character of characters) expect(text).not.toContain(character)

  // Closing the board's tab ends the connection, and the other device says so.
  await page.close()
  // A tab closed without its page hiding is heard through its silence, which takes longer.
  await expect(screen.getByText('The connection was lost.')).toBeVisible({ timeout: 30_000 })
  await expect(button(screen, 'Connect again')).toBeVisible()
})
