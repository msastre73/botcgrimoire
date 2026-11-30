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

// Each step and state change goes to the console, so a pairing that fails on a real network can be
// read from the browser's developer tools. The codes' passwords stay out of it.
const log = (side: string, ...parts: unknown[]) => console.info(`[botc ${side}]`, ...parts)

const watch = (side: string, connection: RTCPeerConnection) => {
  const states = () => log(side, 'state', { connection: connection.connectionState, ice: connection.iceConnectionState,
    gathering: connection.iceGatheringState, signaling: connection.signalingState })
  for (const event of ['connectionstatechange', 'iceconnectionstatechange', 'icegatheringstatechange', 'signalingstatechange']) connection.addEventListener(event, states)
  connection.addEventListener('icecandidate', event => log(side, 'local candidate', event.candidate?.candidate ?? 'gathering done'))
  connection.addEventListener('icecandidateerror', event => {
    const e = event as RTCPeerConnectionIceErrorEvent
    log(side, 'candidate error', { address: e.address, port: e.port, url: e.url, code: e.errorCode, text: e.errorText })
  })
  // Which pair of addresses carried the connection, once it is up.
  connection.addEventListener('connectionstatechange', () => {
    if (connection.connectionState !== 'connected') return
    void connection.getStats().then(stats => {
      stats.forEach(report => {
        if (report.type !== 'candidate-pair' || !report.nominated) return
        const local = stats.get(report.localCandidateId)
        const remote = stats.get(report.remoteCandidateId)
        log(side, 'connected through', { local: `${local?.address}:${local?.port} ${local?.candidateType}`, remote: `${remote?.address}:${remote?.port} ${remote?.candidateType}` })
      })
    })
  })
}

const where = (code: string) => readCode(code)?.candidates.map(c => `${c.address}:${c.port}`)

// No ICE servers: a STUN or TURN server would be a request to another site, and on one network
// the devices' own addresses are enough.
const connect = (side: string) => {
  const connection = new RTCPeerConnection({ iceServers: [] })
  watch(side, connection)
  return connection
}

export const canConnect = typeof RTCPeerConnection === 'function'

// The players' view starts: it shows its code first, and finishes once the board's code is read.
export const startWatching = async (): Promise<Link & { readonly answer: (code: string) => Promise<void> }> => {
  const connection = connect('screen')
  const channel = connection.createDataChannel('players', { ordered: true })
  channel.addEventListener('open', () => log('screen', 'channel open'))
  channel.addEventListener('close', () => log('screen', 'channel closed'))
  await connection.setLocalDescription(await connection.createOffer())
  await gathered(connection)
  const code = codeFrom('offer', connection.localDescription?.sdp ?? '')
  log('screen', 'showing code with addresses', where(code))
  const closed = ended(connection)
  return {
    code,
    channel: opened(channel),
    closed,
    answer: async (text: string) => {
      const answer = readCode(text)
      log('screen', 'read the board code', answer ? { kind: answer.kind, addresses: where(text) } : 'not a pairing code', { signaling: connection.signalingState })
      if (answer?.kind !== 'answer') throw new Error('not an answer')
      // The same code read twice, as a camera may, is already answered.
      if (connection.signalingState === 'stable') { log('screen', 'already answered, ignoring'); return }
      try {
        await connection.setRemoteDescription({ type: 'answer', sdp: descriptionFrom(answer) })
        log('screen', 'answer accepted, connecting')
      } catch (error) {
        log('screen', 'answer refused', error)
        throw error
      }
    },
    // A connection closed from this side reports no state change, so it settles here.
    close: () => { connection.close(); connection.dispatchEvent(new Event('connectionstatechange')) },
  }
}

// The board answers the code a players' view showed it.
export const answerWatcher = async (text: string): Promise<Link> => {
  const offer = readCode(text)
  log('board', 'read the screen code', offer ? { kind: offer.kind, addresses: where(text) } : 'not a pairing code')
  if (offer?.kind !== 'offer') throw new Error('not an offer')
  const connection = connect('board')
  const channel = new Promise<RTCDataChannel>((resolve, reject) => {
    connection.addEventListener('datachannel', event => {
      log('board', 'channel arrived')
      event.channel.addEventListener('close', () => log('board', 'channel closed'))
      opened(event.channel).then(open => { log('board', 'channel open'); resolve(open) }, reject)
    }, { once: true })
  })
  try {
    await connection.setRemoteDescription({ type: 'offer', sdp: descriptionFrom(offer) })
    await connection.setLocalDescription(await connection.createAnswer())
  } catch (error) {
    log('board', 'offer refused', error)
    throw error
  }
  await gathered(connection)
  const code = codeFrom('answer', connection.localDescription?.sdp ?? '')
  log('board', 'showing answer with addresses', where(code))
  return { code, channel, closed: ended(connection),
    close: () => { connection.close(); connection.dispatchEvent(new Event('connectionstatechange')) } }
}
