import { codeFrom, descriptionFrom, readCode } from './pairing'

// An offer as Chromium writes it for one data channel, with an mDNS host candidate.
const offer = [
  'v=0', 'o=- 8328105000411826643 2 IN IP4 127.0.0.1', 's=-', 't=0 0', 'a=group:BUNDLE 0', 'a=extmap-allow-mixed', 'a=msid-semantic: WMS',
  'm=application 9 UDP/DTLS/SCTP webrtc-datachannel', 'c=IN IP4 0.0.0.0',
  'a=candidate:439521652 1 udp 2113937151 12afed34-4de4-4720-8254-a800df3a7ccf.local 56967 typ host generation 0 network-cost 999',
  'a=candidate:2 1 udp 2113939711 fe80::1 50000 typ host generation 0',
  'a=candidate:3 1 tcp 1518280447 192.168.1.4 9 typ host tcptype active',
  'a=ice-ufrag:Acna', 'a=ice-pwd:IDRHHQ0kFBMzWLotdQ6ZCQLN', 'a=ice-options:trickle',
  'a=fingerprint:sha-256 BF:13:3F:E5:EC:FD:BE:27:D5:05:C7:DF:3F:BB:7B:FD:96:87:F8:7C:FB:51:28:43:E3:2B:11:D8:ED:7F:A2:F0',
  'a=setup:actpass', 'a=mid:0', 'a=sctp-port:5000', 'a=max-message-size:262144', '',
].join('\r\n')

describe('pairing codes', () => {
  test('carry the password, fingerprint and local UDP addresses, short enough for a webcam to read', () => {
    const code = codeFrom('offer', offer)
    expect(code.length).toBeLessThan(200)
    expect(readCode(code)).toEqual({
      kind: 'offer', ufrag: 'Acna', pwd: 'IDRHHQ0kFBMzWLotdQ6ZCQLN', setup: 'actpass',
      fingerprint: 'BF:13:3F:E5:EC:FD:BE:27:D5:05:C7:DF:3F:BB:7B:FD:96:87:F8:7C:FB:51:28:43:E3:2B:11:D8:ED:7F:A2:F0',
      candidates: [{ address: '12afed34-4de4-4720-8254-a800df3a7ccf.local', port: 56967 }, { address: 'fe80::1', port: 50000 }],
    })
  })

  test('write the description back with every part the code carried', () => {
    const sdp = descriptionFrom(readCode(codeFrom('answer', offer.replace('a=setup:actpass', 'a=setup:active')))!)
    for (const line of ['a=ice-ufrag:Acna', 'a=ice-pwd:IDRHHQ0kFBMzWLotdQ6ZCQLN', 'a=setup:active', 'm=application 9 UDP/DTLS/SCTP webrtc-datachannel',
      'a=fingerprint:sha-256 BF:13:3F:E5:EC:FD:BE:27:D5:05:C7:DF:3F:BB:7B:FD:96:87:F8:7C:FB:51:28:43:E3:2B:11:D8:ED:7F:A2:F0',
      'a=candidate:1 1 udp 2113937151 12afed34-4de4-4720-8254-a800df3a7ccf.local 56967 typ host']) expect(sdp).toContain(line)
  })

  test('refuse anything else a camera might read', () => {
    for (const text of ['https://botcgrimoire.com/scripts#script=x', 'botc1 o a u p short a~1', 'botc1 x a u p AAAA a~1', '']) expect(readCode(text)).toBeUndefined()
    expect(() => codeFrom('offer', 'v=0')).toThrow()
  })
})
