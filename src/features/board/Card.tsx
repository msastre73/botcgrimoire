// The card turned to a player, made in three steps. The menu offers what a night asks for most:
// a short answer goes straight to the card, anything else into the editor already written. The
// editor shows the card's three parts, its text, its tokens and the players it names, beside the
// keys for the part being changed. The viewer is the card as the player reads it: large words on
// felt and the tokens as one block sized to the window, with the players named under them.
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode, RefObject } from 'react'
import { Animated, Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import type { CardSpec, PrintedCharacter, PrintedPlayer, WrittenCard } from '../../ui/BoardInteraction'
import { Button, IconButton, focusStyle, isFocused } from '../../ui/Button'
import { usePhone } from '../../ui/breakpoint'
import { Field } from '../../ui/Field'
import { useFocusVisible } from '../../ui/focus'
import { durationFor, useReducedMotion } from '../../ui/motion'
import { NameToken } from '../../ui/NameToken'
import { PaperTexture } from '../../ui/PaperTexture'
import { border, card, font, gutter, hairline, motion, palette, radius, space, tabular, tokenSize, touch, type } from '../../ui/theme'
import type { Size } from '../../ui/theme'
import { Token } from '../../ui/Token'
import type { TokenKey, TokenKeyGroup } from '../../ui/TokenKeys'
import { TokenKeys } from '../../ui/TokenKeys'
import { useLayoutViewport, useViewport } from '../../ui/Viewport'
import { captionExtra, cardTokens } from './cardLayout'
import { wholeWords } from './textWidth'

// The longest words a card takes: more would not read across a table.
const noteLength = 250

export interface CardLabels {
  readonly close: string // leaves the menu: nothing was shown
  readonly back: string
  readonly done: string // leaves the viewer: the card was shown
  readonly show: string // from the editor to the viewer
  readonly placeholder: string // the blank card's first line, and the text before any is written
  readonly message: string // the text's field
  readonly text: string // the three parts of a card
  readonly tokens: string
  readonly players: string
  readonly playerNames: string // the players' names among the token keys
  readonly editText: string
  readonly editTokens: string
  readonly addToken: string
  readonly editPlayers: string
  readonly addPlayer: string
  readonly choosePlayer: string // over the list This player is starts from
}

// A player the card can name: the token the list shows beside them, and the tokens This player
// is starts from, which on a disguised seat is none.
export interface CardSeat {
  readonly id: string
  readonly name: string
  readonly token?: string
  readonly start: readonly PrintedCharacter[]
}

// One line the menu offers. Picking it writes the card, which can still be changed.
export interface CardPreset {
  readonly label: string // the line as read: a phrase in sentence case, or a script card's words
  readonly official: boolean
  readonly note: WrittenCard
  readonly shown?: boolean // a short answer: straight to the viewer
  readonly part?: Part // the part of the editor it opens on; the tokens when omitted
  readonly adds?: boolean // its part opens to add, as a phrase waiting for its token does
  readonly names?: boolean // the players' names lead the token keys
  readonly choose?: boolean // This player is: the players come first, to write it from one
  readonly instead?: () => void // done in place of writing, where the card is not the place to fill it
}

type Part = 'text' | 'tokens' | 'players'
type Stage = 'menu' | 'choose' | 'editor' | 'viewer'

interface Written {
  readonly words: string
  readonly characters: readonly PrintedCharacter[]
  readonly tint?: 'good' | 'evil'
  readonly names: readonly PrintedPlayer[]
  readonly players: readonly PrintedPlayer[]
}
const written = (c: WrittenCard): Written => ({
  words: c.words.slice(0, noteLength), characters: c.characters, ...(c.tint ? { tint: c.tint } : {}), names: c.names ?? [], players: c.players ?? [],
})
const blank: Written = { words: '', characters: [], names: [], players: [] }
const isBlank = (c: Written) => c.words.trim() === '' && c.characters.length === 0 && c.names.length === 0 && c.players.length === 0

export interface CardProps {
  readonly spec: CardSpec // what the card comes up with
  readonly keys: readonly TokenKeyGroup[]
  readonly answers: readonly (readonly CardPreset[])[] // short answers a tap writes, a row each
  readonly presets: readonly CardPreset[]
  readonly seats: readonly CardSeat[] // the players a card can name
  readonly onDismiss: () => void // the viewer's tick: the card was shown
  readonly onCancel: () => void // the menu's cross: nothing was shown
  readonly onChange?: (card: WrittenCard) => void // what the card shows, as it changes
  readonly escapeRef: RefObject<(() => void) | null> // what Escape does: the corner's first control
  readonly labels: CardLabels
}

export const Card = ({ spec, keys, answers, presets, seats, onDismiss, onCancel, onChange, escapeRef, labels }: CardProps) => {
  const insets = useSafeAreaInsets()
  const phone = usePhone()
  const viewport = useViewport()
  // The page, not the view above the device's keyboard, which React Native Web's window follows.
  const layout = useLayoutViewport()
  const dims = useWindowDimensions()
  const page = layout.width > 0 ? layout : dims

  const [note, setNote] = useState<Written>(() => written(spec))
  const [stage, setStage] = useState<Stage>(spec.stage ?? (isBlank(written(spec)) ? 'menu' : 'editor'))
  const [part, setPart] = useState<Part>('tokens')
  // Editing changes what is there; adding puts one more beside it.
  const [adding, setAdding] = useState(false)
  const [namesFirst, setNamesFirst] = useState(false)
  const [choosing, setChoosing] = useState<CardPreset>()
  const report = useRef(onChange)
  useEffect(() => { report.current = onChange })
  useEffect(() => {
    report.current?.({ words: note.words, characters: note.characters, ...(note.tint ? { tint: note.tint } : {}), names: note.names, players: note.players })
  }, [note])

  const edit = (next: Part, add: boolean) => {
    setPart(next)
    setAdding(add)
  }
  const pick = (preset: CardPreset) => {
    if (preset.instead) {
      preset.instead()
      return
    }
    if (preset.choose) {
      setChoosing(preset)
      setStage('choose')
      return
    }
    setNote(written(preset.note))
    if (preset.shown) {
      setStage('viewer')
      return
    }
    edit(preset.part ?? 'tokens', !!preset.adds)
    setNamesFirst(!!preset.names)
    setStage('editor')
  }
  // This player is starts from the chosen player's safe tokens, and with none the keys wait for
  // the Storyteller to choose one.
  const chosen = (seat: CardSeat) => {
    if (!choosing) return
    setNote({ ...written(choosing.note), characters: seat.start, players: [{ id: seat.id, name: seat.name }] })
    edit('tokens', seat.start.length === 0)
    setNamesFirst(false)
    setStage('editor')
  }

  // A tap while editing changes the one token or player there; with more there, or while adding,
  // it takes that one, or gives it back.
  const toggle = <T extends { readonly id: string }>(list: readonly T[], item: T, single: boolean): readonly T[] => {
    const has = list.some((x) => x.id === item.id)
    if (single) return has ? [] : [item]
    return has ? list.filter((x) => x.id !== item.id) : [...list, item]
  }
  const singleToken = !adding && note.characters.length + note.names.length <= 1
  const tapCharacter = (key: TokenKey) => setNote((now) => ({
    ...now, characters: toggle(now.characters, { id: key.id, name: key.name }, singleToken), names: singleToken ? [] : now.names,
  }))
  const tapName = (player: PrintedPlayer) => setNote((now) => ({
    ...now, names: toggle(now.names, player, singleToken), characters: singleToken ? [] : now.characters,
  }))
  const tapPlayer = (player: PrintedPlayer) => setNote((now) => ({
    ...now, players: toggle(now.players, player, !adding && now.players.length <= 1),
  }))

  const back: () => void = stage === 'menu' ? onCancel
    : stage === 'choose' ? () => setStage('menu')
      : stage === 'editor' ? () => { setNote(blank); setStage('menu') }
        : () => setStage('editor')
  useLayoutEffect(() => { escapeRef.current = back })

  const characterKeys = <div data-keys style={{ display: 'contents' }}><TokenKeys groups={keys} chosen={note.characters.map((c) => c.id)} onPress={tapCharacter} /></div>

  // The page follows the visible viewport, so with the device's keyboard up the editor stays above it.
  const frame = viewport.width > 0
    ? { position: 'absolute', top: viewport.top, left: viewport.left, width: viewport.width, height: viewport.height } as const
    : { position: 'relative', flex: 1 } as const
  const side = page.width > page.height
  return (
    <div style={{ flex: 1, position: 'relative', backgroundColor: palette.felt }}>
      {/* A long press on a phone would start a drag of the art. */}
      <div onDragStart={(event) => event.preventDefault()} style={{ ...frame, display: 'flex', flexDirection: 'column', minHeight: 0, backgroundColor: palette.felt }}>
        <View style={[styles.root, { paddingTop: insets.top, paddingBottom: stage === 'editor' && !side ? 0 : insets.bottom }]}>
          {/* First in the card, so the focus lands here as it comes up. */}
          <View style={[styles.corner, { top: insets.top + space.md, left: space.md }]}>
            {stage === 'menu' ? <IconButton icon="close" label={labels.close} onPress={back} />
              : <IconButton icon="back" label={labels.back} onPress={back} />}
            {stage === 'editor' ? <Button label={labels.show} icon="show" variant="primary" disabled={isBlank(note)} onPress={() => setStage('viewer')} /> : null}
            {stage === 'viewer' ? <IconButton icon="check" label={labels.done} onPress={onDismiss} /> : null}
          </View>
          {stage === 'menu' ? (
            <ScrollView contentContainerStyle={styles.content}>
              <Menu placeholder={labels.placeholder} answers={answers} presets={presets} onPick={pick}
                onWrite={() => { setNote(blank); edit('text', false); setNamesFirst(false); setStage('editor') }} />
            </ScrollView>
          ) : stage === 'choose' ? (
            <ScrollView contentContainerStyle={styles.content}>
              <Players title={labels.choosePlayer} seats={seats} chosen={[]} surface="felt" onPick={chosen} />
            </ScrollView>
          ) : stage === 'viewer' ? (
            <Viewer note={note} phone={phone} page={page} />
          ) : (
            <View style={[styles.editor, { flexDirection: side ? 'row' : 'column' }]}>
              <ScrollView style={styles.preview} contentContainerStyle={[styles.previewContent, { paddingHorizontal: phone ? gutter.phone : gutter.tablet }]}>
                <Preview note={note} part={part} labels={labels} size={phone ? 56 : 80} onEdit={edit} />
              </ScrollView>
              <View style={[styles.paper, side ? { width: Math.min(card.keys.sideMaximum, page.width * card.keys.sideShare), borderTopWidth: 0, borderRightWidth: 0, borderTopLeftRadius: 0, borderTopRightRadius: 0 }
                : { maxHeight: page.height * card.keys.heightShare }, { backgroundColor: palette.parchment, borderColor: palette.accent }]}>
                <PaperTexture />
                <ScrollView contentContainerStyle={[styles.keys, { paddingBottom: insets.bottom + space.lg, paddingTop: (side ? insets.top : 0) + space.lg }]}>
                  {part === 'text' ? (
                    <Field label={labels.message} value={note.words} onChange={(words) => setNote((now) => ({ ...now, words }))} multiline lines={3} maxLength={noteLength} autoFocus />
                  ) : part === 'players' ? (
                    <Players seats={seats} chosen={note.players.map((p) => p.id)} surface="paper" onPick={(seat) => tapPlayer({ id: seat.id, name: seat.name })} />
                  ) : (
                    <View style={styles.tokenKeys}>
                      {namesFirst ? null : characterKeys}
                      <TokenKeys groups={[{ key: 'players', label: labels.playerNames, color: palette.ink, keys: seats.map((s) => ({ id: s.id, name: s.name })) }]}
                        chosen={note.names.map((n) => n.id)} onPress={tapName}
                        render={(key, size, press) => <NameKey name={key.name} size={size} on={note.names.some((n) => n.id === key.id)} onPress={press} />} />
                      {namesFirst ? characterKeys : null}
                    </View>
                  )}
                </ScrollView>
              </View>
            </View>
          )}
        </View>
      </div>
    </div>
  )
}

// What the blank card offers: the line to write anything, the short answers, a row of keys each,
// then one line each for the cards about a player, the official phrases, and the script's own
// cards, each behind its character's token.
const Menu = ({ placeholder, answers, presets, onPick, onWrite }: {
  readonly placeholder: string; readonly answers: readonly (readonly CardPreset[])[]; readonly presets: readonly CardPreset[]
  readonly onPick: (preset: CardPreset) => void; readonly onWrite: () => void
}) => {
  const focusVisible = useFocusVisible()
  return (
    <View style={styles.offers}>
      <Pressable accessibilityRole="button" accessibilityLabel={placeholder} onPress={onWrite}
        style={(state) => [styles.write, focusStyle(palette, isFocused(state) && focusVisible)]}>
        <Text style={[type.display.hero, styles.centred, { color: palette.muted }]}>{placeholder}</Text>
      </Pressable>
      {answers.map((row, at) => (
        <View key={at} style={styles.answers}>
          {row.map((answer) => (
            <Preset key={answer.label} label={answer.label} short onPress={() => onPick(answer)}>
              <Text numberOfLines={1} style={[type.text.strong, tabular, { color: palette.text }]}>{answer.label}</Text>
            </Preset>
          ))}
        </View>
      ))}
      {presets.map((preset) => {
        const tokens = preset.official ? [] : preset.note.characters
        return (
          <Preset key={`${preset.label}/${tokens.map((c) => c.id).join()}`} label={[preset.label, ...tokens.map((c) => c.name)].join(', ')} onPress={() => onPick(preset)}>
            {tokens.map((c, i) => <Token key={`${c.id}-${i}`} character={c.id} size={tokenSize.corner} />)}
            <Text numberOfLines={1} style={[preset.official ? type.text.strong : type.text.body, styles.presetWords, { color: palette.text }]}>{preset.label}</Text>
          </Preset>
        )
      })}
    </View>
  )
}

// The card's three parts, each with what changes it. A part with nothing in it is one large add;
// with something, a pencil changes it and the tokens and players have a smaller add beside it.
// The part the keys are for is edged in brass.
const Preview = ({ note, part, labels, size, onEdit }: {
  readonly note: Written; readonly part: Part; readonly labels: CardLabels; readonly size: number
  readonly onEdit: (part: Part, adding: boolean) => void
}) => {
  const tokens = note.characters.length + note.names.length
  return (
    <View style={styles.parts}>
      <Section title={labels.text} active={part === 'text'} editLabel={labels.editText} onEdit={() => onEdit('text', false)}>
        <Text style={[type.display.title, styles.centred, { color: note.words ? palette.text : palette.muted }]}>{note.words || labels.placeholder}</Text>
      </Section>
      <Section title={labels.tokens} active={part === 'tokens'} editLabel={labels.editTokens} addLabel={labels.addToken}
        empty={tokens === 0} onEdit={() => onEdit('tokens', false)} onAdd={() => onEdit('tokens', true)}>
        <View style={styles.row}>
          {note.characters.map((c, i) => <Token key={`${c.id}-${i}`} character={c.id} name={c.name} size={size} markers={false} {...(note.tint ? { alignment: note.tint } : {})} />)}
          {note.names.map((n) => <NameToken key={n.id} name={n.name} size={size} />)}
        </View>
      </Section>
      <Section title={labels.players} active={part === 'players'} editLabel={labels.editPlayers} addLabel={labels.addPlayer}
        empty={note.players.length === 0} onEdit={() => onEdit('players', false)} onAdd={() => onEdit('players', true)}>
        <Text style={[type.display.title, styles.centred, { color: palette.text }]}>{note.players.map((p) => p.name).join(', ')}</Text>
      </Section>
    </View>
  )
}

const Section = ({ title, active, empty = false, editLabel, addLabel, onEdit, onAdd, children }: {
  readonly title: string; readonly active: boolean; readonly empty?: boolean; readonly editLabel: string; readonly addLabel?: string
  readonly onEdit: () => void; readonly onAdd?: () => void; readonly children: ReactNode
}) => (
  <View role="group" aria-label={title} style={[styles.section, { borderColor: active ? palette.accent : palette.feltRaised }]}>
    <Text style={[type.text.label, styles.sectionTitle, { color: palette.muted }]}>{title}</Text>
    {empty && onAdd && addLabel ? (
      <View style={styles.centre}><Token size={tokenSize.chip} add onPress={onAdd} accessibilityLabel={addLabel} /></View>
    ) : (
      <View style={styles.sectionBody}>
        <View style={styles.sectionContent}>{children}</View>
        <View style={styles.tools}>
          <IconButton icon="edit" label={editLabel} onPress={onEdit} />
          {onAdd && addLabel ? <IconButton icon="add" label={addLabel} onPress={onAdd} /> : null}
        </View>
      </View>
    )}
  </View>
)

// A player's name among the token keys, ringed once it is on the card.
const NameKey = ({ name, size, on, onPress }: { readonly name: string; readonly size: number; readonly on: boolean; readonly onPress: () => void }) => {
  const focusVisible = useFocusVisible()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={name} aria-pressed={on} onPress={onPress}
      style={(state) => [{ borderRadius: size / 2, borderWidth: border, borderColor: on ? palette.accent : 'transparent', padding: 2 },
        focusStyle(palette, isFocused(state) && focusVisible, 'paper'), { opacity: state.pressed ? motion.pressedOpacity : 1 }]}>
      <NameToken name={name} size={size - 8} />
    </Pressable>
  )
}

// The players a card can name, each behind the token on their seat, which only the Storyteller
// sees here.
const Players = ({ title, seats, chosen, surface, onPick }: {
  readonly title?: string; readonly seats: readonly CardSeat[]; readonly chosen: readonly string[]; readonly surface: 'felt' | 'paper'
  readonly onPick: (seat: CardSeat) => void
}) => {
  const ink = surface === 'felt' ? palette.text : palette.ink
  return (
    <View style={styles.offers} role="list" aria-label={title}>
      {title ? <Text style={[type.display.title, styles.centred, { color: ink }]}>{title}</Text> : null}
      {seats.map((seat) => (
        <Preset key={seat.id} label={seat.name} selected={chosen.includes(seat.id)} surface={surface} onPress={() => onPick(seat)}>
          {seat.token ? <Token character={seat.token} size={tokenSize.corner} /> : <Token size={tokenSize.corner} />}
          <Text numberOfLines={1} style={[type.text.strong, styles.presetWords, { color: ink }]}>{seat.name}</Text>
        </Preset>
      ))}
    </View>
  )
}

const Preset = ({ label, short = false, selected, surface = 'felt', onPress, children }: {
  readonly label: string; readonly short?: boolean; readonly selected?: boolean; readonly surface?: 'felt' | 'paper'
  readonly onPress: () => void; readonly children: ReactNode
}) => {
  const focusVisible = useFocusVisible()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} {...(selected !== undefined ? { 'aria-pressed': selected } : {})}
      style={(state) => [short ? styles.answer : styles.preset,
        surface === 'felt' ? { backgroundColor: palette.feltRaised } : { borderWidth: hairline, borderColor: palette.parchmentShade },
        selected ? { borderWidth: border, borderColor: palette.accent } : null,
        focusStyle(palette, isFocused(state) && focusVisible, surface), { opacity: state.pressed ? motion.pressedOpacity : 1 }]}>
      {children}
    </Pressable>
  )
}

// The card as the player reads it: the words, then the tokens as one block sized to the window,
// then the players it is about. With no token, its players are the tokens, each a name of its own.
const Viewer = ({ note, phone, page }: { readonly note: Written; readonly phone: boolean; readonly page: Size }) => {
  const reduced = useReducedMotion()
  const insets = useSafeAreaInsets()
  const playersAsTokens = note.characters.length === 0 && note.names.length === 0
  const names = playersAsTokens ? note.players : note.names
  const caption = playersAsTokens ? '' : note.players.map((p) => p.name).join(', ')
  const slots = note.characters.length + names.length
  const words = note.words.trim()
  const numberOnly = slots === 0 && !caption && /^\d+$/.test(words)
  const large = Math.min(page.width, page.height) >= card.largeWordsFrom
  const wordsStyle = numberOnly ? styles.number : words.length > 100 ? type.display.title : large ? type.display.heroLarge : type.display.hero

  // The words wrap differently in every locale, so the block is laid out from their measured height.
  const [box, setBox] = useState<Size>({ width: page.width, height: page.height - insets.top - insets.bottom })
  const [wordsHeight, setWordsHeight] = useState(words ? wordsStyle.lineHeight ?? 0 : 0)
  const [belowHeight, setBelowHeight] = useState(0)
  const { size, columns, gap, captioned } = cardTokens({
    width: box.width, height: box.height, count: slots, roomy: !phone, words: words ? wordsHeight : 0, below: caption ? belowHeight : 0,
  })
  const cell = captioned ? size + captionExtra : size
  const captionStyle = captioned ? wholeWords(note.characters.map((c) => c.name), cell, font.display.semibold, type.display.title) : undefined

  // The reveal, once as the card comes up: the tokens rise from scale 0.6 and no opacity.
  const [rise] = useState(() => new Animated.Value(0))
  useEffect(() => {
    const run = Animated.timing(rise, { toValue: 1, duration: durationFor(motion.duration.reveal, reduced, true), easing: motion.ease, useNativeDriver: false })
    run.start()
    return () => run.stop()
  }, [reduced, rise])
  const scale = rise.interpolate({ inputRange: [0, 1], outputRange: reduced ? [1, 1] : [0.6, 1] })
  const horizontal = phone ? gutter.phone : gutter.tablet
  return (
    <ScrollView
      onLayout={(event) => {
        const { width, height } = event.nativeEvent.layout
        setBox((b) => (b.width === width && b.height === height ? b : { width, height }))
      }}
      contentContainerStyle={styles.content}
    >
      {words ? <View onLayout={(event) => setWordsHeight(event.nativeEvent.layout.height)} style={{ paddingHorizontal: horizontal }}>
        <div data-card-words style={{ display: 'contents' }}><Text style={[wordsStyle, styles.centred, { color: palette.text }]}>{note.words}</Text></div>
      </View> : null}
      {slots > 0 || caption ? <Animated.View style={[styles.stage, { opacity: rise, transform: [{ scale }] }, words ? { marginTop: card.wordsGap } : null]}>
        {slots > 0 ? (
          <div data-card-tokens style={{ display: 'contents' }}><View style={[styles.grid, { gap, width: columns * cell + (columns - 1) * gap }]}>
            {note.characters.map((c, i) => (
              <View key={`${c.id}-${i}`} style={[styles.cell, { width: cell }]}>
                {/* The night and reminder leaves are the Storyteller's, as on the setup reveal. */}
                <Token character={c.id} name={c.name} size={size} printName={!captioned} markers={false} {...(note.tint ? { alignment: note.tint } : {})} />
                {captioned ? (
                  <Text style={[type.display.title, styles.centred, captionStyle, { color: palette.text }]} numberOfLines={card.captionLines}>{c.name}</Text>
                ) : null}
              </View>
            ))}
            {names.map((n) => <View key={n.id} style={[styles.cell, { width: cell }]}><NameToken name={n.name} size={size} /></View>)}
          </View></div>
        ) : null}
        {caption ? (
          // Who the card is about is half of what it says, so the names are set as large as the words.
          <Text onLayout={(event) => setBelowHeight(event.nativeEvent.layout.height)}
            style={[large ? type.display.heroLarge : type.display.hero, styles.centred, { color: palette.text, paddingHorizontal: horizontal, marginTop: slots > 0 ? card.captionGap : 0 }]}>
            {caption}
          </Text>
        ) : null}
      </Animated.View> : null}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  // The block centres in the card and scrolls once it cannot fit; the margins keep the corner clear.
  content: { flexGrow: 1, justifyContent: 'center', paddingTop: card.margin, paddingBottom: card.foot },
  centred: { textAlign: 'center' },
  number: { ...type.text.tally, fontSize: 96, lineHeight: 112 },
  stage: { alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'flex-start' },
  cell: { alignItems: 'center', gap: space.md },
  corner: { position: 'absolute', zIndex: 1, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  offers: { alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, alignSelf: 'stretch' },
  write: { borderRadius: radius.control, paddingHorizontal: space.md, marginBottom: space.md },
  editor: { flex: 1, minHeight: 0 },
  preview: { flex: 1 },
  previewContent: { flexGrow: 1, justifyContent: 'center', paddingTop: card.margin, paddingBottom: space.lg },
  parts: { gap: space.md, width: '100%', maxWidth: card.presetWidth, alignSelf: 'center' },
  section: { borderWidth: border, borderRadius: radius.control, padding: space.md, gap: space.sm },
  sectionTitle: { textTransform: 'uppercase' },
  sectionBody: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  sectionContent: { flex: 1, minWidth: 0, alignItems: 'center' },
  tools: { flexDirection: 'row', alignItems: 'center' },
  centre: { alignItems: 'center' },
  row: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm },
  // The keys lie on the sheet's paper, its top corners and brass edge, where a keyboard lives.
  paper: { overflow: 'hidden', borderTopLeftRadius: radius.sheet, borderTopRightRadius: radius.sheet, borderWidth: hairline, borderBottomWidth: 0 },
  keys: { paddingHorizontal: space.lg },
  tokenKeys: { gap: space.lg },
  preset: { minHeight: touch, minWidth: touch, width: '100%', maxWidth: card.presetWidth, paddingHorizontal: space.md, borderRadius: radius.control,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-start', gap: space.sm },
  presetWords: { flexShrink: 1 },
  // A row of answers runs the width of a line, its keys sharing it equally.
  answers: { flexDirection: 'row', gap: space.sm, width: '100%', maxWidth: card.presetWidth },
  answer: { flex: 1, minHeight: touch, minWidth: 0, borderRadius: radius.control, alignItems: 'center', justifyContent: 'center' },
})
