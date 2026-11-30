// The players' views on other devices that this tab's board is sending to. They outlive the
// board's screen, since the draw and discovery screens replace it for a while, and they end when
// the Storyteller disconnects them or either tab closes.
import type { TakenSnapshot } from './usePlayersSnapshot'

// The countdown is sent as time left at the moment of sending, so a resent snapshot is never late.
const message = (taken: TakenSnapshot, now: number): string => {
  const { snapshot, at } = taken
  const timer = snapshot.timer
  return JSON.stringify(timer?.running ? { ...snapshot, timer: { ...timer, remainingMs: Math.max(0, timer.remainingMs - (now - at)) } } : snapshot)
}

// Each open channel, with what closes its whole connection.
const channels = new Map<RTCDataChannel, () => void>()
const listeners = new Set<() => void>()
let latest: TakenSnapshot | undefined
let resend: ReturnType<typeof setInterval> | undefined

const changed = () => { for (const listener of listeners) listener() }
const send = (channel: RTCDataChannel) => {
  if (!latest || channel.readyState !== 'open') return
  try { channel.send(message(latest, Date.now())) } catch { /* a closing channel; its close event removes it */ }
}

export const shareSnapshot = (taken: TakenSnapshot) => {
  latest = taken
  for (const channel of channels.keys()) send(channel)
}

// A tab going away closes its connections on the way, so the other screens hear it at once rather
// than when their silence runs out.
let leaving = false
export const addViewer = (channel: RTCDataChannel, close: () => void) => {
  if (!leaving && typeof window !== 'undefined') { leaving = true; window.addEventListener('pagehide', () => disconnectViewers()) }
  channels.set(channel, close)
  channel.addEventListener('close', () => {
    channels.get(channel)?.()
    channels.delete(channel)
    if (channels.size === 0 && resend) { clearInterval(resend); resend = undefined }
    changed()
  })
  send(channel)
  // A snapshot every few seconds as well as on each change keeps a countdown in step and a
  // reconnected screen current.
  resend ??= setInterval(() => { for (const each of channels.keys()) send(each) }, 5000)
  changed()
}

export const viewerCount = () => channels.size

export const disconnectViewers = () => {
  for (const close of [...channels.values()]) close()
}

export const subscribeViewers = (listener: () => void) => {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
