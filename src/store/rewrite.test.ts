import type { Payload } from '../engine'
import { asEventId, reduce } from '../engine'
import { game, kill, nominate, token, vote } from '../engine/testing/board'
import { rewriteLog } from './rewrite'

const table = () => game().seat('Ann', 'imp').seat('Bob', 'chef').seat('Cat', 'monk').seat('Dan', 'empath')
const at = (log: readonly { readonly kind: string }[], kind: string, nth = 0) => asEventId(log.flatMap((e, i) => e.kind === kind ? [i] : [])[nth]!)

describe('a correction from History', () => {
  test('taking back a death leaves the player alive, and the edits after it keep their meaning', () => {
    const { log, id } = table().night(1, [kill('Cat')]).day([nominate('Ann', 'Bob'), vote('Dan')]).build()
    const done = rewriteLog('tb', log, { remove: [at(log, 'kill')] })!
    const board = reduce('tb', done.log)
    expect(board.seats.find(s => s.id === id('Cat'))?.alive).toBe(true)
    // The vote moved up one place and still names its nomination.
    const nominated = done.log.find(e => e.kind === 'nominate')!
    expect(done.log.find(e => e.kind === 'vote')).toMatchObject({ nomination: nominated.id })
    expect(done.log.every((e, i) => e.id === i)).toBe(true)
  })

  test('taking back a nomination takes its hands and totals with it', () => {
    const { log } = table().night(1).day([nominate('Ann', 'Bob'), vote('Dan'), vote('Cat')])
      .add((_seat, ctx) => ({ kind: 'setVoteTotal', nomination: asEventId(ctx.log.findIndex(p => p.kind === 'nominate')), total: 2 }))
      .build()
    const done = rewriteLog('tb', log, { remove: [at(log, 'nominate')] })!
    expect(done.log.some(e => e.kind === 'vote' || e.kind === 'setVoteTotal' || e.kind === 'nominate')).toBe(false)
    expect(reduce('tb', done.log).days.at(-1)?.nominations).toEqual([])
  })

  test('a death told of another player, and hands told again, rewrite the edits where they were', () => {
    const { log, id } = table().night(1, [kill('Cat')]).day([nominate('Ann', 'Bob'), vote('Dan')]).build()
    const death = at(log, 'kill')
    const nomination = at(log, 'nominate')
    const replace = new Map([[death, { kind: 'kill', seat: id('Dan'), cause: 'demon' } as Payload]])
    const after = new Map([[nomination, [{ kind: 'vote', nomination, seat: id('Cat'), weight: 1, free: true } as Payload]]])
    const done = rewriteLog('tb', log, { replace, after, remove: [at(log, 'vote')] })!
    const board = reduce('tb', done.log)
    expect(board.seats.filter(s => !s.alive).map(s => s.id)).toEqual([id('Dan')])
    expect(board.days.at(-1)?.nominations[0]?.votes).toEqual([id('Cat')])
  })

  test('a reminder taken back takes its later note edits and removal', () => {
    const { log } = table().night(1, [token('storyteller', 'note/', 'Cat', 'first')])
      .add((_seat, ctx) => ({ kind: 'setNote', placedBy: asEventId(ctx.log.findIndex(p => p.kind === 'placeToken')), note: 'second' }))
      .build()
    const done = rewriteLog('tb', log, { remove: [at(log, 'placeToken')] })!
    expect(done.log.some(e => e.kind === 'placeToken' || e.kind === 'setNote')).toBe(false)
  })
})
