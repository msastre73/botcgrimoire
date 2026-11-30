import { StyleSheet, Text, View } from 'react-native'

import { tokenArt } from '../content/generated/art'
import { font, palette } from './theme'
import { TokenDisc } from './TokenDisc'

// A player's name on a token of its own: the parchment disc washed in brass, so it belongs to no
// team, with the name across its middle. It shows a player, not a character, so it has no art.
export const NameToken = ({ name, size }: { readonly name: string; readonly size: number }) => {
  const disc = tokenArt.character_bg
  // Long names step down rather than spill: the middle holds about ten capitals a line.
  const fontSize = size * (name.length > 20 ? 0.11 : name.length > 10 ? 0.14 : 0.18)
  return (
    <TokenDisc size={size}>
      {disc !== undefined ? <img src={disc.uri} alt="" draggable={false} decoding="sync" width={size} height={size} style={{ display: 'block', width: '100%', height: '100%', objectFit: 'cover' }} /> : null}
      <View style={[StyleSheet.absoluteFill, { backgroundColor: palette.accent, opacity: 0.55 }]} />
      <View style={[StyleSheet.absoluteFill, styles.centre, { padding: size * 0.16 }]}>
        <Text numberOfLines={3} style={{ fontFamily: font.display.semibold, fontSize, lineHeight: fontSize * 1.1, color: palette.ink, textAlign: 'center' }}>
          {name.toUpperCase()}
        </Text>
      </View>
    </TokenDisc>
  )
}

const styles = StyleSheet.create({
  centre: { alignItems: 'center', justifyContent: 'center' },
})
