// The open game as the players' view may see it, taken again whenever the game or the settings
// change. The window beside the board draws it, and the board sends it to a device on the network.
import { useMemo } from 'react'

import type { BoardColour, Locale } from '../../content'
import type { Grimoire } from '../../engine'
import type { Session } from '../../store/session'
import { useStore } from '../../store'
import type { PlayersSnapshot } from './players'
import { playersSnapshot } from './players'

export interface TakenSnapshot {
  readonly snapshot: PlayersSnapshot
  readonly at: number
}

// The moment it is taken is part of the snapshot: the countdown runs from it.
export const snapshotOf = (board: Grimoire, session: Session, locale: Locale, colour: BoardColour, nightColour?: BoardColour, now = Date.now()): TakenSnapshot => ({
  snapshot: playersSnapshot(board, session.game.log, { locale, colour, nightColour, revealed: session.game.revealed,
    reminders: session.game.revealedReminders, dayTimer: session.game.dayTimer, now }),
  at: now,
})

// Only the live game: a look back is the Storyteller's own business, so the table keeps the present.
export const usePlayersSnapshot = (id: string | undefined): TakenSnapshot | undefined => {
  const { session, board, settings } = useStore()
  const open = id !== undefined && session?.game.id === id && session.lookingAt === undefined
  const { locale, boardColour, nightColour } = settings
  return useMemo(() => open && board && session ? snapshotOf(board, session, locale, boardColour, nightColour) : undefined,
    [open, board, session, locale, boardColour, nightColour])
}
