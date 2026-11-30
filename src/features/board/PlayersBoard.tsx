// The players' view in a second window on the Storyteller's device, which the Storyteller puts on
// a screen the players can watch. It follows the game through the store, as any other window of
// the app does, and records nothing: no edit, no play time, no undo. What it draws comes from
// `players.ts`, so a hidden fact never reaches this screen.
import { useKeepAwake } from 'expo-keep-awake'
import { useIsFocused } from 'expo-router'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import type { GameId } from '../../store'
import { useStore } from '../../store'
import { palette, space, type } from '../../ui/theme'
import { PlayersStage } from './PlayersStage'
import { looksOf } from './useBoard'
import { usePlayersSnapshot } from './usePlayersSnapshot'
import { announceWindow } from './viewers'

export const PlayersBoard = ({ id }: { readonly id: string }) => {
  const store = useStore()
  const focused = useIsFocused()
  const [missing, setMissing] = useState(false)
  const open = store.session?.game.id === id
  // Opening the game only reads it, and never marks it as being played, so this window adds no
  // play time and its store never writes.
  useEffect(() => {
    if (open || !focused) return
    void store.open(id as GameId).then(found => setMissing(!found))
    // The store's identity changes on every commit; only the id, the open flag and focus matter here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, open, focused])
  // A screen the table watches should not go dark mid-day.
  useKeepAwake(undefined, { suppressDeactivateWarnings: true })
  // The board hears that this window is open, and offers the reveal.
  useEffect(() => announceWindow(id), [id])
  const taken = usePlayersSnapshot(id)
  if (!taken) return <View style={[styles.message, { backgroundColor: palette.felt }]}>
    <Text style={[type.text.body, { color: palette.muted }]}>{store.t(missing ? 'board.missing' : 'common.loading')}</Text>
  </View>
  return <PlayersStage snapshot={taken.snapshot} at={taken.at} t={store.t} looks={looksOf(store.settings)} />
}

const styles = StyleSheet.create({
  message: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: space.lg },
})
