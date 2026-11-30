// The card as the board brings it up: its dialog, the script's characters as its keys, what it
// offers while empty and its labels. It is mounted only while a card is up, so none of that is
// built for a board that shows none.
import { useRef } from 'react'
import { Modal } from 'react-native'

import type { CharacterId } from '../../content'
import { asCharacterId } from '../../content'
import type { SeatId } from '../../engine'
import { useBoardInteraction } from '../../ui/BoardInteraction'
import type { CardSpec } from '../../ui/BoardInteraction'
import { Card } from './Card'
import { characterGroups } from './seat'
import { useCardOffers } from './useCards'
import { useEdits } from './useEdits'

export const BoardCard = ({ spec, bluffs, onBluffs }: {
  readonly spec: CardSpec
  readonly bluffs: readonly CharacterId[] // the saved ones, which the not-in-play phrase writes
  readonly onBluffs: () => void // opens the bluffs drawer, on the way to that card
}) => {
  const e = useEdits()
  const { closeCard } = useBoardInteraction()
  const offers = useCardOffers(bluffs, onBluffs)
  // A card shown to a player is recorded as it stood when it closed: what they last saw.
  const shown = useRef({ words: spec.words, characters: spec.characters.map(c => c.id) })
  if (!e.board) return null
  const t = e.t
  const close = () => {
    const record = spec.record
    const words = shown.current.words.trim()
    const characters = shown.current.characters.map(asCharacterId)
    if (record && !e.lookingBack && (words !== '' || characters.length > 0)) {
      e.append({ kind: 'showed', to: record.to as SeatId, words, characters, ...(record.about ? { about: record.about as SeatId } : {}) })
    }
    closeCard()
  }
  return (
    // A card's words and tokens change as they are typed, so the dialog is named for the action.
    <Modal visible animationType="none" onRequestClose={close} aria-label={t('board.show')}>
      <Card spec={spec} keys={e.keyGroups(characterGroups(e.board.script))} answers={offers.answers} presets={offers.presets}
        onDismiss={close}
        onChange={(words, characters) => { shown.current = { words, characters: characters.map(c => c.id) } }}
        labels={{
          close: t('common.close'), placeholder: t('board.notePlaceholder'), message: t('board.noteMessage'),
          keyboard: t('board.noteKeyboard'), letters: t('board.noteLetters'), tokens: t('board.noteTokens'),
        }} />
    </Modal>
  )
}
