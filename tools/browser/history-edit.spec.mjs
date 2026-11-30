import { expect, test } from '@playwright/test'

import { open } from './app.mjs'

test.use({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' })

const button = (page, name) => page.getByRole('button', { name, exact: true })
const seat = (page, index) => page.locator('[data-seat-context-target]').nth(index).getByRole('button').first()
const label = (page, index) => seat(page, index).getAttribute('aria-label')

// The running game's History is also where an edit is told again or taken back, and the game
// follows: the board is rebuilt from the corrected record. A note is written into the phase.
test('History takes a note, tells a death and a vote differently, and takes a note back', async ({ page }) => {
  await open(page, '/new')
  await button(page, 'Trouble Brewing').click()
  await button(page, 'Shuffle characters').click()
  await button(page, 'Open grimoire').click()
  await button(page, 'Deal at random').click()
  await button(page, 'Setup').click()
  await button(page, 'Start the first night').click()
  await seat(page, 3).click()
  await button(page, 'Mark dead').click()
  await page.keyboard.press('Escape')
  await button(page, 'Night 1').click()
  await button(page, 'Start the day').click()

  const log = page.getByRole('dialog', { name: 'History', exact: true })
  await button(page, 'History').click()
  await expect(log).toContainText('Seat 4 dies')

  // A note goes into the day being played.
  await log.getByRole('button', { name: 'Add a note', exact: true }).click()
  await log.getByRole('textbox', { name: 'Note' }).fill('The Artist asked if Seat 2 is the Demon')
  await log.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(log).toContainText('The Artist asked if Seat 2 is the Demon')

  // The death was Seat 5's: told again, the board follows.
  const death = log.locator('.history-fact').filter({ hasText: 'Seat 4 dies' })
  await death.getByRole('button', { name: 'Edit', exact: true }).click()
  await page.getByRole('dialog', { name: 'Edit' }).getByRole('button', { name: 'Seat 5', exact: true }).click()
  await expect(log).toContainText('Seat 5 dies')
  await expect(log).not.toContainText('Seat 4 dies')

  // A note changes nothing on the board, so taking it back asks nothing; a death does.
  await log.locator('.history-fact').filter({ hasText: 'The Artist asked' }).getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toHaveCount(0)
  await expect(log).not.toContainText('The Artist asked')
  await log.locator('.history-fact').filter({ hasText: 'Seat 5 dies' }).getByRole('button', { name: 'Delete', exact: true }).click()
  await expect(page.getByRole('alertdialog')).toBeVisible()
  await page.getByRole('alertdialog').getByRole('button', { name: 'Cancel', exact: true }).click()
  await button(page, 'Close').click()
  expect(await label(page, 4)).toMatch(/, dead, /)
  expect(await label(page, 3)).not.toMatch(/, dead, /)

  // A vote ended short of the count: History adds a hand and marks it, and with nobody marked
  // that day its nominee goes on the block.
  await seat(page, 0).click()
  await button(page, 'Nominate a player').click()
  await seat(page, 2).click()
  for (const hand of [5, 6]) await seat(page, hand).click()
  await button(page, 'Done').click()
  await button(page, 'History').click()
  const vote = log.locator('.history-fact[data-vote]')
  await expect(vote).toContainText('2votes')
  await vote.getByRole('button', { name: 'Edit', exact: true }).click()
  const editor = page.getByRole('dialog', { name: 'Edit' })
  await editor.getByRole('button', { name: 'Seat 2', exact: true }).click()
  await editor.getByRole('button', { name: 'Not marked', exact: true }).click()
  await editor.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(vote).toContainText('3votes')
  await expect(vote.getByRole('img', { name: 'Marked' })).toBeVisible()
  await button(page, 'Close').click()
  expect(await label(page, 2)).toContain('On the block')

  // The order is the device's: the first day first, kept after a reload.
  await button(page, 'History').click()
  await expect(log.getByRole('heading', { level: 3 })).toHaveText(['Day 1', 'Night 1'])
  await log.getByRole('button', { name: 'Order', exact: true }).click()
  await page.getByRole('button', { name: 'First day first', exact: true }).click()
  await expect(log.getByRole('heading', { level: 3 })).toHaveText(['Night 1', 'Day 1'])
  await page.reload()
  await expect(page.locator('#root')).toHaveAttribute('data-hydrated')
  await button(page, 'History').click()
  await expect(log.getByRole('heading', { level: 3 })).toHaveText(['Night 1', 'Day 1'])
})

// A card already shown is told again in History: to whom, and the card itself, which comes up to
// be changed and comes back to the line.
test('History tells a shown card to another player and changes the card', async ({ page }) => {
  await open(page, '/new')
  await button(page, 'Trouble Brewing').click()
  await button(page, 'Shuffle characters').click()
  await button(page, 'Open grimoire').click()
  await button(page, 'Deal at random').click()
  await button(page, 'Setup').click()
  await button(page, 'Start the first night').click()
  await seat(page, 0).click()
  await page.getByRole('group', { name: 'Seat 1', exact: true }).getByRole('button', { name: 'Show a card', exact: true }).click()
  const card = page.getByRole('dialog', { name: 'Show a card' })
  await card.getByRole('button', { name: 'Yes', exact: true }).click()
  await card.getByRole('button', { name: 'Done', exact: true }).click()

  const log = page.getByRole('dialog', { name: 'History', exact: true })
  await button(page, 'History').click()
  await expect(log).toContainText('Seat 1 was shown: YES')
  await log.locator('.history-fact').filter({ hasText: 'Seat 1 was shown' }).getByRole('button', { name: 'Edit', exact: true }).click()
  const editor = page.getByRole('dialog', { name: 'Edit' })
  await editor.getByRole('button', { name: 'Seat 2', exact: true }).click()
  await editor.getByRole('button', { name: 'Edit the card', exact: true }).click()
  // The card comes up in its editor, as it was shown, and goes back to History on its tick.
  await card.getByRole('button', { name: 'Edit the text', exact: true }).click()
  await card.getByRole('textbox', { name: 'Message' }).fill('NO')
  await card.getByRole('button', { name: 'Show card', exact: true }).click()
  await card.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(editor.getByRole('button', { name: 'Edit the card', exact: true })).toContainText('NO')
  await editor.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(log).toContainText('Seat 2 was shown: NO')
  await expect(log).not.toContainText('Seat 1 was shown')
})
