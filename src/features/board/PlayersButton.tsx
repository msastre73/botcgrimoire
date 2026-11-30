// The players' view at the board's edge: a window of its own on this device, or a screen on
// another device, paired over the local network. Brass while another screen is connected, so the
// Storyteller can see the table is watching.
import { useRef, useState, useSyncExternalStore } from 'react'

import type { Translate } from '../../content'
import { EdgeButton } from '../../ui/EdgeButton'
import { useReducedMotion } from '../../ui/motion'
import { MenuItem, menuClass, menuSurface, togglePopover } from '../../ui/popover'
import { canConnect } from './peer'
import { subscribeViewers, viewerCount } from './viewers'

export const PlayersButton = ({ t, onHere, onElsewhere }: {
  readonly t: Translate
  readonly onHere: () => void // a window on this device
  readonly onElsewhere: () => void // pair another device's players' view
}) => {
  const trigger = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const reduced = useReducedMotion()
  const connected = useSyncExternalStore(subscribeViewers, viewerCount, () => 0)
  const choose = (action: () => void) => {
    menu.current?.hidePopover()
    action()
  }
  // A browser without WebRTC has only the window.
  if (!canConnect) return <EdgeButton icon="players" label={t('board.playersView')} onPress={onHere} />
  return <>
    <div ref={trigger}>
      <EdgeButton icon="players" label={t('board.playersView')} expanded={menuOpen} armed={connected > 0}
        onPress={() => togglePopover(menu.current, trigger.current, { reduced })} />
    </div>
    <div ref={menu} popover="auto" aria-label={t('board.playersView')} className={menuClass} style={menuSurface(200)}
      onToggle={event => setMenuOpen(event.newState === 'open')}>
      <MenuItem icon="copy" label={t('board.playersHere')} onPress={() => choose(onHere)} />
      <MenuItem icon="scan" label={connected > 0 ? t('board.screensConnected', { count: connected }) : t('board.playersElsewhere')}
        onPress={() => choose(onElsewhere)} />
    </div>
  </>
}
