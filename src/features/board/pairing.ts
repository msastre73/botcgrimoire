// The codes that pair a players' view on another device with the Storyteller's board, over the
// local network and without a server. Each side's connection description is too long for a QR
// code a webcam reads off a screen, so a code carries only what the other side cannot know: the
// connection's password, its encryption fingerprint and the local addresses to try. The rest of
// the description is the same on every device and is written back around those parts. The
// fingerprint is what keeps a third device out: a code passes from screen to camera, never over
// the network, so the only device that can finish the connection is the one that showed it.
const prefix = 'botc1'
const setups = { a: 'actpass', c: 'active', p: 'passive' } as const
type SetupKey = keyof typeof setups

export interface PairingCode {
  readonly kind: 'offer' | 'answer'
  readonly ufrag: string
  readonly pwd: string
  readonly fingerprint: string // sha-256, as colon-separated hex
  readonly setup: (typeof setups)[SetupKey]
  readonly candidates: readonly { readonly address: string; readonly port: number }[]
}

const base64url = (bytes: Uint8Array): string => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unbase64url = (text: string): Uint8Array => Uint8Array.from(atob(text.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

// The parts of a description that the code carries. Only host candidates over UDP: with no
// server to ask, those are the only addresses a browser finds, and the same network is the point.
export const codeFrom = (kind: PairingCode['kind'], sdp: string): string => {
  const line = (name: string) => sdp.match(new RegExp(`^a=${name}:(.+)$`, 'm'))?.[1]?.trim()
  const ufrag = line('ice-ufrag')
  const pwd = line('ice-pwd')
  const fingerprint = line('fingerprint')?.match(/^sha-256 ([0-9A-F:]+)$/i)?.[1]
  const setup = line('setup')
  const setupKey = (Object.keys(setups) as SetupKey[]).find(key => setups[key] === setup)
  if (!ufrag || !pwd || !fingerprint || !setupKey || /\s/.test(ufrag + pwd)) throw new Error('unexpected description')
  const candidates = [...sdp.matchAll(/^a=candidate:\S+ 1 udp \d+ (\S+) (\d+) typ host/gim)].map(m => `${m[1]}~${m[2]}`)
  if (candidates.length === 0) throw new Error('no local address')
  const hash = Uint8Array.from(fingerprint.split(':').map(pair => parseInt(pair, 16)))
  return [prefix, kind === 'offer' ? 'o' : 'r', setupKey, ufrag, pwd, base64url(hash), candidates.join(',')].join(' ')
}

export const readCode = (text: string): PairingCode | undefined => {
  const parts = text.trim().split(' ')
  if (parts.length !== 7 || parts[0] !== prefix) return undefined
  const [, kind, setupKey, ufrag, pwd, hash, list] = parts as [string, string, string, string, string, string, string]
  if ((kind !== 'o' && kind !== 'r') || !(setupKey in setups) || !ufrag || !pwd) return undefined
  let bytes: Uint8Array
  try { bytes = unbase64url(hash) } catch { return undefined }
  if (bytes.length !== 32) return undefined
  const candidates = list.split(',').map(entry => {
    const at = entry.lastIndexOf('~')
    const port = Number(entry.slice(at + 1))
    return { address: entry.slice(0, at), port }
  }).filter(c => c.address !== '' && /^[0-9a-z.:-]+$/i.test(c.address) && Number.isInteger(c.port) && c.port > 0 && c.port < 65536)
  if (candidates.length === 0) return undefined
  return {
    kind: kind === 'o' ? 'offer' : 'answer',
    ufrag, pwd,
    fingerprint: [...bytes].map(b => b.toString(16).toUpperCase().padStart(2, '0')).join(':'),
    setup: setups[setupKey as SetupKey],
    candidates,
  }
}

// The whole description again, for a data channel and nothing else.
export const descriptionFrom = (code: PairingCode): string => [
  'v=0',
  `o=- ${Date.now()} 2 IN IP4 127.0.0.1`,
  's=-',
  't=0 0',
  'a=group:BUNDLE 0',
  'a=msid-semantic: WMS',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
  'c=IN IP4 0.0.0.0',
  ...code.candidates.map((c, i) => `a=candidate:${i + 1} 1 udp ${2113937151 - i} ${c.address} ${c.port} typ host`),
  `a=ice-ufrag:${code.ufrag}`,
  `a=ice-pwd:${code.pwd}`,
  `a=fingerprint:sha-256 ${code.fingerprint}`,
  `a=setup:${code.setup}`,
  'a=mid:0',
  'a=sctp-port:5000',
  'a=max-message-size:262144',
  '',
].join('\r\n')
