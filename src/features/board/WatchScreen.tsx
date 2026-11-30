// The players' view on a device of its own, such as a computer on a TV, paired with the
// Storyteller's board over the local network. It holds no game: it shows a code for the board's
// camera, reads the board's answering code, then draws each snapshot the board sends. It never
// learns more than the snapshot holds, so this device can sit in front of the table.
import { useKeepAwake } from 'expo-keep-awake'
import { useEffect, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { useStore } from '../../store'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { QrCode, qrModules } from '../../ui/QrCode'
import { QrScanner } from '../../ui/QrScanner'
import { Screen } from '../../ui/Screen'
import { palette, radius, space, type } from '../../ui/theme'
import { homePath } from '../../ui/homePath'
import { useRouter } from 'expo-router'
import { canConnect, startWatching } from './peer'
import { readCode } from './pairing'
import type { PlayersSnapshot } from './players'
import { readSnapshot } from './players'
import { PlayersStage } from './PlayersStage'

type Watching = Awaited<ReturnType<typeof startWatching>>
// Three of the board's resends missed.
const silent = 15_000
// Devices on one network reach each other in a second or two; this long means they cannot.
const connecting = 20_000
type State =
  | { readonly kind: 'starting' }
  | { readonly kind: 'pairing'; readonly link: Watching }
  | { readonly kind: 'waiting' } // connected, before the first snapshot
  | { readonly kind: 'live'; readonly snapshot: PlayersSnapshot; readonly at: number }
  | { readonly kind: 'connecting'; readonly link: Watching } // the board's code is read
  | { readonly kind: 'lost' }
  | { readonly kind: 'unreachable' } // answered, but the devices never reached each other

export const WatchScreen = () => {
  const { t, settings } = useStore()
  const router = useRouter()
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<State>({ kind: 'starting' })
  const [scanning, setScanning] = useState(false)
  const [pasted, setPasted] = useState('')
  const [error, setError] = useState<string>()
  useKeepAwake(undefined, { suppressDeactivateWarnings: true })

  // Each attempt is one connection: shown as a code, answered, then live until it drops. One that
  // never opens, as when a network keeps its devices apart, ends in time rather than waiting on.
  useEffect(() => {
    if (!canConnect) return
    let alive = true
    let link: Watching | undefined
    void startWatching().then(started => {
      link = started
      if (!alive) { started.close(); return }
      setState({ kind: 'pairing', link: started })
      let open = false
      started.closed.then(() => { if (alive) setState(open ? { kind: 'lost' } : { kind: 'unreachable' }) })
      started.channel.then(channel => {
        if (!alive) return
        open = true
        setState({ kind: 'waiting' })
        // The board sends at least every few seconds, so a long silence is a board that has gone
        // without a word: a tab killed, a device asleep or off the network.
        let heard = Date.now()
        const silence = setInterval(() => { if (Date.now() - heard > silent) started.close() }, 3000)
        started.closed.then(() => clearInterval(silence))
        channel.addEventListener('message', event => {
          heard = Date.now()
          let parsed: unknown
          try { parsed = JSON.parse(String(event.data)) } catch { return }
          const snapshot = readSnapshot(parsed)
          if (snapshot && alive) setState({ kind: 'live', snapshot, at: Date.now() })
        })
        channel.addEventListener('close', () => started.close())
      }, () => started.close())
    }, () => { if (alive) setState({ kind: 'unreachable' }) })
    return () => { alive = false; link?.close() }
  }, [attempt])

  if (state.kind === 'live') return <PlayersStage snapshot={state.snapshot} at={state.at} t={t} />

  const read = (text: string) => {
    if (state.kind !== 'pairing') return
    setError(undefined)
    const link = state.link
    if (readCode(text)?.kind !== 'answer') { setError(t('board.pairBadCode')); return }
    link.answer(text).then(() => {
      setState(now => now.kind === 'pairing' ? { kind: 'connecting', link } : now)
      setTimeout(() => setState(now => { if (now.kind === 'connecting') link.close(); return now }), connecting)
    }, (e: unknown) => setError(t('watch.refused', { reason: e instanceof Error ? e.message : String(e) })))
  }
  const modules = state.kind === 'pairing' ? qrModules(state.link.code) : undefined
  const again = () => { setState({ kind: 'starting' }); setScanning(false); setPasted(''); setError(undefined); setAttempt(n => n + 1) }

  return (
    <Screen title={t('board.playersView')} onBack={() => router.replace(homePath(settings.locale))} backLabel={t('common.back')}>
      <View style={styles.body}>
        {!canConnect ? <Text style={styles.text}>{t('watch.unsupported')}</Text>
          : state.kind === 'starting' ? <Text style={styles.text}>{t('common.loading')}</Text>
          : state.kind === 'waiting' ? <Text accessibilityRole="alert" style={styles.text}>{t('watch.waiting')}</Text>
          : state.kind === 'connecting' ? <Text accessibilityRole="alert" style={styles.text}>{t('watch.connecting')}</Text>
          : state.kind === 'unreachable' ? <>
            <Text accessibilityRole="alert" style={styles.text}>{t('watch.unreachable')}</Text>
            <Button label={t('watch.again')} variant="primary" onPress={again} />
          </>
          : state.kind === 'lost' ? <>
            <Text accessibilityRole="alert" style={styles.text}>{t('watch.lost')}</Text>
            <Button label={t('watch.again')} variant="primary" onPress={again} />
          </> : <>
            <Text style={styles.text}>{t('watch.intro')}</Text>
            {modules ? <View style={styles.code}><QrCode modules={modules} label={t('board.pairCodeLabel')} /></View> : null}
            <Text selectable aria-label={t('board.pairCodeLabel')} style={styles.small}>{state.link.code}</Text>
            <Text style={styles.text}>{t('watch.thenScan')}</Text>
            {scanning ? <View style={styles.scanner}><QrScanner camera="selfie" label={t('watch.scan')} hint={t('watch.scanHint')}
              failed={t('scripts.cameraFailed')} onRead={text => { setScanning(false); read(text) }} /></View>
              : <Button label={t('watch.scan')} icon="scan" variant="primary" onPress={() => setScanning(true)} />}
            <Field label={t('board.pairPaste')} value={pasted} onChange={text => { setPasted(text); setError(undefined) }} />
            <Button label={t('board.pairUseCode')} disabled={pasted.trim() === ''} onPress={() => read(pasted)} />
            {error ? <Text accessibilityRole="alert" style={[type.text.strong, { color: palette.danger }]}>{error}</Text> : null}
          </>}
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  body: { gap: space.md, alignItems: 'stretch', maxWidth: 480, width: '100%', alignSelf: 'center' },
  text: { ...type.text.body, color: palette.text },
  small: { ...type.text.small, color: palette.muted, fontFamily: 'monospace' },
  code: { width: '100%', maxWidth: 320, alignSelf: 'center', padding: space.sm, backgroundColor: '#fff', borderRadius: radius.tile },
  scanner: { padding: space.md, backgroundColor: palette.parchment, borderRadius: radius.tile },
})
