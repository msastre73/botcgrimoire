// What a finished game offers. Play again for the same players, Replay and Home stand in a column
// under Undo, so the ring's middle is left to the result and the grimoire. With a players' view
// open, the result also offers Start revealing: under it where the middle has room for it, docked
// at the foot otherwise, as on a phone.
import type { StyleProp, ViewStyle } from 'react-native'
import { StyleSheet, Text, View } from 'react-native'

import type { Translate } from '../../content'
import { Appear } from '../../ui/Appear'
import { Button } from '../../ui/Button'
import { EdgeButton } from '../../ui/EdgeButton'
import { hairline, motion, palette, radius, shadows, space, touch, type, voteDock } from '../../ui/theme'

export const GameOverActions = ({ t, onPlayAgain, onReplay, onHome, style }: {
  readonly t: Translate
  readonly onPlayAgain: () => void
  readonly onReplay: () => void
  readonly onHome: () => void
  readonly style?: StyleProp<ViewStyle>
}) => (
  <View style={[styles.column, style]}>
    <EdgeButton icon="play" label={t('board.playAgain')} onPress={onPlayAgain} />
    <EdgeButton icon="history" label={t('history.replay')} onPress={onReplay} />
    <EdgeButton icon="home" label={t('common.home')} onPress={onHome} />
  </View>
)

// The room Start revealing takes under the result: a gap, the button and its two-line hint.
const hintHeight = 40
export const revealRoom = { width: 280, height: space.md + touch + space.xs + hintHeight } as const

export const StartReveal = ({ t, docked, onStart, style }: {
  readonly t: Translate
  readonly docked?: boolean // a card at the board's foot
  readonly onStart: () => void
  readonly style?: StyleProp<ViewStyle>
}) => {
  const body = <>
    <Button label={t('board.startReveal')} icon="show" variant="primary" onPress={onStart} />
    <Text style={[type.text.small, styles.hint]} numberOfLines={2}>{t('board.revealHint')}</Text>
  </>
  return <View pointerEvents="box-none" style={style}>
    {docked ? <Appear from={1} delay={motion.duration.winWordsDelay} style={styles.dock}>{body}</Appear>
      : <View style={styles.under}>{body}</View>}
  </View>
}

const styles = StyleSheet.create({
  // The toolbar's frame, around a column of its controls.
  column: { gap: space.xxs, padding: space.xxs, borderRadius: radius.control, backgroundColor: palette.ink, borderWidth: hairline,
    borderColor: palette.inkMuted, boxShadow: shadows.lifted },
  under: { width: revealRoom.width, gap: space.xs, paddingTop: space.md },
  hint: { color: palette.muted, textAlign: 'center', minHeight: hintHeight },
  // The vote dock's card, so the board's foot reads the same in every phase.
  dock: { width: revealRoom.width, gap: space.xs, padding: space.sm, backgroundColor: voteDock.surface,
    borderColor: voteDock.edge, borderWidth: 1, borderRadius: radius.control },
})
