// Pairing another device's players' view with this board, in a window over it. The other screen
// shows a code; the tablet's camera reads it, or its text is pasted, and the tablet shows its own
// code for the other screen's camera. Once the channel opens the board sends it snapshots, and
// the window closes.
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import type { Translate } from '../../content'
import { Button } from '../../ui/Button'
import { Field } from '../../ui/Field'
import { QrCode, qrModules } from '../../ui/QrCode'
import { QrScanner } from '../../ui/QrScanner'
import { Sheet } from '../../ui/Sheet'
import { palette, radius, space, type } from '../../ui/theme'
import type { Link } from './peer'
import { answerWatcher } from './peer'
import { addViewer, disconnectViewers, viewerCount } from './viewers'

type Step = { readonly kind: 'scan' } | { readonly kind: 'answer'; readonly link: Link } | { readonly kind: 'failed' }

export const ConnectScreen = ({ visible, t, onClose }: { readonly visible: boolean; readonly t: Translate; readonly onClose: () => void }) => {
  const [step, setStep] = useState<Step>({ kind: 'scan' })
  const [pasted, setPasted] = useState('')
  const [error, setError] = useState<string>()
  const [scanning, setScanning] = useState(true)
  const pending = useRef<Link | undefined>(undefined)
  // Opening again starts over; a link still waiting for the other screen is let go.
  const [wasVisible, setWasVisible] = useState(visible)
  if (wasVisible !== visible) {
    setWasVisible(visible)
    if (visible) { setStep({ kind: 'scan' }); setPasted(''); setError(undefined); setScanning(true) }
  }
  useEffect(() => {
    if (visible) return
    const link = pending.current
    pending.current = undefined
    link?.close()
  }, [visible])

  const answer = (text: string) => {
    setError(undefined)
    void answerWatcher(text).then(link => {
      pending.current = link
      setStep({ kind: 'answer', link })
      // An answer the other screen never reaches ends in time, as on that screen.
      const wait = setTimeout(() => link.close(), 25_000)
      link.closed.then(() => { clearTimeout(wait); setStep(now => now.kind === 'answer' && now.link === link ? { kind: 'failed' } : now) })
      link.channel.then(channel => {
        clearTimeout(wait)
        pending.current = undefined
        addViewer(channel, link.close)
        onClose()
      }, () => link.close())
    }, () => { setError(t('board.pairBadCode')); setScanning(false) })
  }
  const modules = step.kind === 'answer' ? qrModules(step.link.code) : undefined

  return (
    <Sheet visible={visible} title={t('board.pairTitle')} onClose={onClose} closeLabel={t('common.close')}>
      {step.kind === 'scan' ? <>
        {scanning ? <QrScanner label={t('board.pairScan')} hint={t('board.pairScan')} failed={t('scripts.cameraFailed')}
          onRead={text => { setScanning(false); answer(text) }} /> : null}
        <Field label={t('board.pairPaste')} value={pasted} onChange={text => { setPasted(text); setError(undefined) }} />
        <Button label={t('board.pairUseCode')} variant="primary" surface="paper" disabled={pasted.trim() === ''} onPress={() => answer(pasted)} />
        {!scanning ? <Button label={t('board.pairScanAgain')} icon="scan" surface="paper" onPress={() => { setError(undefined); setScanning(true) }} /> : null}
        {error ? <Text accessibilityRole="alert" style={[type.text.strong, { color: palette.danger }]}>{error}</Text> : null}
      </> : step.kind === 'answer' ? <>
        <Text style={[type.text.body, { color: palette.ink }]}>{t('board.pairShowAnswer')}</Text>
        {modules ? <View style={styles.code}><QrCode modules={modules} label={t('board.pairCodeLabel')} /></View> : null}
        <Text selectable aria-label={t('board.pairCodeLabel')} style={[type.text.small, styles.text]}>{step.link.code}</Text>
      </> : <>
        <Text accessibilityRole="alert" style={[type.text.body, { color: palette.ink }]}>{t('board.pairFailed')}</Text>
        <Button label={t('board.pairScanAgain')} icon="scan" surface="paper" onPress={() => setStep({ kind: 'scan' })} />
      </>}
      {viewerCount() > 0 ? <Button label={t('board.disconnectScreens')} variant="text" surface="paper"
        onPress={() => { disconnectViewers(); onClose() }} /> : null}
    </Sheet>
  )
}

const styles = StyleSheet.create({
  code: { width: '100%', maxWidth: 320, alignSelf: 'center', padding: space.sm, backgroundColor: '#fff', borderRadius: radius.tile },
  text: { color: palette.inkMuted, fontFamily: 'monospace' },
})
