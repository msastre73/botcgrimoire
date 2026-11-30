import { useMemo, useState } from 'react'
import { StyleSheet, Text, View } from 'react-native'

import { gameText, scriptCharacters } from '../../content'
import type { SeatId } from '../../engine'
import { useStore } from '../../store'
import type { Chapter } from '../../store/chronicle'
import { Button, IconButton } from '../../ui/Button'
import { Confirm } from '../../ui/Confirm'
import { Field } from '../../ui/Field'
import { Sheet } from '../../ui/Sheet'
import { palette, space, type } from '../../ui/theme'
import type { Line } from './GameChronicle'
import { Chapters } from './GameChronicle'
import type { Edited, Editor } from './corrections'
import { correction, deletion, editorOf } from './corrections'
import { HistoryOrderMenu } from './HistoryOrder'
import { HistoryStyles } from './HistoryStyles'

// The running game's days and nights in a window over the board, so a look at who voted or when
// someone died never leaves the game. The latest phase comes first unless the Storyteller has
// chosen otherwise: it is the one being asked about, and the list grows at the top where the
// window opens. Every line can be told differently or taken back, which changes the game itself,
// and a note can be written into the phase being played.
export const GameLog = ({ visible, chapters, onClose }: {
  readonly visible: boolean
  readonly chapters: readonly Chapter[]
  readonly onClose: () => void
}) => {
  const { t, settings, setSettings, session, board, rewrite, appendAll } = useStore()
  const order = settings.historyOrder
  const ordered = useMemo(() => order.days === 'latest' ? [...chapters].reverse() : chapters, [chapters, order.days])
  const [editing, setEditing] = useState<{ readonly line: Line; readonly editor: Editor }>()
  const [deleting, setDeleting] = useState<Line>()
  const [note, setNote] = useState<string>()
  const log = session?.game.log
  const live = !!session && session.lookingAt === undefined && !!board
  // A note belongs to a night or a day, where History tells it.
  const playing = live && (board.clock.phase === 'night' || board.clock.phase === 'day')

  const actions = (line: Line) => {
    if (!live || !log) return null
    const editor = editorOf(log, board, line)
    const removable = deletion(log, line)
    return <span className="history-actions">
      {editor ? <IconButton icon="edit" label={t('history.editLine')} surface="paper" quiet onPress={() => setEditing({ line, editor })} /> : null}
      {removable ? <IconButton icon="trash" label={t('history.deleteLine')} surface="paper" quiet onPress={() => setDeleting(line)} /> : null}
    </span>
  }
  const save = (edited: Edited) => {
    if (!editing || !log || !board) return
    const { change, append } = correction(log, board, editing.line, edited)
    if (change) rewrite(change)
    if (append?.length) appendAll(append)
    setEditing(undefined)
  }

  return (
    <Sheet visible={visible} title={editing ? t('history.editLine') : t('common.history')} onClose={() => { setEditing(undefined); onClose() }}
      closeLabel={t('common.close')} {...(editing ? { onBack: () => setEditing(undefined), backLabel: t('common.back') } : {})}
      {...(!editing ? { right: <HistoryOrderMenu t={t} order={order} onOrder={historyOrder => setSettings({ historyOrder })} /> } : {})}>
      <HistoryStyles />
      {editing && board ? <EditLine editor={editing.editor} onSave={save} /> : <>
        {playing ? note === undefined
          ? <Button label={t('history.addNote')} icon="edit" surface="paper" onPress={() => setNote('')} />
          : <View style={styles.note}>
            <Field label={t('history.noteLabel')} value={note} onChange={setNote} multiline lines={2} autoFocus />
            <View style={styles.row}>
              <Button label={t('common.cancel')} variant="text" surface="paper" onPress={() => setNote(undefined)} />
              <Button label={t('common.save')} variant="primary" surface="paper" disabled={note.trim() === ''}
                onPress={() => { appendAll([{ kind: 'override', note: note.trim() }]); setNote(undefined) }} />
            </View>
          </View> : null}
        <div className="history-log">
          <Chapters chapters={ordered} locale={settings.locale} t={t} factsOrder={order.facts} actions={actions} />
        </div>
      </>}
      <Confirm visible={deleting !== undefined} title={t('history.deleteTitle')} message={t('history.deleteMessage')}
        confirmLabel={t('history.deleteLine')} cancelLabel={t('common.cancel')} danger
        onCancel={() => setDeleting(undefined)}
        onConfirm={() => {
          const change = deleting && log ? deletion(log, deleting) : undefined
          if (change) rewrite(change)
          setDeleting(undefined)
        }} />
    </Sheet>
  )
}

// One line told again: who it happened to, which character or side, its words, or a vote's hands
// and mark.
const EditLine = ({ editor, onSave }: { readonly editor: Editor; readonly onSave: (edited: Edited) => void }) => {
  const { t, board, settings } = useStore()
  const [text, setText] = useState(editor.kind === 'text' ? editor.current : '')
  const [hands, setHands] = useState<readonly SeatId[]>(editor.kind === 'votes' ? editor.hands : [])
  const [marked, setMarked] = useState(editor.kind === 'votes' && editor.marked)
  if (!board) return null
  const seats = board.seats
  switch (editor.kind) {
    case 'player':
      return <View style={styles.body}>
        <Text style={styles.prompt}>{t('history.whichPlayer')}</Text>
        <View style={styles.wrap}>{seats.map(seat => <Button key={seat.id} label={seat.name} surface="paper"
          variant={seat.id === editor.current ? 'primary' : 'secondary'} onPress={() => onSave({ kind: 'player', seat: seat.id })} />)}</View>
      </View>
    case 'character': {
      const text = gameText(settings.locale)
      return <View style={styles.body}>
        <Text style={styles.prompt}>{t('history.whichCharacter')}</Text>
        <View style={styles.wrap}>{scriptCharacters(board.script).map(id => <Button key={id} label={text.role(id).name} surface="paper"
          variant={id === editor.current ? 'primary' : 'secondary'} onPress={() => onSave({ kind: 'character', character: id })} />)}</View>
      </View>
    }
    case 'alignment':
      return <View style={styles.row}>
        {(['good', 'evil'] as const).map(side => <Button key={side} label={t(`board.${side}`)} surface="paper"
          variant={side === editor.current ? 'primary' : 'secondary'} onPress={() => onSave({ kind: 'alignment', alignment: side })} />)}
      </View>
    case 'text':
      return <View style={styles.body}>
        <Field label={t('history.lineText')} value={text} onChange={setText} multiline lines={2} autoFocus />
        <Button label={t('common.save')} variant="primary" surface="paper" disabled={text.trim() === ''} onPress={() => onSave({ kind: 'text', text: text.trim() })} />
      </View>
    case 'votes':
      return <View style={styles.body}>
        <Text style={styles.prompt}>{t('history.whoVoted')}</Text>
        <View style={styles.wrap}>{seats.map(seat => {
          const raised = hands.includes(seat.id)
          return <Button key={seat.id} label={seat.name} surface="paper" variant={raised ? 'primary' : 'secondary'}
            onPress={() => setHands(raised ? hands.filter(id => id !== seat.id) : [...hands, seat.id])} />
        })}</View>
        <Button label={t(marked ? 'history.markedOn' : 'history.markedOff')} icon="skull" surface="paper"
          variant={marked ? 'primary' : 'secondary'} onPress={() => setMarked(!marked)} />
        <Button label={t('common.save')} variant="primary" surface="paper" onPress={() => onSave({ kind: 'votes', hands, marked })} />
      </View>
  }
}

const styles = StyleSheet.create({
  body: { gap: space.md },
  note: { gap: space.sm },
  row: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: space.xs },
  prompt: { ...type.text.body, color: palette.ink },
})
