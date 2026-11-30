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

// A players' window on this device says every few seconds which game it shows, so the board knows
// the table is watching and offers the reveal. A window that stops saying so has closed.
const windowChannel = 'botcgrimoire-players'
const beat = 2000
const windowsSeen = new Map<string, number>() // game id to the last time a window said so

export const announceWindow = (game: string): (() => void) => {
  if (typeof BroadcastChannel === 'undefined') return () => {}
  const channel = new BroadcastChannel(windowChannel)
  const say = () => channel.postMessage({ watching: game })
  say()
  const timer = setInterval(say, beat)
  return () => { clearInterval(timer); channel.close() }
}

let listening = false
const listen = () => {
  if (listening || typeof BroadcastChannel === 'undefined') return
  listening = true
  const channel = new BroadcastChannel(windowChannel)
  channel.onmessage = (event: MessageEvent<{ readonly watching?: unknown }>) => {
    if (typeof event.data?.watching !== 'string') return
    const fresh = !watchedHere(event.data.watching)
    windowsSeen.set(event.data.watching, Date.now())
    if (fresh) changed()
  }
  // A window that has gone quiet is let go.
  setInterval(() => {
    let gone = false
    for (const [game, at] of windowsSeen) if (Date.now() - at > 3 * beat) { windowsSeen.delete(game); gone = true }
    if (gone) changed()
  }, beat)
}

const watchedHere = (game: string) => Date.now() - (windowsSeen.get(game) ?? 0) <= 3 * beat

// Whether a players' view shows this game: a window on this device or a screen on the network.
export const isWatched = (game: string): boolean => { listen(); return channels.size > 0 || watchedHere(game) }
