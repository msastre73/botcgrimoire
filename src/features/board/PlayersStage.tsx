// The players' view as drawn: one snapshot of what the table may see, from `players.ts`, and
// nothing to tap. The window beside the board and a device that receives the snapshot over the
// network draw the same screen, so the table sees the same thing either way.
import { useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { Translate } from '../../content'
import { phaseLabel } from '../../store/gameSummary'
import { BoardInteractionProvider } from '../../ui/BoardInteraction'
import { formatElapsed } from '../../ui/elapsed'
import { Icon } from '../../ui/icons'
import { PageEnter } from '../../ui/Screen'
import { boardBlock, palette, radius, seatMetrics, space, tabular, type, voteDock } from '../../ui/theme'
import type { BoardLook } from '../../ui/Velvet'
import { PhaseVelvet } from '../../ui/Velvet'
import { useLayoutViewport } from '../../ui/Viewport'
import { boardGeometry, centrePanelWidth } from './boardGeometry'
import { Clock } from './Clock'
import { centreSpot, isFree, layoutPositions } from './freeLayout'
import type { PlayersSnapshot } from './players'
import { centreBoxes } from './ringLayout'
import { SeatRing } from './SeatRing'
import { VictoryAnnouncement } from './VictoryAnnouncement'

// The Storyteller's corners hold controls; this view has none but the plaque.
const noControl = { width: 0, height: 0 }
const noOrnaments = [] as const
// As on the Storyteller's board.
const resultWidth = 560
const voteHeight = 150

export const PlayersStage = (props: {
  readonly snapshot: PlayersSnapshot
  readonly at: number // when the snapshot was taken or arrived, which the countdown runs from
  readonly t: Translate
  readonly corner?: ReactNode // a status in the top left: the other device's connection
  readonly looks?: { readonly day: BoardLook; readonly night: BoardLook } | undefined // this device's own cloth, where it has the settings
}) => (
  <BoardInteractionProvider>
    <Stage {...props} />
  </BoardInteractionProvider>
)

const Stage = ({ snapshot, at, t, corner, looks }: { readonly snapshot: PlayersSnapshot; readonly at: number; readonly t: Translate; readonly corner?: ReactNode
  readonly looks?: { readonly day: BoardLook; readonly night: BoardLook } | undefined }) => {
  const insets = useSafeAreaInsets()
  const window = useLayoutViewport()
  const [clockHeight, setClockHeight] = useState(68)
  const { seats, vote, clock, winner, revealing } = snapshot
  // A running discussion timer takes the middle, large, while no count holds it.
  const bigTimer = clock.phase === 'day' && !vote && snapshot.timer?.running ? snapshot.timer : undefined
  const winLabel = winner ? t(winner === 'good' ? 'board.goodWins' : 'board.evilWins') : undefined
  const width = window.width - insets.left - insets.right
  const height = Math.max(0, window.height - insets.top - insets.bottom)
  const landscape = window.width > window.height
  const geometry = useMemo(() => boardGeometry({ width, height, landscape, live: false, reserved: 0, toolbar: noControl,
    bluffs: noControl, clockHeight, seats: seats.length, strip: 0 }), [width, height, landscape, clockHeight, seats.length])
  const places = useMemo(() => seats.map(seat => seat.place), [seats])
  const free = isFree(places)
  const ring = useMemo(() => free ? { ...geometry.ring, positions: layoutPositions(geometry.ring, places, seatMetrics) } : geometry.ring,
    [free, geometry.ring, places])

  const left = (geometry.columnWidth - geometry.band.width) / 2
  const top = geometry.topBandHeight
  // The count goes in the middle of the ring, or where a laid-out room leaves space, or at the foot.
  const voteWidth = centrePanelWidth(ring.band.width, ring.size)
  const voteAt = vote ? free ? centreSpot(centreBoxes(ring, seatMetrics, voteWidth), voteWidth, voteHeight)
    : { x: ring.band.width / 2, y: ring.band.height / 2 } : undefined
  const name = (seat: string | undefined) => seat ?? t('board.storyteller')

  return (
    <PageEnter>
      <View style={[styles.root, { backgroundColor: palette.felt }]}>
        {/* A window on the Storyteller's device draws their own images; another device has the colours. */}
        <PhaseVelvet day={looks?.day ?? { colour: snapshot.colour }} night={looks?.night ?? { colour: snapshot.nightColour ?? snapshot.colour }}
          isNight={clock.phase === 'night'} ornaments={noOrnaments} />
        <View style={[styles.root, { paddingTop: insets.top, paddingLeft: insets.left, paddingRight: insets.right, paddingBottom: insets.bottom }]}>
          <View style={{ width: geometry.columnWidth, height }}>
            <View style={{ height: top }} />
            <View style={styles.ring}>
              <SeatRing seats={seats} band={geometry.band} geometry={ring} free={free} obstacles={geometry.obstacles} t={t} readOnly
                {...(vote ? { hands: vote.hands } : {})} />
            </View>
            {/* Once the reveal begins the result moves to the plaque, so the grimoire is clear. */}
            {winner && winLabel && !revealing ? <VictoryAnnouncement winner={winner} label={winLabel}
              boxes={centreBoxes(ring, seatMetrics, resultWidth)} band={ring.band} left={left} top={top} /> : null}
            {bigTimer ? <View pointerEvents="none" style={[styles.bigTimer, { left, top, width: ring.band.width, height: ring.band.height }]}>
              <Countdown timer={bigTimer} at={at} t={t} large={Math.round(Math.min(112, ring.band.width / 5))} />
            </View> : null}
            {vote ? <View role="status" aria-live="polite" style={[styles.vote, { width: voteWidth, minHeight: voteHeight },
              voteAt ? { left: left + voteAt.x - voteWidth / 2, top: top + voteAt.y - voteHeight / 2 }
                : { left: (geometry.columnWidth - voteWidth) / 2, bottom: space.md }]}>
              <Text style={[type.text.strong, styles.voteTitle]} numberOfLines={2}>
                {vote.exile ? t('day.exileOf', { of: name(vote.of) }) : t('day.nominationArrow', { by: name(vote.by), of: name(vote.of) })}
              </Text>
              <View style={styles.countRow}>
                <Text style={[type.display.title, tabular, styles.count]}>{vote.count}</Text>
                <Text style={[type.text.body, styles.countLabel]}>{t('day.votesLabel', { count: vote.count })}</Text>
              </View>
              <Text style={[type.text.small, styles.needed]}>
                {t(vote.exile ? 'day.votesToExile' : 'day.votesToExecute', { count: vote.needed })}
              </Text>
            </View> : null}
          </View>
        </View>
        {corner ? <View style={[styles.corner, { top: insets.top + space.md, left: insets.left + space.md }]}>{corner}</View> : null}
        <View onLayout={event => setClockHeight(event.nativeEvent.layout.height)}
          style={[styles.clock, { right: insets.right + space.md, bottom: insets.bottom + space.md }]}>
          <Clock width={geometry.clockWidth} phase={revealing && winLabel ? winLabel : phaseLabel(clock, t)}
            phaseIcon={clock.phase === 'day' ? 'sun' : clock.phase === 'night' ? 'order' : 'setup'}
            aliveLabel={t('board.aliveCount', { alive: snapshot.alive, total: snapshot.total })}
            timer={clock.phase === 'day' && snapshot.timer && !bigTimer ? <Countdown timer={snapshot.timer} at={at} t={t} /> : null} />
        </View>
      </View>
    </PageEnter>
  )
}

// The discussion timer as the Storyteller's plaque reads it, counted down here from the moment
// the snapshot was taken, so it keeps going between snapshots.
const Countdown = ({ timer, at, t, large }: { readonly timer: NonNullable<PlayersSnapshot['timer']>; readonly at: number; readonly t: Translate
  readonly large?: number }) => { // the large reading's font size, for the middle of the ring
  const deadline = timer.running ? at + timer.remainingMs : undefined
  const [now, setNow] = useState(at)
  useEffect(() => {
    if (deadline === undefined) return
    let wake: ReturnType<typeof setTimeout> | undefined
    const tick = () => {
      const current = Date.now()
      setNow(current)
      const left = deadline - current
      if (left > 0) wake = setTimeout(tick, left % 1000 || 1000)
    }
    tick()
    return () => clearTimeout(wake)
  }, [deadline])
  const remaining = deadline === undefined ? timer.remainingMs : Math.max(0, Math.min(timer.remainingMs, deadline - now))
  const time = formatElapsed(Math.ceil(remaining / 1000) * 1000)
  if (large) return <View style={styles.large}>
    <Text accessibilityRole="timer" accessibilityLabel={t('day.timerSummary', { time })}
      style={[type.display.title, tabular, styles.largeTime, { fontSize: large, lineHeight: Math.round(large * 1.08) }]}>{time}</Text>
    {remaining === 0 ? <Text style={[type.text.body, styles.status]}>{t('day.timerFinished')}</Text> : null}
  </View>
  return <View style={styles.summary}>
    <View style={styles.reading}>
      <Icon name={!timer.running && remaining > 0 ? 'pause' : 'history'} size={14} color={palette.text} />
      <Text accessibilityRole="timer" accessibilityLabel={t('day.timerSummary', { time })}
        style={[type.text.small, tabular, styles.countdown]}>{time}</Text>
    </View>
    {remaining === 0 ? <Text style={[type.text.small, styles.status]}>{t('day.timerFinished')}</Text> : null}
  </View>
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  ring: { alignItems: 'center' },
  clock: { position: 'absolute', zIndex: 2 },
  corner: { position: 'absolute', zIndex: 2 },
  vote: { position: 'absolute', zIndex: 2, alignItems: 'center', justifyContent: 'center', gap: space.xs, padding: space.md,
    backgroundColor: voteDock.surface, borderColor: voteDock.edge, borderWidth: 1, borderRadius: radius.control },
  voteTitle: { color: palette.text, textAlign: 'center' },
  countRow: { flexDirection: 'row', alignItems: 'baseline', gap: space.xs },
  count: { color: palette.accent, fontSize: 44, lineHeight: 48 },
  countLabel: { color: palette.text },
  needed: { color: palette.muted, textAlign: 'center' },
  // As the day timer's line on the Storyteller's plaque.
  summary: { borderTopWidth: 1, borderTopColor: boardBlock.borderColor, paddingTop: space.xs, marginTop: space.xs },
  reading: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  countdown: { color: palette.text, fontSize: 12 },
  status: { color: palette.parchment, fontSize: 12 },
  bigTimer: { position: 'absolute', zIndex: 1, alignItems: 'center', justifyContent: 'center' },
  // Read across a room: the countdown is the one thing in the middle.
  large: { alignItems: 'center', gap: space.xs, paddingHorizontal: space.lg, paddingVertical: space.md, borderRadius: radius.control,
    backgroundColor: '#100b0bcc' },
  largeTime: { color: palette.text },
})
