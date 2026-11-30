// A direct connection between the Storyteller's board and a players' view on another device on
// the same network, made with the browser's WebRTC and no server: no address is asked of any
// outside host, so the connection works with the network cut off from the internet. The two sides
// swap the codes in `pairing.ts`, screen to camera, and the board then sends snapshots down one
// data channel. The channel is encrypted with the keys whose fingerprints the codes carried.
import { codeFrom, descriptionFrom, readCode } from './pairing'

export interface Link {
  readonly code: string // what this side shows the other
  readonly channel: Promise<RTCDataChannel> // settles once the other side has answered and the channel is open
  readonly closed: Promise<void> // settles when the connection ends, from either side or by a lost network
  readonly close: () => void
}

// Closed here, failed for good, or the other side gone.
const ended = (connection: RTCPeerConnection) => new Promise<void>(resolve => {
  const check = () => { if (['closed', 'failed'].includes(connection.connectionState)) resolve() }
  connection.addEventListener('connectionstatechange', check)
})

// Every local address the browser finds, so one code holds them all. A browser that finds none
// in this time gives the code what it has.
const gathered = (connection: RTCPeerConnection) => new Promise<void>(resolve => {
  if (connection.iceGatheringState === 'complete') { resolve(); return }
  const done = () => { if (connection.iceGatheringState === 'complete') resolve() }
  connection.addEventListener('icegatheringstatechange', done)
  setTimeout(resolve, 3000)
})

const opened = (channel: RTCDataChannel) => new Promise<RTCDataChannel>((resolve, reject) => {
  if (channel.readyState === 'open') { resolve(channel); return }
  channel.addEventListener('open', () => resolve(channel), { once: true })
  channel.addEventListener('close', () => reject(new Error('closed')), { once: true })
})

// No ICE servers: a STUN or TURN server would be a request to another site, and on one network
// the devices' own addresses are enough.
const connect = () => new RTCPeerConnection({ iceServers: [] })

export const canConnect = typeof RTCPeerConnection === 'function'

// The players' view starts: it shows its code first, and finishes once the board's code is read.
export const startWatching = async (): Promise<Link & { readonly answer: (code: string) => Promise<void> }> => {
  const connection = connect()
  const channel = connection.createDataChannel('players', { ordered: true })
  await connection.setLocalDescription(await connection.createOffer())
  await gathered(connection)
  const code = codeFrom('offer', connection.localDescription?.sdp ?? '')
  const closed = ended(connection)
  return {
    code,
    channel: opened(channel),
    closed,
    answer: async (text: string) => {
      const answer = readCode(text)
      if (answer?.kind !== 'answer') throw new Error('not an answer')
      await connection.setRemoteDescription({ type: 'answer', sdp: descriptionFrom(answer) })
    },
    // A connection closed from this side reports no state change, so it settles here.
    close: () => { connection.close(); connection.dispatchEvent(new Event('connectionstatechange')) },
  }
}

// The board answers the code a players' view showed it.
export const answerWatcher = async (text: string): Promise<Link> => {
  const offer = readCode(text)
  if (offer?.kind !== 'offer') throw new Error('not an offer')
  const connection = connect()
  const channel = new Promise<RTCDataChannel>((resolve, reject) => {
    connection.addEventListener('datachannel', event => { opened(event.channel).then(resolve, reject) }, { once: true })
  })
  await connection.setRemoteDescription({ type: 'offer', sdp: descriptionFrom(offer) })
  await connection.setLocalDescription(await connection.createAnswer())
  await gathered(connection)
  return { code: codeFrom('answer', connection.localDescription?.sdp ?? ''), channel, closed: ended(connection),
    close: () => { connection.close(); connection.dispatchEvent(new Event('connectionstatechange')) } }
}
