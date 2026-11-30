// What a finished game offers: Play again for the same players, Replay to walk the table through
// it, and Home. Under the result where the ring's middle has room for them; docked at the foot on
// a phone, in thumb reach and clear of the seats, or wherever the middle is too small. With a
// players' view open, Start revealing leads them. Once the reveal begins the middle is the
// grimoire's, so the three stand in a column under Undo instead.
import type { StyleProp, ViewStyle } from 'react-native'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import type { Translate } from '../../content'
import { Appear } from '../../ui/Appear'
import { Button, focusStyle, isFocused, isHovered } from '../../ui/Button'
import { EdgeButton } from '../../ui/EdgeButton'
import { useFocusVisible } from '../../ui/focus'
import { Icon } from '../../ui/icons'
import type { IconName } from '../../ui/icons'
import { hairline, hoverWash, motion, palette, radius, shadows, space, touch, type, voteDock } from '../../ui/theme'

// The reveal's hint, two lines at most.
const hintHeight = 40

// The room the actions take under the result: a gap, the main button and the row of two below it,
// with Start revealing and its hint above them when it is offered.
export const actionsRoom = (reveal: boolean) =>
  ({ width: 280, height: space.md + touch + space.xs + touch + (reveal ? touch + space.xxs + hintHeight + space.xs : 0) })

export const GameOverActions = ({ t, docked, onStartReveal, onPlayAgain, onReplay, onHome, style }: {
  readonly t: Translate
  readonly docked?: boolean // a compact row at the board's foot
  readonly onStartReveal?: (() => void) | undefined // offered while a players' view is open
  readonly onPlayAgain: () => void
  readonly onReplay: () => void
  readonly onHome: () => void
  readonly style?: StyleProp<ViewStyle>
}) => {
  // Start revealing is the next step when it is offered, so it takes the main button's look.
  const reveal = onStartReveal ? <View style={styles.reveal}>
    <Button label={t('board.startReveal')} icon="token" variant="primary" onPress={onStartReveal} />
    <Text style={[type.text.small, styles.hint]} numberOfLines={2}>{t('board.revealHint')}</Text>
  </View> : null
  const playAgain = <Button label={t('board.playAgain')} icon="play" variant={onStartReveal ? 'secondary' : 'primary'} onPress={onPlayAgain} />
  return <View pointerEvents="box-none" style={style}>
    {/* The main action leads the docked row, and the other two set their words under their icons,
        so the row stays narrow enough for any phone. */}
    {docked ? <Appear from={1} delay={motion.duration.winWordsDelay} style={styles.docked}>
      {reveal ? <View style={styles.dockReveal}>{reveal}</View> : null}
      <View style={styles.dock}>
        {playAgain}
        <DockButton icon="history" label={t('history.replay')} onPress={onReplay} />
        <DockButton icon="home" label={t('common.home')} onPress={onHome} />
      </View>
    </Appear> : <View style={styles.under}>
      {reveal}
      {playAgain}
      <View style={styles.row}>
        <Button label={t('history.replay')} icon="history" variant="text" onPress={onReplay} />
        <Button label={t('common.home')} icon="home" variant="text" onPress={onHome} />
      </View>
    </View>}
  </View>
}

// The same three actions as glyphs under Undo, in the toolbar's frame, while the reveal runs.
export const GameOverColumn = ({ t, onPlayAgain, onReplay, onHome }: {
  readonly t: Translate
  readonly onPlayAgain: () => void
  readonly onReplay: () => void
  readonly onHome: () => void
}) => (
  <View style={styles.column}>
    <EdgeButton icon="play" label={t('board.playAgain')} onPress={onPlayAgain} />
    <EdgeButton icon="history" label={t('history.replay')} onPress={onReplay} />
    <EdgeButton icon="home" label={t('common.home')} onPress={onHome} />
  </View>
)

const DockButton = ({ icon, label, onPress }: { readonly icon: IconName; readonly label: string; readonly onPress: () => void }) => {
  const focusVisible = useFocusVisible()
  return <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress}
    style={(state) => [styles.small, { backgroundColor: isHovered(state) ? hoverWash.felt : 'transparent',
      opacity: state.pressed ? motion.pressedOpacity : 1 }, focusStyle(palette, isFocused(state) && focusVisible)]}>
    <Icon name={icon} color={palette.text} size={20} />
    <Text numberOfLines={1} style={[type.text.small, { color: palette.text }]}>{label}</Text>
  </Pressable>
}

const styles = StyleSheet.create({
  under: { width: 280, gap: space.xs, paddingTop: space.md },
  reveal: { gap: space.xxs, marginBottom: space.xs },
  hint: { color: palette.muted, textAlign: 'center', minHeight: hintHeight },
  docked: { alignItems: 'center', gap: space.xs },
  dockReveal: { width: 280 },
  row: { flexDirection: 'row', justifyContent: 'center', gap: space.sm },
  // The vote dock's card, so the board's foot reads the same in every phase.
  dock: { flexDirection: 'row', alignItems: 'center', gap: space.xs, padding: space.xs, backgroundColor: voteDock.surface,
    borderColor: voteDock.edge, borderWidth: 1, borderRadius: radius.control },
  small: { minWidth: 64, minHeight: touch, alignItems: 'center', justifyContent: 'center', gap: space.xxs,
    paddingHorizontal: space.sm, borderRadius: radius.control },
  // The toolbar's frame, around a column of its controls.
  column: { gap: space.xxs, padding: space.xxs, borderRadius: radius.control, backgroundColor: palette.ink, borderWidth: hairline,
    borderColor: palette.inkMuted, boxShadow: shadows.lifted },
})
