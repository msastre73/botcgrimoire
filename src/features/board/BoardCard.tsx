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
  if (!e.board) return null
  const t = e.t
  // An empty card showed nothing, so closing it records nothing and corrects nothing.
  const close = () => {
    const card = shown.current
    if (card.words.trim() === '' && card.characters.length === 0 && !card.about && !card.named) {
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
        ...(card.about ? { about: card.about.id as SeatId } : {}), ...(card.named ? { named: card.named.id as SeatId } : {}),
        ...(card.tint ? { alignment: card.tint } : {}) })
    }
    closeCard()
  }
  return (
    // A card's words and tokens change as they are typed, so the dialog is named for the action.
    <Modal visible animationType="none" onRequestClose={close} aria-label={t('board.show')}>
      <Card spec={spec} keys={e.keyGroups(characterGroups(e.board.script))} answers={offers.answers} presets={offers.presets}
        onDismiss={close} onCancel={closeCard}
        seats={cardSeats(e.board, e.name, spec.to as SeatId | undefined)}
        onChange={card => { shown.current = card }}
        labels={{
          close: t('common.close'), placeholder: t('board.notePlaceholder'), message: t('board.noteMessage'),
          keyboard: t('board.noteKeyboard'), letters: t('board.noteLetters'), tokens: t('board.noteTokens'),
          choosePlayer: t('board.choosePlayer'), changePlayer: t('board.changePlayer'), back: t('common.back'),
          done: t('common.done'), players: t('board.notePlayers'),
        }} />
    </Modal>
  )
}
