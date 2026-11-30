// The camera reading a QR code: a script's share link (docs/app.md, Scripts), or the code that
// pairs a players' view on another device. Decoding runs on the device; no frame leaves it.
import type { QRCamera } from 'qr/dom.js'
import { QRCanvas, frameLoop, rearCamera, selfieCamera } from 'qr/dom.js'
import { useEffect, useRef, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { palette, radius, space, type } from './theme'

export interface QrScannerProps {
  readonly onRead: (text: string) => void
  readonly hint: string
  readonly failed: string // the camera would not start: refused, missing or busy
  readonly label: string
  readonly camera?: 'rear' | 'selfie' // a tablet points its back at a code; a computer's webcam faces the user
}

export const QrScanner = ({ onRead, hint, failed, label, camera: facing = 'rear' }: QrScannerProps) => {
  const video = useRef<HTMLVideoElement>(null)
  const read = useRef(onRead)
  useEffect(() => {
    read.current = onRead
  })
  const [broken, setBroken] = useState(false)

  useEffect(() => {
    const player = video.current
    if (!player) return
    let done = false
    let camera: QRCamera | undefined
    let cancel: (() => void) | undefined
    const stop = () => {
      done = true
      cancel?.()
      camera?.stop()
    }
    ;(facing === 'rear' ? rearCamera : selfieCamera)(player).then((opened) => {
      camera = opened
      if (done) {
        opened.stop()
        return
      }
      const canvas = new QRCanvas()
      let reading = false
      // A frame that holds no code throws or reads as nothing; the next frame tries again. The
      // camera's own pixels, not the preview box, which squeezes the frame into a square.
      cancel = frameLoop(() => {
        if (reading || done) return
        reading = true
        opened.readFrame(canvas, true).then((result) => {
          reading = false
          if (typeof result !== 'string' || done) return
          stop()
          read.current(result)
        }, () => {
          reading = false
        })
      }, player)
    }, () => {
      if (!done) setBroken(true)
    })
    return stop
  }, [facing])

  return (
    <View style={styles.wrap}>
      {broken ? (
        <Text accessibilityRole="alert" style={[type.text.body, { color: palette.ink }]}>{failed}</Text>
      ) : (
        <>
          <View style={[styles.frame, { backgroundColor: palette.ink }]}>
            <video ref={video} aria-label={label} muted playsInline style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} />
          </View>
          <Text style={[type.text.body, { color: palette.ink }]}>{hint}</Text>
        </>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  wrap: { gap: space.md, alignItems: 'center' },
  frame: { width: '100%', maxWidth: 320, aspectRatio: 1, borderRadius: radius.tile, overflow: 'hidden' },
})
