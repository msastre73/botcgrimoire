import { readFileSync } from 'node:fs'

import { expect, test } from '@playwright/test'

import { open } from './app.mjs'

test.use({ serviceWorkers: 'block', reducedMotion: 'reduce', viewport: { width: 390, height: 844 } })

const openBoard = async page => {
  await open(page, '/new')
  await page.getByRole('button', { name: 'Trouble Brewing', exact: true }).click()
  await page.getByRole('button', { name: 'Shuffle characters', exact: true }).click()
  await page.getByRole('button', { name: 'Open grimoire', exact: true }).click()
  await page.getByRole('button', { name: 'Deal at random', exact: true }).click()
}

// There is one card, and the dialog is named for the action.
const theCard = page => page.getByRole('dialog', { name: 'Show a card' })
const button = (card, name) => card.getByRole('button', { name, exact: true })

// Show a card in More opens the card's menu.
const openBlank = async page => {
  await page.getByRole('button', { name: 'More', exact: true }).click()
  await page.getByRole('button', { name: 'Show a card', exact: true }).click()
  return theCard(page)
}

// The editor's text field, its parts, and the viewer's words and printed tokens.
const field = card => card.getByRole('textbox', { name: 'Message' })
// Each of the editor's three parts is one tap that brings up its keys.
const part = (card, name) => card.getByRole('button', { name, exact: true })
const words = card => card.locator('[data-card-words]')
const printed = card => card.locator('[data-card-tokens] text')

// The editor with nothing written and the token keys up, to add the tokens alone.
const openTokens = async page => {
  const card = await openBlank(page)
  await button(card, 'Write your message').click()
  await part(card, 'Tokens').click()
  return card
}

// The Imp's seat: the deal may seat the Drunk anywhere.
const impSeat = page => page.locator('[data-seat-context-target]').getByRole('button', { name: /, Imp$/ }).first()

// A seat's Show a card opens the card's menu for that seat's player, which offers You are.
const seatCard = async (page, seat, line) => {
  const [player] = (await seat.getAttribute('aria-label')).split(', ')
  await seat.click()
  await page.getByRole('group', { name: player, exact: true }).getByRole('button', { name: 'Show a card', exact: true }).click()
  await button(theCard(page), line).click()
  return player
}

test('the menu offers the cards about a player and the phrases, and closes on its cross or Escape, back to its opener', async ({ page }) => {
  await openBoard(page)
  const opener = page.getByRole('button', { name: 'More', exact: true })
  const card = await openBlank(page)
  for (const name of ['Yes', 'No', '3', 'This player is', 'Player name', 'This is the Demon', 'These are your Minions', 'These characters are not in play', 'This character selected you']) {
    await expect(button(card, name)).toBeVisible()
  }
  // You are is for the player a seat's card is shown to; the eye's card is shown to nobody in particular.
  await expect(button(card, 'You are')).toHaveCount(0)
  // The focus waits on Close as the card comes up.
  await expect(button(card, 'Close')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(card).toBeHidden()
  await expect(opener).toBeFocused()
  await openBlank(page)
  await page.keyboard.press('Escape')
  await expect(card).toBeHidden()
  await expect(opener).toBeFocused()
})

test('a short answer goes straight to the card as the player sees it, and back to the editor from there', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, 'Yes').click()
  await expect(words(card)).toHaveText('YES')
  await expect(button(card, 'Done')).toBeVisible()
  await button(card, 'Back').click()
  await expect(part(card, 'Text')).toContainText('YES')
  await button(card, 'Back').click()
  await expect(button(card, 'No')).toBeVisible()
  await button(card, 'No').click()
  await expect(words(card)).toHaveText('NO')
  // Escape steps back too, a step at a time.
  await page.keyboard.press('Escape')
  await expect(part(card, 'Text')).toContainText('NO')
})

test('a number answer shows at a lone number\'s size', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, '3').click()
  await expect(words(card).locator('div').first()).toHaveCSS('font-size', '96px')
})

test('a seat menu shows You are for its player in four taps', async ({ page }) => {
  await openBoard(page)
  const seat = impSeat(page)
  const [player] = (await seat.getAttribute('aria-label')).split(', ')
  await seat.click()
  const menu = page.getByRole('group', { name: player, exact: true })
  await menu.getByRole('button', { name: 'Show a card', exact: true }).click()
  await expect(menu).toHaveCount(0)
  const card = theCard(page)
  await button(card, 'You are').click()
  await expect(part(card, 'Text')).toContainText('YOU ARE')
  await expect(part(card, 'Tokens').getByRole('img')).toHaveCount(0)
  await button(card, 'Show card').click()
  await expect(words(card)).toHaveText('YOU ARE')
  await expect(printed(card)).toHaveText(['IMP'])
})

test('This player is lists the players first, writes the editor from one, and History records the card', async ({ page }) => {
  await openBoard(page)
  // History tells a night or a day, so the card is shown on the first night.
  await page.getByRole('button', { name: 'Setup', exact: true }).click()
  await page.getByRole('button', { name: 'Start the first night', exact: true }).click()
  // On a phone the night's panel can cover a seat, so the player shown the card sits in the clear.
  const seats = await page.locator('[data-seat-context-target]').evaluateAll(all => all.map(at => {
    const token = at.querySelector('[role="button"]')
    const box = token.getBoundingClientRect()
    const hit = document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)
    return { label: token.getAttribute('aria-label'), clear: !!hit && token.contains(hit) }
  }))
  const imp = seats.find(s => s.label.endsWith(', Imp')).label.split(', ')[0]
  const toAt = seats.findIndex(s => s.clear && !s.label.endsWith(', Imp'))
  const to = seats[toAt].label.split(', ')[0]
  const other = seats.find(s => ![imp, to].includes(s.label.split(', ')[0])).label.split(', ')[0]
  const seat = page.locator('[data-seat-context-target]').nth(toAt).getByRole('button').first()
  await seatCard(page, seat, 'This player is')
  const card = theCard(page)
  // The player it is shown to is not among those it can name.
  const players = card.getByRole('list', { name: 'Choose a player', exact: true })
  await expect(button(players, to)).toHaveCount(0)
  await button(players, imp).click()
  await expect(part(card, 'Text')).toContainText('THIS PLAYER IS')
  await expect(part(card, 'Players')).toContainText(imp)
  // The players' keys take one off and put another on.
  await part(card, 'Players').click()
  await button(card, imp).click()
  await button(card, other).click()
  await expect(part(card, 'Players')).toHaveText(new RegExp(`Players${other}`))
  await button(card, 'Show card').click()
  await expect(printed(card)).toHaveText(['IMP'])
  await expect(card.getByText(other, { exact: true })).toBeVisible()
  await button(card, 'Done').click()
  await expect(card).toBeHidden()
  await page.getByRole('button', { name: 'History', exact: true }).click()
  const log = page.getByRole('dialog', { name: 'History', exact: true })
  await expect(log).toContainText(`${to} was shown: THIS PLAYER IS`)
  await expect(log).toContainText(other)
})

test('Player name puts a player on a token of their own', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, 'Player name').click()
  await button(card, 'Seat 3').click()
  await button(card, 'Show card').click()
  await expect(card.locator('[data-card-tokens]')).toContainText('SEAT 3')
  await expect(words(card)).toHaveCount(0)
})

test('a card with players and no token shows each player on a token of their own', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, 'Write your message').click()
  await field(card).fill('One of these')
  await part(card, 'Players').click()
  await button(card, 'Seat 2').click()
  await button(card, 'Seat 5').click()
  await button(card, 'Show card').click()
  await expect(words(card)).toHaveText('One of these')
  await expect(card.locator('[data-card-tokens]')).toContainText('SEAT 2')
  await expect(card.locator('[data-card-tokens]')).toContainText('SEAT 5')
})

test('the token keys put tokens and player names on the card in the order tapped, and a second tap takes one off', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, 'This is the Demon').click()
  for (const name of ['Imp', 'Chef', 'Seat 2', 'Imp', 'Monk']) await button(card, name).click()
  await button(card, 'Show card').click()
  await expect(words(card)).toHaveText('THIS IS THE DEMON')
  await expect(printed(card)).toHaveText(['CHEF', 'MONK'])
  await expect(card.locator('[data-card-tokens]')).toHaveText(/CHEF.*SEAT 2.*MONK/s)
})

test('This character selected you opens on its token keys, since it is about a character', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, 'This character selected you').click()
  await button(card, 'Poisoner').click()
  await button(card, 'Show card').click()
  await expect(words(card)).toHaveText('THIS CHARACTER SELECTED YOU')
  await expect(printed(card)).toHaveText(['POISONER'])
})

test('the arrow takes the editor back to the menu with the card wiped, and nothing is kept from one card to the next', async ({ page }) => {
  await openBoard(page)
  const card = await openBlank(page)
  await button(card, 'This is the Demon').click()
  await expect(button(card, 'Close')).toHaveCount(0)
  await button(card, 'Back').click()
  await button(card, 'Write your message').click()
  await expect(part(card, 'Text')).toContainText('Write your message')
  await expect(button(card, 'Show card')).toBeDisabled()
  await button(card, 'Back').click()
  await button(card, 'Close').click()
  await expect(card).toBeHidden()
})

test('several characters on a card stand in a column on an upright phone, as large as fits', async ({ page }) => {
  await openBoard(page)
  const card = await openTokens(page)
  for (const name of ['Chef', 'Imp', 'Monk']) await button(card, name).click()
  await button(card, 'Show card').click()

  // Each is large enough to print its name on the arc.
  await expect(printed(card)).toHaveText(['CHEF', 'IMP', 'MONK'])
  const [chef, imp, monk] = await Promise.all([0, 1, 2].map(at => printed(card).nth(at).boundingBox()))
  expect(chef.y).toBeLessThan(imp.y)
  expect(imp.y).toBeLessThan(monk.y)
  // The arc's print is not centred to the pixel, so one name over the other is enough.
  for (const box of [imp, monk]) expect(Math.abs(box.x + box.width / 2 - (chef.x + chef.width / 2))).toBeLessThan(chef.width / 2)
})

test('a long name under a token keeps its word whole on the narrowest phone', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  await openBoard(page)
  // Nine tokens under a phrase have no room for names on their arcs, so each has its name beneath.
  const card = await openBlank(page)
  await button(card, 'These are your Minions').click()
  const long = ['Washerwoman', 'Undertaker', 'Ravenkeeper', 'Investigator', 'Librarian', 'Poisoner']
  for (const name of [...long, 'Chef', 'Empath', 'Butler']) await button(card, name).click()
  await button(card, 'Show card').click()

  // A word broken across two lines leaves its characters on two line tops.
  for (const name of long) {
    const lines = await card.getByText(name, { exact: true }).evaluate(caption => {
      const range = document.createRange()
      range.selectNodeContents(caption)
      return new Set([...range.getClientRects()].map(rect => Math.round(rect.top))).size
    })
    expect(lines, name).toBe(1)
  }
})

// The bluffs drawer's keys, and those ticked among them.
const bluffKeys = drawer => drawer.locator('[role="button"][aria-pressed]')
const keyNames = async (drawer, count) => (await bluffKeys(drawer).evaluateAll(keys => keys.map(key => key.getAttribute('aria-label')))).slice(0, count)
const ticked = drawer => drawer.locator('[role="button"][aria-pressed="true"]').evaluateAll(keys => keys.map(key => key.getAttribute('aria-label')))
const trayNames = tray => tray.getByRole('button', { name: /^Bluff: / }).evaluateAll(wells => wells.map(well => well.getAttribute('aria-label')))

test('the not-in-play phrase with no bluffs saved opens the tray\'s drawer, so the tray holds what was shown', async ({ page }) => {
  await openBoard(page)
  const tray = page.getByRole('region', { name: "Demon's Bluffs" })
  await expect(tray.getByRole('button', { name: /^Bluff: / })).toHaveCount(0)
  const blank = await openBlank(page)
  await blank.getByRole('button', { name: 'These characters are not in play', exact: true }).click()
  const drawer = page.getByRole('dialog', { name: "Demon's Bluffs" })
  // It opens empty: a random draw would cost a hand pick its taps to undo.
  await expect(drawer.getByRole('button', { name: 'Show', exact: true })).toBeDisabled()
  for (const name of await keyNames(drawer, 3)) await drawer.getByRole('button', { name, exact: true }).click()
  await drawer.getByRole('button', { name: 'Show', exact: true }).click()

  // Show goes straight to the card as the Demon sees it.
  const card = theCard(page)
  await expect(words(card)).toHaveText('THESE CHARACTERS ARE NOT IN PLAY')
  await expect(printed(card)).toHaveCount(3)
  const shown = await printed(card).allTextContents()
  await card.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(card).toBeHidden()
  const saved = (await trayNames(tray)).map(label => label.replace('Bluff: ', '').toUpperCase())
  expect(saved).toHaveLength(3)
  expect(shown.map(name => name.trim())).toEqual(saved)
})

test('three keys tick three bluffs, and a fourth waits until one comes off', async ({ page }) => {
  await openBoard(page)
  const tray = page.getByRole('region', { name: "Demon's Bluffs" })
  await tray.getByRole('button', { name: 'Set bluffs', exact: true }).first().click()
  const drawer = page.getByRole('dialog', { name: "Demon's Bluffs" })
  // The ticked keys are the picks: no second row of tokens repeats them.
  await expect(drawer.getByText('0 of 3', { exact: true })).toBeVisible()
  await expect(drawer.getByRole('button', { name: /^Bluff/ })).toHaveCount(0)
  const [a, b, c, d] = await keyNames(drawer, 4)
  for (const name of [a, b, c]) await drawer.getByRole('button', { name, exact: true }).click()
  expect(await ticked(drawer)).toEqual([a, b, c])
  await expect(drawer.getByText('3 of 3', { exact: true })).toBeVisible()
  // With three ticked the others dim, so a fourth is never taken in place of one unasked.
  await expect(drawer.getByRole('button', { name: d, exact: true })).toBeDisabled()
  // A swap is two keys: one comes off, another goes on.
  await drawer.getByRole('button', { name: b, exact: true }).click()
  await expect(drawer.getByText('2 of 3', { exact: true })).toBeVisible()
  await drawer.getByRole('button', { name: d, exact: true }).click()
  expect(await ticked(drawer)).toEqual([a, c, d])
  await drawer.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(drawer).toBeHidden()
  expect(await trayNames(tray)).toEqual([a, c, d].map(name => `Bluff: ${name}`))
})

test('Shuffle fills what is missing and keeps a hand pick', async ({ page }) => {
  await openBoard(page)
  const tray = page.getByRole('region', { name: "Demon's Bluffs" })
  await tray.getByRole('button', { name: 'Set bluffs', exact: true }).nth(2).click()
  const drawer = page.getByRole('dialog', { name: "Demon's Bluffs" })
  const [pick] = await keyNames(drawer, 1)
  await drawer.getByRole('button', { name: pick, exact: true }).click()
  await drawer.getByRole('button', { name: 'Shuffle bluffs', exact: true }).click()
  const picks = await ticked(drawer)
  expect(picks).toHaveLength(3)
  expect(picks).toContain(pick)
  await drawer.getByRole('button', { name: 'Save', exact: true }).click()
  // The tray lists them in the order they were picked, the hand pick first.
  const saved = await trayNames(tray)
  expect(saved[0]).toBe(`Bluff: ${pick}`)
  expect([...saved].sort()).toEqual(picks.map(name => `Bluff: ${name}`).sort())
})

test('the not-in-play phrase writes the saved bluffs, and changing the card saves nothing', async ({ page }) => {
  await openBoard(page)
  const tray = page.getByRole('region', { name: "Demon's Bluffs" })
  await tray.getByRole('button', { name: 'Set bluffs', exact: true }).first().click()
  const drawer = page.getByRole('dialog', { name: "Demon's Bluffs" })
  await drawer.getByRole('button', { name: 'Shuffle bluffs', exact: true }).click()
  await drawer.getByRole('button', { name: 'Save', exact: true }).click()
  const before = await trayNames(tray)
  expect(before).toHaveLength(3)
  const bluffs = before.map(label => label.replace('Bluff: ', ''))

  const card = await openBlank(page)
  await card.getByRole('button', { name: 'These characters are not in play', exact: true }).click()
  await expect(part(card, 'Text')).toContainText('THESE CHARACTERS ARE NOT IN PLAY')
  await button(card, bluffs[2]).click()
  await button(card, 'Show card').click()
  await expect(printed(card)).toHaveText(bluffs.slice(0, 2).map(name => name.toUpperCase()))
  await card.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(card).toBeHidden()
  expect(await trayNames(tray)).toEqual(before)
})

test('the bluffs drawer shows the set on screen and saves it, so the tray holds what the Demon saw', async ({ page }) => {
  await openBoard(page)
  const tray = page.getByRole('region', { name: "Demon's Bluffs" })
  await tray.getByRole('button', { name: 'Set bluffs', exact: true }).first().click()
  const drawer = page.getByRole('dialog', { name: "Demon's Bluffs" })
  await drawer.getByRole('button', { name: 'Shuffle bluffs', exact: true }).click()
  await drawer.getByRole('button', { name: 'Show', exact: true }).click()

  const card = theCard(page)
  await expect(printed(card)).toHaveCount(3)
  await card.getByRole('button', { name: 'Done', exact: true }).click()
  await expect(card).toBeHidden()
  await expect(tray.getByRole('button', { name: /^Bluff: / })).toHaveCount(3)
})

// The keys are laid out from whatever the script holds, so a team may have one character, none
// or dozens. Two scripts at the ends: five characters with no Outsider or Traveller, and every
// character the app bundles.
const bundled = JSON.parse(readFileSync(new URL('../../assets/data/raw/release/roles.json', import.meta.url), 'utf8'))
const teamsOf = ids => ['townsfolk', 'outsider', 'minion', 'demon', 'traveller'].filter(team => ids.some(id => bundled.find(role => role.id === id)?.team === team))
const everyone = ['townsfolk', 'outsider', 'minion', 'demon', 'traveller'].flatMap(team => bundled.filter(role => role.team === team).map(role => role.id))
const headings = { townsfolk: 'Townsfolk', outsider: 'Outsiders', minion: 'Minions', demon: 'Demons', traveller: 'Travellers' }

for (const [name, ids, players] of [['Tiny', ['washerwoman', 'empath', 'monk', 'poisoner', 'imp'], 5], ['Whale', everyone, 10]]) {
  test(`the token keys hold a script of ${ids.length} characters, each team on its own rows`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 568 })
    await open(page, '/scripts')
    await page.getByRole('button', { name: 'Import a script', exact: true }).click()
    const chooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Choose a file', exact: true }).click()
    await (await chooser).setFiles({ name: 'script.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify([{ id: '_meta', name, author: 'Probe' }, ...ids])) })
    await page.getByRole('button', { name: 'Save to your scripts', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeVisible()

    await open(page, '/new')
    await page.getByRole('button', { name, exact: true }).click()
    const count = page.getByText(/^\d+ players?$/).first()
    await expect(async () => {
      const current = Number((await count.textContent()).match(/\d+/)[0])
      if (current !== players) await page.getByRole('button', { name: current < players ? 'More players' : 'Fewer players', exact: true }).click()
      expect(Number((await count.textContent()).match(/\d+/)[0])).toBe(players)
    }).toPass()
    await page.getByRole('button', { name: 'Shuffle characters', exact: true }).click()
    await page.getByRole('button', { name: 'Open grimoire', exact: true }).click()
    await page.getByRole('button', { name: 'Deal at random', exact: true }).click()

    const card = await openTokens(page)
    const keys = card.locator('[data-keys] [role="button"]')
    await expect(keys).toHaveCount(ids.length)
    // A team with no character has no row, and the others keep their order.
    await expect(card.locator('[data-keys] [role="heading"]')).toHaveText(teamsOf(ids).map(team => headings[team]))
    // The last key of the last team is reached by a scroll and typed.
    const last = await keys.last().getAttribute('aria-label')
    await keys.last().click()
    await expect(card.getByRole('button', { name: last, exact: true }).first()).toHaveAttribute('aria-pressed', 'true')
  })
}
