// The card as the board brings it up: its dialog, the script's characters as its keys, what it
// offers while empty and its labels. It is mounted only while a card is up, so none of that is
// built for a board that shows none.
import { useRef } from 'react'
import { Modal } from 'react-native'

import type { CharacterId } from '../../content'
import { asCharacterId } from '../../content'
import type { SeatId } from '../../engine'
import { useBoardInteraction } from '../../ui/BoardInteraction'
import type { CardSpec, WrittenCard } from '../../ui/BoardInteraction'
import { Card } from './Card'
import { characterGroups } from './seat'
import { cardSeats } from './show'
import { useCardOffers } from './useCards'
import { useEdits } from './useEdits'

export const BoardCard = ({ spec, bluffs, onBluffs }: {
  readonly spec: CardSpec
  readonly bluffs: readonly CharacterId[] // the saved ones, which the not-in-play phrase writes
  readonly onBluffs: () => void // opens the bluffs drawer, on the way to that card
}) => {
  const e = useEdits()
  const { closeCard } = useBoardInteraction()
  const offers = useCardOffers(bluffs, onBluffs, spec.to as SeatId | undefined)
  // A card shown to a player is recorded as it stood when it closed: what they last saw.
  const shown = useRef<WrittenCard>(spec)
  const escapeRef = useRef<(() => void) | null>(null)
  if (!e.board) return null
  const t = e.t
  // An empty card showed nothing, so closing it records nothing and corrects nothing.
  const close = () => {
    const card = shown.current
    const names = card.names ?? []
    const players = card.players ?? []
    if (card.words.trim() === '' && card.characters.length === 0 && names.length === 0 && players.length === 0) {
      closeCard()
      return
    }
    if (spec.onClose) {
      spec.onClose(card)
      closeCard()
      return
    }
    const words = card.words.trim()
    const characters = card.characters.map(c => asCharacterId(c.id))
    if (spec.to && !e.lookingBack) {
      e.append({ kind: 'showed', to: spec.to as SeatId, words, characters,
        ...(names.length ? { names: names.map(n => n.id as SeatId) } : {}), ...(players.length ? { players: players.map(p => p.id as SeatId) } : {}),
        ...(card.tint ? { alignment: card.tint } : {}) })
    }
    closeCard()
  }
  return (
    // A card's words and tokens change as they are typed, so the dialog is named for the action.
    // Escape does what the corner's first control does: back a step, or out of the menu.
    <Modal visible animationType="none" onRequestClose={() => escapeRef.current?.()} aria-label={t('board.show')}>
      <Card spec={spec} keys={e.keyGroups(characterGroups(e.board.script))} answers={offers.answers} presets={offers.presets}
        onDismiss={close} onCancel={closeCard} escapeRef={escapeRef}
        seats={cardSeats(e.board, e.name, spec.to as SeatId | undefined)}
        onChange={card => { shown.current = card }}
        labels={{
          close: t('common.close'), back: t('common.back'), done: t('common.done'), show: t('board.showCard'),
          placeholder: t('board.notePlaceholder'), message: t('board.noteMessage'),
          text: t('board.noteText'), tokens: t('board.noteTokens'), players: t('board.notePlayers'), playerNames: t('board.cardPlayerNames'),
          editText: t('board.editText'), editTokens: t('board.editTokens'), addToken: t('board.addToken'),
          editPlayers: t('board.editPlayers'), addPlayer: t('board.addPlayer'), choosePlayer: t('board.choosePlayer'),
        }} />
    </Modal>
  )
}
