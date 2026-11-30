import { asCharacterId } from '../../content'
import type { Event, Payload } from '../../engine'
import { asEventId, reduce } from '../../engine'
import { game, kill, nominate, vote } from '../../engine/testing/board'
import type { Fact } from '../../store/chronicle'
import { chronicleOf } from '../../store/chronicle'
import { rewriteLog } from '../../store/rewrite'
import { changesBoard, correction, deletion, editorOf } from './corrections'

const table = () => game().seat('Ann', 'imp').seat('Bob', 'chef').seat('Cat', 'monk').seat('Dan', 'empath')
const facts = (log: readonly Event[]): readonly Fact[] => chronicleOf(log, 'tb').chapters.flatMap(c => c.facts)
const fact = (log: readonly Event[], kind: Fact['kind']) => ({ kind: 'fact' as const, fact: facts(log).find(f => f.kind === kind)! })
const nominationOf = (log: readonly Event[]) => asEventId(log.findIndex(e => e.kind === 'nominate'))

// A vote ended as Mark does: its total, and the marker, as one action.
const confirm = (b: ReturnType<typeof table>, mark: string | null) => b.add(
  (_seat, ctx) => ({ kind: 'setVoteTotal', nomination: asEventId(ctx.log.findIndex(p => p.kind === 'nominate')), total: 1 }),
  seat => ({ kind: 'markForExecution', seat: mark === null ? null : seat(mark) }))
const batched = (log: readonly Event[], from: number): readonly Event[] => log.map((e, i) => i >= from ? { ...e, batch: asEventId(from) } : e)

describe('History\'s corrections', () => {
  test('a death told of another player changes who is dead', () => {
    const { log, id } = table().night(1, [kill('Cat')]).build()
    const board = reduce('tb', log)
    const line = fact(log, 'dies')
    expect(editorOf(log, board, line)).toEqual({ kind: 'player', current: id('Cat') })
    const { change } = correction(log, board, line, { kind: 'player', seat: id('Dan') })
    const after = reduce('tb', rewriteLog('tb', log, change!)!.log)
    expect(after.seats.filter(s => !s.alive).map(s => s.id)).toEqual([id('Dan')])
  })

  test('a vote taken back takes the action that ended it', () => {
    const built = confirm(table().night(1).day([nominate('Ann', 'Bob'), vote('Dan')]), 'Bob').build()
    const log = batched(built.log, built.log.length - 2)
    const change = deletion(log, fact(log, 'nomination'))!
    const after = rewriteLog('tb', log, change)!.log
    expect(after.some(e => ['nominate', 'vote', 'setVoteTotal', 'markForExecution'].includes(e.kind))).toBe(false)
  })

  test('marking a vote marks its nominee when nobody is marked that day', () => {
    const { log, id } = table().night(1).day([nominate('Ann', 'Bob'), vote('Dan')]).build()
    const board = reduce('tb', log)
    const { append } = correction(log, board, fact(log, 'nomination'), { kind: 'votes', hands: [id('Dan')], marked: true })
    expect(append).toEqual([{ kind: 'markNomination', nomination: nominationOf(log), marked: true }, { kind: 'markForExecution', seat: id('Bob') }])
  })

  test('with someone marked already, marking another vote is History\'s word alone', () => {
    const built = confirm(table().night(1).day([nominate('Ann', 'Bob'), vote('Dan')]), 'Bob').add(nominate('Cat', 'Dan')).build()
    const log = batched(built.log, built.log.length - 3).map((e, i, all) => i === all.length - 1 ? (({ batch: _b, ...rest }) => rest as Event)(e) : e)
    const board = reduce('tb', log)
    const second = { kind: 'fact' as const, fact: facts(log).filter(f => f.kind === 'nomination')[1]! }
    const { append } = correction(log, board, second, { kind: 'votes', hands: [], marked: true })
    expect(append).toEqual([{ kind: 'markNomination', nomination: asEventId(log.length - 1), marked: true } as Payload])
    const told = facts([...log, { ...append![0]!, id: asEventId(log.length), audience: 'storyteller', manual: true } as Event])
    expect(told.filter(f => f.kind === 'nomination').map(f => f.kind === 'nomination' && f.marked)).toEqual([true, true])
  })

  test('a card shown is told again to another player, with what it showed, and a first save reads as lists', () => {
    // The first saves named one player in `about`; the editor reads it as a list of one.
    const { log, id } = table().night(1, [seat => ({ kind: 'showed', to: seat('Bob'), words: 'THIS PLAYER IS', characters: [asCharacterId('imp')], about: seat('Ann') })]).build()
    const board = reduce('tb', log)
    const line = fact(log, 'shown')
    expect(editorOf(log, board, line)).toEqual({ kind: 'shown', to: id('Bob'), words: 'THIS PLAYER IS', characters: ['imp'], names: [], players: [id('Ann')] })
    const { change } = correction(log, board, line, { kind: 'shown', to: id('Cat'), words: '', characters: [], names: [id('Dan')], players: [id('Ann'), id('Bob')] })
    const rewritten = rewriteLog('tb', log, change!)!.log
    const told = facts(rewritten).find(f => f.kind === 'shown')
    expect(told).toMatchObject({ to: { name: 'Cat' }, names: [{ name: 'Dan' }], players: [{ name: 'Ann' }, { name: 'Bob' }], words: '', characters: [] })
    expect(rewritten.find(e => e.kind === 'showed')).not.toHaveProperty('about')
  })

  test('only a deletion that changes the board asks first', () => {
    const { log } = table().night(1, [kill('Cat'), () => ({ kind: 'override', note: 'Asked about Bob' })]).build()
    expect(changesBoard(log, deletion(log, fact(log, 'note'))!)).toBe(false)
    expect(changesBoard(log, deletion(log, fact(log, 'dies'))!)).toBe(true)
  })
})
