import type { Payload } from '../../engine'
import { asEventId } from '../../engine'
import { addTraveller, exile, game, kill, nominate, token, vote } from '../../engine/testing/board'
import { boardView } from './board'
import { latestVote, playerSeats, playersSnapshot, readSnapshot } from './players'

const table = () =>
  game()
    .seat('Ann', 'imp')
    .seat('Bob', 'poisoner')
    .seat('Cat', 'drunk', { shown: 'empath' })
    .seat('Dan', 'chef')
    .seat('Eve', 'monk')

const ended: Payload = { kind: 'endGame', winner: 'good' }

describe('the players\' view of the seats', () => {
  test('a seat shows only what the table knows: its name, its place and its states', () => {
    const { g, log, id } = table().night(1, [
      token('Bob', 'poisoner/Poisoned', 'Cat'),
      token('storyteller', 'note/', 'Dan', 'Saw the Imp'),
      kill('Eve'),
    ]).day([nominate('Ann', 'Bob')]).build()
    const seats = playerSeats(g, log, boardView(g, log, 'en').seats, [])
    for (const seat of seats) {
      expect(seat).toMatchObject({ character: '', characterName: '', chips: [], untinted: true })
      expect(seat.veiled).toBeUndefined()
    }
    expect(seats.find(seat => seat.id === id('Eve'))).toMatchObject({ name: 'Eve', dead: true, ghostVote: true })
    expect(seats.find(seat => seat.id === id('Ann'))?.nominator).toBe(true)
    expect(seats.find(seat => seat.id === id('Bob'))?.nominee).toBe(true)
    // Nothing secret is carried along unseen, whatever field it hid in.
    const text = JSON.stringify(seats)
    for (const secret of ['imp', 'poisoner', 'drunk', 'empath', 'Poisoned', 'Saw the Imp', 'evil']) expect(text).not.toContain(secret)
  })

  test('a Traveller shows their character in grey, since either colour would tell their side', () => {
    const { g, log, id } = table().night(1, [addTraveller('Gus', 'gunslinger', 5, 'evil')]).build()
    const gus = playerSeats(g, log, boardView(g, log, 'en').seats, []).find(seat => seat.id === id('Gus'))
    expect(gus).toMatchObject({ character: 'gunslinger', characterName: 'Gunslinger', untinted: true, veiled: true, chips: [] })
  })

  test('a revealed seat shows its token and side after the ending, without reminders or notes', () => {
    const { g, log, id } = table().night(1, [
      token('Bob', 'poisoner/Poisoned', 'Cat'),
      token('storyteller', 'note/', 'Cat', 'Probably the Drunk'),
    ]).add(() => ended).build()
    const view = boardView(g, log, 'en').seats
    const seats = playerSeats(g, log, view, [id('Cat'), id('Bob')])
    expect(seats.find(seat => seat.id === id('Bob'))).toMatchObject({ character: 'poisoner', alignment: 'evil', untinted: false })
    const cat = seats.find(seat => seat.id === id('Cat'))!
    expect(cat.character).toBe('drunk')
    expect(cat.chips).toEqual([])
    // A reminder turned up with its seat shows; a note never does, even if asked for.
    const placed = (label: string) => view.find(seat => seat.id === id('Cat'))!.chips.find(chip => chip.label === label)!.placedBy!
    const picked = playerSeats(g, log, view, [id('Cat')], [placed('Poisoned'), placed('Probably the Drunk')])
    expect(picked.find(seat => seat.id === id('Cat'))!.chips.map(chip => chip.label)).toEqual(['Poisoned'])
    expect(playerSeats(g, log, view, [], [placed('Poisoned')]).find(seat => seat.id === id('Cat'))!.chips).toEqual([])
    expect(seats.find(seat => seat.id === id('Ann'))?.character).toBe('')
  })

  test('a death at night shows once the Storyteller starts the day', () => {
    const night = table().night(1).day([kill('Dan')]).night(2, [kill('Eve'), addTraveller('Gus', 'gunslinger', 5, 'evil')])
    const { g, log, id } = night.build()
    const seats = playerSeats(g, log, boardView(g, log, 'en').seats, [])
    const life = (name: string) => seats.find(seat => seat.id === id(name))?.dead
    expect([life('Dan'), life('Eve'), life('Gus')]).toEqual([true, false, false])
    const dawn = night.day().build()
    expect(playerSeats(dawn.g, dawn.log, boardView(dawn.g, dawn.log, 'en').seats, []).find(seat => seat.id === id('Eve'))?.dead).toBe(true)
  })

  test('after the ending every seat is drawn clean, with no death or ghost vote', () => {
    const { g, log } = table().night(1, [kill('Eve')]).day([kill('Dan')]).add(() => ended).build()
    expect(playerSeats(g, log, boardView(g, log, 'en').seats, []).every(seat => !seat.dead && !seat.ghostVote)).toBe(true)
  })

  test('a reveal counts only once the game is over', () => {
    const { g, log, id } = table().night(1).build()
    expect(playerSeats(g, log, boardView(g, log, 'en').seats, [id('Ann')]).every(seat => seat.character === '')).toBe(true)
  })
})

describe('the vote the players watch', () => {
  test('the day\'s latest nomination shows its hands in the count\'s order, its total and what it needs', () => {
    const { g, log, id } = table().night(1).day([nominate('Ann', 'Cat'), vote('Bob'), vote('Eve'), vote('Dan')]).build()
    expect(latestVote(g, log)).toEqual({ by: id('Ann'), of: id('Cat'), exile: false, hands: [id('Dan'), id('Eve'), id('Bob')],
      count: 3, needed: 3, closed: false })
  })

  test('the count closes once a total is recorded after its last hand, and opens again with a new hand', () => {
    const counted = table().night(1).day([nominate('Ann', 'Cat'), vote('Bob')])
      .add((_seat, ctx) => ({ kind: 'setVoteTotal', nomination: asEventId(ctx.log.length - 2), total: 1 }))
    const { g, log } = counted.build()
    expect(latestVote(g, log)?.closed).toBe(true)
    const reopened = counted.add(vote('Dan')).build()
    expect(latestVote(reopened.g, reopened.log)?.closed).toBe(false)
  })

  test('an exile needs half the living, and nothing shows at night or before a nomination', () => {
    const { g, log } = table().night(1, [addTraveller('Gus', 'gunslinger', 5, 'evil')]).day([exile('Gus')]).build()
    expect(latestVote(g, log)).toMatchObject({ exile: true, by: 'storyteller', needed: 3 })
    const quiet = table().night(1).day().build()
    expect(latestVote(quiet.g, quiet.log)).toBeUndefined()
    const night = table().night(1).day([nominate('Ann', 'Cat')]).night(2).build()
    expect(latestVote(night.g, night.log)).toBeUndefined()
  })
})

describe('a snapshot from another device', () => {
  test('reads back what the board sent', () => {
    const { g, log } = table().night(1, [kill('Eve')]).day([nominate('Ann', 'Cat'), vote('Bob')]).build()
    const sent = playersSnapshot(g, log, { locale: 'en', colour: 'forest', now: 0 })
    expect(readSnapshot(JSON.parse(JSON.stringify(sent)))).toEqual(sent)
  })

  test('draws what it cannot trust face down, and refuses what is no snapshot', () => {
    const read = readSnapshot({ colour: 'neon', clock: { phase: 'day', night: 1 }, alive: 1, total: 1,
      seats: [{ id: 's', name: 'Ann', character: 'not-a-character', characterName: 'Hacker', chips: [{ character: 'nope', label: 'x' }] }] })
    expect(read?.colour).toBe('burgundy')
    expect(read?.seats[0]).toMatchObject({ character: '', characterName: '', faceDown: true, chips: [] })
    for (const value of [null, 'text', { seats: [] }, { seats: [], clock: { phase: 'lunch' } }]) expect(readSnapshot(value)).toBeUndefined()
  })
})

test('the snapshot says when the reveal has begun', () => {
  const { g, log } = table().night(1).add(() => ended).build()
  expect(playersSnapshot(g, log, { locale: 'en', colour: 'forest', now: 0 }).revealing).toBeUndefined()
  expect(playersSnapshot(g, log, { locale: 'en', colour: 'forest', revealed: [], now: 0 }).revealing).toBe(true)
})
