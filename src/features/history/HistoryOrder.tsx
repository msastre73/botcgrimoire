// The running game's History window can read either way: the latest phase first or the first, and
// each phase from its first fact or its last. The choice is a device preference, kept for later games.
import { useRef } from 'react'
import { View } from 'react-native'

import type { Translate } from '../../content'
import type { HistoryOrder } from '../../store/settings'
import { IconButton } from '../../ui/Button'
import { useReducedMotion } from '../../ui/motion'
import { MenuItem, menuClass, menuStyles, menuSurface, togglePopover } from '../../ui/popover'

export const HistoryOrderMenu = ({ t, order, onOrder }: {
  readonly t: Translate
  readonly order: HistoryOrder
  readonly onOrder: (order: HistoryOrder) => void
}) => {
  const anchor = useRef<HTMLDivElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const reduced = useReducedMotion()
  const choose = (next: HistoryOrder) => { menu.current?.hidePopover(); onOrder(next) }
  return <>
    <div ref={anchor}>
      <IconButton icon="swap" label={t('history.order')} surface="felt" onPress={() => togglePopover(menu.current, anchor.current, { reduced })} />
    </div>
    <div ref={menu} popover="auto" aria-label={t('history.order')} className={menuClass} style={menuSurface(220)}>
      <MenuItem icon="check" armed={order.days === 'latest'} label={t('history.orderLatestDays')} onPress={() => choose({ ...order, days: 'latest' })} />
      <MenuItem icon="check" armed={order.days === 'earliest'} label={t('history.orderEarliestDays')} onPress={() => choose({ ...order, days: 'earliest' })} />
      <View style={menuStyles.rule} />
      <MenuItem icon="check" armed={order.facts === 'earliest'} label={t('history.orderEarliestFacts')} onPress={() => choose({ ...order, facts: 'earliest' })} />
      <MenuItem icon="check" armed={order.facts === 'latest'} label={t('history.orderLatestFacts')} onPress={() => choose({ ...order, facts: 'latest' })} />
    </div>
  </>
}
