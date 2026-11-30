// History's corrections: an edit taken back, changed or added where it happened, rather than
// appended. The log stays the game, so a correction rewrites it and the board is reduced again: a
// death taken back leaves the player alive, a nomination taken back takes its hands with it.
// An event's id is its place in the log, and hands, notes and grants name the edit they belong to
// by that id, so every reference is renumbered with the log.
import type { Event, EventId, Payload } from '../engine'
import { apply, asEventId, emptyGrimoire } from '../engine'
import type { Script } from '../content'

export interface LogChange {
  readonly remove?: readonly EventId[] // taken back, with every edit that names one of them
  readonly replace?: ReadonlyMap<EventId, Payload> // the same edit, told differently
  readonly after?: ReadonlyMap<EventId, readonly Payload[]> // edits that belong right after one
}

// The edit each kind names, which cannot stand once that edit is gone.
const named = (e: Payload): EventId | undefined =>
  e.kind === 'vote' || e.kind === 'unvote' || e.kind === 'setVoteTotal' || e.kind === 'cancelNomination' || e.kind === 'markNomination' ? e.nomination
    : e.kind === 'removeToken' || e.kind === 'setNote' ? e.placedBy
      : e.kind === 'revoke' ? e.grantedBy : undefined

const renamed = (e: Payload, to: (id: EventId) => EventId): Payload =>
  e.kind === 'vote' || e.kind === 'unvote' || e.kind === 'setVoteTotal' || e.kind === 'cancelNomination' || e.kind === 'markNomination' ? { ...e, nomination: to(e.nomination) }
    : e.kind === 'removeToken' || e.kind === 'setNote' ? { ...e, placedBy: to(e.placedBy) }
      : e.kind === 'revoke' ? { ...e, grantedBy: to(e.grantedBy) } : e

const payloadOf = (e: Event): Payload => {
  const { id: _id, batch: _batch, audience: _audience, recordedAt: _at, manual: _manual, ...payload } = e as Event & { readonly manual?: true }
  return payload as Payload
}

// The edits a removal takes: those named, every edit that names one of them, and those that name
// them in turn.
export const removedBy = (log: readonly Event[], remove: readonly EventId[]): ReadonlySet<EventId> => {
  const gone = new Set(remove)
  for (let grew = true; grew;) {
    grew = false
    for (const e of log) {
      const target = named(e)
      if (!gone.has(e.id) && target !== undefined && gone.has(target)) { gone.add(e.id); grew = true }
    }
  }
  return gone
}

// The new log, and where each kept edit went, or nothing when the result would not reduce.
export const rewriteLog = (script: Script, log: readonly Event[], change: LogChange):
  { readonly log: readonly Event[]; readonly moved: ReadonlyMap<EventId, EventId> } | undefined => {
  const gone = removedBy(log, change.remove ?? [])
  type Entry = { readonly payload: Payload; readonly from?: Event; readonly anchor: Event }
  const entries: Entry[] = []
  for (const e of log) {
    if (!gone.has(e.id)) entries.push({ payload: change.replace?.get(e.id) ?? payloadOf(e), from: e, anchor: e })
    for (const payload of change.after?.get(e.id) ?? []) entries.push({ payload, anchor: e })
  }
  const moved = new Map<EventId, EventId>()
  entries.forEach((entry, i) => { if (entry.from) moved.set(entry.from.id, asEventId(i)) })
  // A batch kept by any of its edits starts at the first of them still there.
  const batchStart = new Map<EventId, EventId>()
  for (const entry of entries) {
    const batch = entry.from?.batch
    if (batch !== undefined && !batchStart.has(batch)) batchStart.set(batch, moved.get(entry.from!.id)!)
  }
  const to = (id: EventId) => moved.get(id) ?? id
  const next = entries.map((entry, i): Event => {
    const base = entry.from ?? entry.anchor
    const batch = entry.from?.batch !== undefined ? batchStart.get(entry.from.batch) : undefined
    return {
      ...renamed(entry.payload, to),
      id: asEventId(i),
      audience: base.audience,
      ...(base.recordedAt !== undefined ? { recordedAt: base.recordedAt } : {}),
      ...(batch !== undefined ? { batch } : {}),
      // An older edit keeps how it was recorded, so legacy reductions still apply to it.
      ...(!entry.from || (entry.from as { readonly manual?: true }).manual ? { manual: true } : {}),
    } as Event
  })
  try {
    next.reduce(apply, emptyGrimoire(script))
  } catch {
    return undefined
  }
  return { log: next, moved }
}
