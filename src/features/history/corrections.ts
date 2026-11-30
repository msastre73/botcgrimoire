// What History can do to a line of the running game: take it back, or tell it differently. Each
// line names the edits behind it, and a correction rewrites those edits in the log (store/rewrite.ts),
// so the board follows. A vote's mark is History's own word, appended like any edit, and it also
// marks the board when nobody stands marked that day.
import type { Alignment, CharacterId } from '../../content'
import type { Event, EventId, Grimoire, Payload, SeatId } from '../../engine'
import { shownNames, shownPlayers, today } from '../../engine'
import type { LogChange } from '../../store/rewrite'
import { removedBy } from '../../store/rewrite'
import type { Line } from './GameChronicle'

export type Editor =
  | { readonly kind: 'player'; readonly current?: SeatId } // who it happened to
  | { readonly kind: 'character'; readonly current: CharacterId }
  | { readonly kind: 'alignment'; readonly current: Alignment }
  | { readonly kind: 'text'; readonly current: string }
  | { readonly kind: 'votes'; readonly hands: readonly SeatId[]; readonly marked: boolean }
  | ShownCard

// A card shown, as History tells it again: whom it went to and everything it showed.
export interface ShownCard {
  readonly kind: 'shown'
  readonly to: SeatId
  readonly words: string
  readonly characters: readonly CharacterId[]
  readonly names: readonly SeatId[]
  readonly players: readonly SeatId[]
  readonly alignment?: Alignment
}

export type Edited =
  | { readonly kind: 'player'; readonly seat: SeatId }
  | { readonly kind: 'character'; readonly character: CharacterId }
  | { readonly kind: 'alignment'; readonly alignment: Alignment }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'votes'; readonly hands: readonly SeatId[]; readonly marked: boolean }
  | ShownCard

// The edits a line stands for: one for most, an execution with its death for that line, and for
// a vote the nomination, whose hands and totals go with it, and the actions that confirmed it.
const editsOf = (log: readonly Event[], line: Line): readonly EventId[] => {
  if (line.kind === 'reminder') return [line.reminded.token.placedBy]
  const fact = line.fact
  if (fact.kind === 'executedDies') return fact.edits
  if (fact.kind !== 'nomination') return fact.edit === undefined ? [] : [fact.edit]
  const opened = log[fact.opened]
  const batches = new Set(log.flatMap(e => (e.kind === 'setVoteTotal' && e.nomination === fact.opened && e.batch !== undefined) ? [e.batch] : []))
  if (opened?.batch !== undefined) batches.add(opened.batch)
  return [fact.opened, ...log.flatMap(e => e.batch !== undefined && batches.has(e.batch) && e.id !== fact.opened ? [e.id] : [])]
}

export const deletion = (log: readonly Event[], line: Line): LogChange | undefined => {
  const remove = editsOf(log, line)
  return remove.length > 0 ? { remove } : undefined
}

// Edits that change no board field: taking them back changes only what History tells.
const toldOnly = new Set<Event['kind']>(['override', 'showed', 'markNomination'])

// Whether a deletion changes the game itself, which is worth a question first.
export const changesBoard = (log: readonly Event[], change: LogChange): boolean =>
  [...removedBy(log, change.remove ?? [])].some(id => { const e = log[id]; return !!e && !toldOnly.has(e.kind) })

const seatOf = (e: Payload | undefined): SeatId | undefined =>
  e && 'seat' in e && typeof e.seat === 'string' && e.seat !== 'storyteller' ? e.seat as SeatId : undefined

export const editorOf = (log: readonly Event[], board: Grimoire, line: Line): Editor | undefined => {
  if (line.kind === 'reminder') {
    const placed = log[line.reminded.token.placedBy]
    return placed?.kind === 'placeToken' && placed.note !== undefined ? { kind: 'text', current: line.reminded.token.note ?? placed.note } : undefined
  }
  const fact = line.fact
  switch (fact.kind) {
    case 'nomination': {
      const votes = board.days.flatMap(day => day.nominations).find(n => n.opened === fact.opened)?.votes ?? fact.hands.map(h => h.player.id)
      return { kind: 'votes', hands: votes, marked: fact.marked }
    }
    case 'note': return { kind: 'text', current: fact.text }
    case 'shown': {
      const e = log[fact.edit]
      return e?.kind === 'showed' ? {
        kind: 'shown', to: e.to, words: e.words, characters: e.characters, names: shownNames(e), players: shownPlayers(e),
        ...(e.alignment ? { alignment: e.alignment } : {}),
      } : undefined
    }
    case 'joins': {
      const e = fact.edit === undefined ? undefined : log[fact.edit]
      return e?.kind === 'addSeat' ? { kind: 'text', current: e.name } : undefined
    }
    case 'becomes': {
      const e = fact.edit === undefined ? undefined : log[fact.edit]
      return e?.kind === 'setCharacter' ? { kind: 'character', current: e.to } : undefined
    }
    case 'turns': {
      const e = fact.edit === undefined ? undefined : log[fact.edit]
      return e?.kind === 'setAlignment' ? { kind: 'alignment', current: e.to } : e?.kind === 'setCharacter' && e.alignment ? { kind: 'alignment', current: e.alignment } : undefined
    }
    case 'executedDies': {
      const e = log[fact.edits[0]!]
      const current = seatOf(e)
      return current ? { kind: 'player', current } : { kind: 'player' }
    }
    default: {
      const e = fact.edit === undefined ? undefined : log[fact.edit]
      if (!e || !('seat' in e)) return undefined
      const current = seatOf(e)
      return current ? { kind: 'player', current } : { kind: 'player' }
    }
  }
}

// The correction an edited line makes: the log rewritten where the line happened, and for a vote's
// mark the edits appended now.
export const correction = (log: readonly Event[], board: Grimoire, line: Line, edited: Edited): { readonly change?: LogChange; readonly append?: readonly Payload[] } => {
  const replace = new Map<EventId, Payload>()
  const edit = (id: EventId | undefined, make: (e: Event) => Payload | undefined) => {
    const e = id === undefined ? undefined : log[id]
    const next = e ? make(e) : undefined
    if (e && next) replace.set(e.id, next)
  }
  const strip = (e: Event): Payload => {
    const { id: _id, batch: _batch, audience: _audience, recordedAt: _at, ...payload } = e as Event & { readonly manual?: true }
    const { manual: _manual, ...rest } = payload as Payload & { readonly manual?: true }
    return rest as Payload
  }
  if (line.kind === 'reminder') {
    if (edited.kind === 'text') edit(line.reminded.token.placedBy, e => e.kind === 'placeToken' ? { ...strip(e), note: edited.text } as Payload : undefined)
    return { change: { replace } }
  }
  const fact = line.fact
  if (fact.kind === 'nomination' && edited.kind === 'votes') {
    const opened = fact.opened
    // The hands are recorded again in seat order right after the nomination, and every total
    // recorded for it reads the new count.
    const remove = log.flatMap(e => (e.kind === 'vote' || e.kind === 'unvote') && e.nomination === opened ? [e.id] : [])
    const seats = board.seats.map(s => s.id).filter(id => edited.hands.includes(id))
    const after = new Map([[opened, seats.map((seat): Payload => ({ kind: 'vote', nomination: opened, seat, weight: 1, free: true }))]])
    for (const e of log) if (e.kind === 'setVoteTotal' && e.nomination === opened) replace.set(e.id, { kind: 'setVoteTotal', nomination: opened, total: seats.length })
    const append: Payload[] = []
    if (edited.marked !== fact.marked) {
      append.push({ kind: 'markNomination', nomination: opened, marked: edited.marked })
      // Nobody marked that day yet: marking the vote marks its nominee on the board too. With
      // someone marked already the mark is History's alone, and the block stays where it is.
      const day = board.clock.phase === 'day' ? today(board) : undefined
      const ofToday = !!day && !day.closed && day.nominations.some(n => n.opened === opened)
      const nominee = fact.of === 'storyteller' ? undefined : fact.of.id
      if (ofToday && nominee && !fact.exile) {
        if (edited.marked && !day.markedForExecution) append.push({ kind: 'markForExecution', seat: nominee })
        if (!edited.marked && day.markedForExecution === nominee) append.push({ kind: 'markForExecution', seat: null })
      }
    }
    const changed = remove.length > 0 || seats.length > 0 || replace.size > 0
    return { ...(changed ? { change: { remove, after, replace } } : {}), ...(append.length ? { append } : {}) }
  }
  switch (edited.kind) {
    case 'shown': {
      // Written again whole in the current form, so a card from the first saves loses its single fields.
      const { kind: _kind, names, players, ...card } = edited
      if (fact.kind === 'shown') edit(fact.edit, e => e.kind === 'showed' ? { kind: 'showed', ...card,
        ...(names.length ? { names } : {}), ...(players.length ? { players } : {}) } : undefined)
      break
    }
    case 'text':
      if (fact.kind === 'note') edit(fact.edit, () => ({ kind: 'override', note: edited.text }))
      if (fact.kind === 'joins') edit(fact.edit, e => e.kind === 'addSeat' ? { ...strip(e), name: edited.text } as Payload : undefined)
      break
    case 'character':
      if (fact.kind === 'becomes') edit(fact.edit, e => e.kind === 'setCharacter' ? { ...strip(e), to: edited.character } as Payload : undefined)
      break
    case 'alignment':
      if (fact.kind === 'turns') edit(fact.edit, e => e.kind === 'setAlignment' ? { ...strip(e), to: edited.alignment } as Payload
        : e.kind === 'setCharacter' ? { ...strip(e), alignment: edited.alignment } as Payload : undefined)
      break
    case 'player': {
      const ids = fact.kind === 'executedDies' ? fact.edits : fact.kind !== 'nomination' && fact.kind !== 'note' && fact.kind !== 'shown' && fact.edit !== undefined ? [fact.edit] : []
      for (const id of ids) edit(id, e => 'seat' in e ? { ...strip(e), seat: edited.seat } as Payload : undefined)
      break
    }
    default:
      break
  }
  return { change: { replace } }
}
