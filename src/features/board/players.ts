// What the players' view may show of the board. The Storyteller's device draws it in a second
// window for the table, or sends it to another device on the same network, so every seat is rebuilt from an allowlist of facts the table already
// knows: names, the layout, deaths, ghost votes, the day's nominations and the block. A
// Traveller's character is announced when they join, so it shows, but grey: its art comes only in
// a good or an evil colour, and their side is secret. Anything else, characters, sides, reminders and notes, stays off
// this view; after the ending the Storyteller turns seats face up, with any reminder they pick. A death
// at night stays unknown until the Storyteller announces it, so by night the view shows each
// seat's life as it was when the night began.
import type { Alignment, BoardColour, Locale } from '../../content'
import { boardColours, character, characters, isEmptySeat } from '../../content'
import type { Clock, Event, EventId, Grimoire, SeatId } from '../../engine'
import { exileThreshold, nominationThresholds, reduce, today, votingOrder } from '../../engine'
import type { DayTimer } from '../../store/dayTimer'
import { remainingDayTime } from '../../store/dayTimer'
import type { SeatView } from './board'
import { boardView } from './board'

// The facts every seat shows, face up or not.
const publicFacts = (seat: SeatView): SeatView => ({
  id: seat.id,
  name: seat.name,
  character: '',
  characterName: '',
  alignment: 'good',
  untinted: true,
  faceDown: true,
  dead: seat.dead,
  ghostVote: seat.ghostVote,
  chips: [],
  ...(seat.onBlock ? { onBlock: true } : {}),
  ...(seat.nominator ? { nominator: true } : {}),
  ...(seat.nominee ? { nominee: true } : {}),
  ...(seat.place ? { place: seat.place } : {}),
})

// A seat turned face up shows its token and its side, and only the reminders the Storyteller has
// turned up too: never a note, which was never written for the table.
const faceUp = (seat: SeatView, reminders: readonly EventId[]): SeatView => ({
  ...publicFacts(seat),
  character: seat.character,
  characterName: seat.characterName,
  alignment: seat.alignment,
  untinted: false,
  faceDown: false,
  chips: seat.chips.filter(chip => chip.character !== undefined && chip.placedBy !== undefined && reminders.includes(chip.placedBy)),
})

// By night, each seat's life and ghost vote as they were at dusk: a seat added since keeps its own.
// Start the day is when the Storyteller reads the deaths out, so that is when they show here.
export const announcedLife = (g: Grimoire, log: readonly Event[]): ReadonlyMap<SeatId, { readonly alive: boolean; readonly ghostVote: boolean }> => {
  const dusk = g.clock.phase === 'night' ? log.findLastIndex(e => e.kind === 'phase' && e.to === 'night') : -1
  const board = dusk < 0 ? g : reduce(g.script, log.slice(0, dusk + 1))
  return new Map(g.seats.map(seat => {
    const then = board.seats.find(each => each.id === seat.id) ?? seat
    return [seat.id, { alive: then.alive, ghostVote: then.ghostVote }]
  }))
}

const isTraveller = (g: Grimoire, id: SeatId): boolean => {
  const seat = g.seats.find(each => each.id === id)
  return !!seat && !seat.shown && !isEmptySeat(seat.character) && character(seat.character).team === 'traveller'
}

// The seats as the table may see them. `revealed` counts only once the game is over.
export const playerSeats = (g: Grimoire, log: readonly Event[], seats: readonly SeatView[], revealed: readonly SeatId[],
  reminders: readonly EventId[] = []): readonly SeatView[] => {
  const over = g.clock.phase === 'over'
  const life = announcedLife(g, log)
  return seats.map(each => {
    const known = life.get(each.id)
    // The reveal shows the grimoire clean: deaths and ghost votes belong to the game just played.
    const seat = over ? { ...each, dead: false, ghostVote: false } : known ? { ...each, dead: !known.alive, ghostVote: known.ghostVote } : each
    if (over && revealed.includes(seat.id)) return faceUp(seat, reminders)
    if (isTraveller(g, seat.id)) return { ...publicFacts(seat), character: seat.character, characterName: seat.characterName, veiled: true }
    return publicFacts(seat)
  })
}

export interface PublicVote {
  readonly by: SeatId | 'storyteller'
  readonly of: SeatId | 'storyteller'
  readonly exile: boolean
  readonly hands: readonly SeatId[] // in the order the count reaches them
  readonly count: number // the total the Storyteller's screen shows
  readonly needed: number
  readonly closed: boolean // the Storyteller has ended the count with Done or Mark
}

// The day's latest nomination, as its hands stand. Which ballot is open is screen state in the
// Storyteller's tab, so the players' view reads the log instead: a count stays open until a total
// is recorded after its last hand.
export const latestVote = (g: Grimoire, log: readonly Event[]): PublicVote | undefined => {
  const day = g.clock.phase === 'day' ? today(g) : undefined
  const nomination = day && !day.closed ? day.nominations.at(-1) : undefined
  if (!nomination) return undefined
  const about = (e: Event): e is Event & { readonly nomination: EventId } =>
    (e.kind === 'vote' || e.kind === 'unvote' || e.kind === 'setVoteTotal') && e.nomination === nomination.opened
  const last = log.findLast(about)
  return {
    by: nomination.by,
    of: nomination.of,
    exile: nomination.exile === true,
    hands: votingOrder(g.seats.map(seat => seat.id), nomination.of, nomination.votes) as readonly SeatId[],
    count: nomination.weight,
    needed: nomination.exile ? exileThreshold(g) : nominationThresholds(g, nomination.opened).execute,
    closed: last?.kind === 'setVoteTotal',
  }
}

// Everything the players' view draws, worked out where the game is and nothing more, so the same
// screen can be drawn in a window beside the board or on another device that only receives this.
export interface PlayersSnapshot {
  readonly colour: BoardColour // the board's velvet by day
  readonly nightColour?: BoardColour // and by night, where it differs
  readonly seats: readonly SeatView[]
  readonly clock: Clock
  readonly alive: number // at the count the table knows: by night, as at dusk
  readonly total: number
  readonly winner?: Alignment
  readonly revealing?: boolean // the reveal has begun: the result leaves the middle for the grimoire
  readonly vote?: {
    readonly by?: string // a name; absent for the Storyteller
    readonly of?: string
    readonly exile: boolean
    readonly hands: readonly SeatId[]
    readonly count: number
    readonly needed: number
  }
  // The time left when the snapshot was taken; a receiver counts down from its own arrival, since
  // two devices' clocks need not agree.
  readonly timer?: { readonly remainingMs: number; readonly running: boolean }
}

export const playersSnapshot = (g: Grimoire, log: readonly Event[], { locale, colour, nightColour, revealed, reminders = [], dayTimer, now }: {
  readonly locale: Locale
  readonly colour: BoardColour
  readonly nightColour?: BoardColour | undefined
  readonly revealed?: readonly SeatId[] | undefined
  readonly reminders?: readonly EventId[] | undefined
  readonly dayTimer?: DayTimer | undefined
  readonly now: number
}): PlayersSnapshot => {
  const seats = playerSeats(g, log, boardView(g, log, locale).seats, revealed ?? [], reminders)
  // The count shows while the Storyteller's count is open, and goes when they end it.
  const latest = latestVote(g, log)
  const name = (seat: SeatId | 'storyteller') => seat === 'storyteller' ? undefined : g.seats.find(each => each.id === seat)?.name
  const by = latest ? name(latest.by) : undefined
  const of = latest ? name(latest.of) : undefined
  const remainingMs = g.clock.phase === 'day' && dayTimer ? remainingDayTime(dayTimer, now) : undefined
  return {
    colour,
    ...(nightColour && nightColour !== colour ? { nightColour } : {}),
    seats,
    clock: g.clock,
    alive: g.clock.phase === 'over' ? g.seats.filter(seat => seat.alive).length : seats.filter(seat => !seat.dead).length,
    total: g.seats.length,
    ...(g.clock.phase === 'over' && g.result?.winner ? { winner: g.result.winner } : {}),
    ...(g.clock.phase === 'over' && revealed !== undefined ? { revealing: true } : {}),
    ...(latest && !latest.closed ? { vote: { ...(by !== undefined ? { by } : {}), ...(of !== undefined ? { of } : {}),
      exile: latest.exile, hands: latest.hands, count: latest.count, needed: latest.needed } } : {}),
    ...(remainingMs !== undefined && dayTimer ? { timer: { remainingMs, running: dayTimer.deadline !== undefined && remainingMs > 0 } } : {}),
  }
}

// A snapshot as another device sent it, checked before it is drawn: a token it cannot draw, a
// character this build does not bundle, shows face down rather than breaking the screen.
const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null
const text = (value: unknown, fallback = ''): string => typeof value === 'string' ? value.slice(0, 200) : fallback
const count = (value: unknown): number => typeof value === 'number' && Number.isFinite(value) && value >= 0 ? Math.floor(value) : 0
const known = (id: unknown): string => typeof id === 'string' && characters.has(id as never) ? id : ''

export const readSnapshot = (value: unknown): PlayersSnapshot | undefined => {
  if (!isRecord(value) || !Array.isArray(value.seats) || !isRecord(value.clock)) return undefined
  const clock = value.clock
  const phases = ['setup', 'night', 'day', 'over'] as const
  const phase = phases.find(each => each === clock.phase)
  if (!phase) return undefined
  const seats = value.seats.slice(0, 40).filter(isRecord).map((seat): SeatView => {
    const id = known(seat.character)
    const place = isRecord(seat.place) && typeof seat.place.x === 'number' && typeof seat.place.y === 'number' ? { x: seat.place.x, y: seat.place.y } : undefined
    return {
      id: text(seat.id) as SeatId,
      name: text(seat.name),
      character: id,
      characterName: id ? text(seat.characterName) : '',
      alignment: seat.alignment === 'evil' ? 'evil' : 'good',
      dead: seat.dead === true,
      ghostVote: seat.ghostVote === true,
      chips: Array.isArray(seat.chips) ? seat.chips.filter(isRecord).filter(chip => known(chip.character)).slice(0, 12).map(chip => ({
        key: text(chip.key), label: text(chip.label), character: known(chip.character),
        ...(chip.alignment === 'good' || chip.alignment === 'evil' ? { alignment: chip.alignment as Alignment } : {}) })) : [],
      ...(seat.onBlock === true ? { onBlock: true } : {}),
      ...(seat.nominator === true ? { nominator: true } : {}),
      ...(seat.nominee === true ? { nominee: true } : {}),
      ...(seat.untinted === true ? { untinted: true } : {}),
      ...(seat.veiled === true ? { veiled: true } : {}),
      ...(seat.faceDown === true || !id ? { faceDown: true } : {}),
      ...(place ? { place } : {}),
    }
  })
  const vote = isRecord(value.vote) ? value.vote : undefined
  const timer = isRecord(value.timer) ? value.timer : undefined
  return {
    colour: boardColours.find(each => each === value.colour) ?? 'burgundy',
    ...(boardColours.find(each => each === value.nightColour) ? { nightColour: boardColours.find(each => each === value.nightColour)! } : {}),
    seats,
    clock: { phase, night: count(clock.night) },
    alive: count(value.alive),
    total: count(value.total),
    ...(value.winner === 'good' || value.winner === 'evil' ? { winner: value.winner } : {}),
    ...(value.revealing === true ? { revealing: true } : {}),
    ...(vote ? { vote: { ...(typeof vote.by === 'string' ? { by: text(vote.by) } : {}), ...(typeof vote.of === 'string' ? { of: text(vote.of) } : {}),
      exile: vote.exile === true, hands: Array.isArray(vote.hands) ? vote.hands.map(hand => text(hand) as SeatId) : [],
      count: count(vote.count), needed: count(vote.needed) } } : {}),
    ...(timer ? { timer: { remainingMs: count(timer.remainingMs), running: timer.running === true } } : {}),
  }
}
