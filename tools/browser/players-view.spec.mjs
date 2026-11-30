import { expect, test } from '@playwright/test'

import { open } from './app.mjs'

test.use({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block', reducedMotion: 'reduce' })

const button = (page, name) => page.getByRole('button', { name, exact: true })
const seat = (page, index) => page.locator('[data-seat-context-target]').nth(index).getByRole('button').first()
const seatLabels = page => page.locator('[data-seat-context-target]').evaluateAll(seats =>
  seats.map(seat => seat.querySelector('[aria-label]')?.getAttribute('aria-label')))

// The players' view is a second window the Storyteller opens for the table. It follows the game
// as it is played and shows nothing the table does not know until the Storyteller reveals it.
test('the players\' view follows the game, hides every character, and shows each token as it is revealed', async ({ page, context }) => {
  await open(page, '/new')
  await button(page, 'Trouble Brewing').click()
  await button(page, 'Shuffle characters').click()
  await button(page, 'Open grimoire').click()
  await button(page, 'Deal at random').click()
  await expect(page.locator('[data-seat-context-target]')).toHaveCount(7)
  const dealt = await seatLabels(page)

  await button(page, 'Players\' view').click()
  const opened = context.waitForEvent('page')
  await button(page, 'In a new window').click()
  const players = await opened
  // A window opened by the app, so it waits for the app the way `open` does.
  await expect(players.locator('#root')).toHaveAttribute('data-hydrated')
  expect(new URL(players.url()).searchParams.get('players')).toBe('1')
  await expect(players.locator('[data-seat-context-target]')).toHaveCount(7)
  // Only names: no character, in a label or anywhere on the page, and nothing to tap.
  expect(await seatLabels(players)).toEqual(Array.from({ length: 7 }, (_, i) => `Seat ${i + 1}`))
  const characters = dealt.map(label => label.split(', ')[1])
  const text = await players.locator('body').innerText()
  for (const character of characters) expect(text).not.toContain(character)
  await expect(players.getByRole('button')).toHaveCount(0)

  // The day, a death and a vote reach the players' window without a reload. A death at night
  // waits for the day, when the Storyteller reads it out.
  const players4 = players.locator('[data-seat-context-target]').nth(3).locator('[aria-label]').first()
  await button(page, 'Setup').click()
  await button(page, 'Start the first night').click()
  await seat(page, 3).click()
  await button(page, 'Mark dead').click()
  await page.keyboard.press('Escape')
  await expect(players.getByText('Night 1', { exact: true })).toBeVisible()
  await expect(players4).toHaveAttribute('aria-label', 'Seat 4')
  await button(page, 'Night 1').click()
  await button(page, 'Start the day').click()
  await expect(players.getByText('Day 1', { exact: true })).toBeVisible()
  await expect(players4).toHaveAttribute('aria-label', 'Seat 4, Dead')
  // The discussion timer the Storyteller starts counts down on the players' screen too.
  await expect(players.getByRole('timer')).toHaveCount(0)
  await button(page, 'Day 1').click()
  await button(page, 'Start').click()
  await expect(players.getByRole('timer')).toBeVisible()
  // A running countdown takes the middle of the players' screen, large.
  const reading = await players.getByRole('timer').boundingBox()
  const viewport = players.viewportSize()
  expect(Math.abs(reading.x + reading.width / 2 - viewport.width / 2)).toBeLessThan(viewport.width * 0.1)
  expect(reading.height).toBeGreaterThan(60)
  await page.keyboard.press('Escape')

  await seat(page, 0).click()
  await button(page, 'Nominate a player').click()
  await seat(page, 2).click()
  await expect(page.getByRole('region', { name: 'Seat 1 nominates Seat 3' })).toBeVisible()
  for (const hand of [4, 5, 6]) await seat(page, hand).click()
  const count = players.getByRole('status').filter({ hasText: 'Seat 1 nominates Seat 3' })
  await expect(count).toContainText('3votes')
  await expect(count).toContainText('3 votes to execute')
  // Each hand carries its place in the count, as on the Storyteller's screen.
  await expect(players.locator('[data-seat-context-target]').nth(4).locator('[aria-label]').first()).toHaveAttribute('aria-label', /Vote 1$/)
  await seat(page, 6).click()
  await expect(count).toContainText('2votes')
  await button(page, 'Mark anyway').click()
  await expect(players.locator('[data-seat-context-target]').nth(2).locator('[aria-label]').first()).toHaveAttribute('aria-label', /On the block/)
  // Ending the count on the Storyteller's screen takes it off the players' one.
  await expect(count).toHaveCount(0)

  // A reminder on a seat with none dealt, which the players never see unless it is turned up.
  const seats = page.locator('[data-seat-context-target]')
  const bare = (await seats.evaluateAll(all => all.map(seat => seat.querySelectorAll('[data-chip]').length))).indexOf(0)
  await seat(page, bare).click()
  await button(page, 'Add a reminder').click()
  await page.getByRole('dialog').getByRole('button', { name: /, / }).first().click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  const chip = seats.nth(bare).locator('[data-chip] [role="button"]')
  const reminder = (await chip.getAttribute('aria-label')).replace(/^Remove /, '')
  const playersSeat = players.locator('[data-seat-context-target]').nth(bare)
  await expect(playersSeat).not.toContainText(new RegExp(reminder, 'i'))

  // The ending: the result shows, and the tokens stay hidden until the Storyteller turns each up.
  await button(page, 'More').click()
  await button(page, 'End game').click()
  await page.getByRole('dialog', { name: 'End game' }).getByRole('button', { name: 'Evil wins', exact: true }).click()
  await expect(players.getByRole('status').filter({ hasText: 'Evil wins' })).toBeVisible()
  // The reveal draws every token clean, the dead too.
  await expect(players4).toHaveAttribute('aria-label', 'Seat 4')
  await expect(players.locator('[data-seat-context-target]').nth(0).locator('[aria-label]').first()).toHaveAttribute('aria-label', /^Seat 1(, |$)/)
  expect((await seatLabels(players)).some(label => characters.some(character => label.includes(character)))).toBe(false)

  // With the players' window open the result offers the reveal. Starting it clears the middle of
  // both screens, the result moving to the plaque, and greys every token for a tap to turn up.
  const hint = page.getByText('Tap a token or a reminder to reveal it to the players', { exact: true })
  await expect(hint).toBeVisible()
  await expect(seat(page, 1)).not.toHaveAttribute('aria-label', /^Reveal /)
  // Until then the ending is as it always was, the actions under the result; after it they move
  // under Undo, and the middle is the grimoire's.
  const words = await page.getByRole('status').filter({ hasText: 'Evil wins' }).boundingBox()
  expect((await button(page, 'Play again').boundingBox()).y).toBeGreaterThan(words.y)
  await button(page, 'Start revealing').click()
  const undo = await button(page, 'Undo').boundingBox()
  const playAgain = await button(page, 'Play again').boundingBox()
  expect(Math.abs(playAgain.x - undo.x)).toBeLessThan(8)
  expect(playAgain.y).toBeGreaterThan(undo.y + undo.height)
  await expect(hint).toHaveCount(0)
  await expect(button(page, 'Start revealing')).toHaveCount(0)
  await expect(page.getByRole('status').filter({ hasText: 'Evil wins' })).toHaveCount(0)
  await expect(players.getByRole('status').filter({ hasText: 'Evil wins' })).toHaveCount(0)
  await expect(players.getByText('Evil wins', { exact: true })).toBeVisible()
  await expect(seat(page, 1)).toHaveAttribute('aria-label', 'Reveal Seat 2')
  await seat(page, 1).click()
  await expect(seat(page, 1)).toHaveAttribute('aria-label', dealt[1])
  await expect(players.locator('[data-seat-context-target]').nth(1).locator('[aria-label]').first()).toHaveAttribute('aria-label', new RegExp(`^${dealt[1]}`))
  await expect(players.locator('[data-seat-context-target]').nth(0).locator('[aria-label]').first()).toHaveAttribute('aria-label', /^Seat 1$/)

  // Revealing every token leaves the reminder face down; its own tap turns it up.
  await button(page, 'Reveal all').click()
  await expect(players.locator('[data-seat-context-target]').nth(bare).locator('[aria-label]').first()).toHaveAttribute('aria-label', new RegExp(`^${dealt[bare]}`))
  await expect(playersSeat).not.toContainText(new RegExp(reminder, 'i'))
  await expect(chip).toHaveAttribute('aria-label', `Reveal ${reminder}`)
  await chip.click()
  await expect(playersSeat).toContainText(new RegExp(reminder, 'i'))
  await expect(chip).toHaveAttribute('aria-label', `Remove ${reminder}`)
  await expect(button(page, 'Reveal all')).toBeDisabled()
  await expect.poll(async () => (await seatLabels(players)).map(label => label.split(', ').slice(0, 2).join(', ')))
    .toEqual(dealt.map(label => label.split(', ').slice(0, 2).join(', ')))
})
