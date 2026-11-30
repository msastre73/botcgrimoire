// Device preferences are independent of saved games (docs/store.md).
import type { BoardColour, Locale } from '../content'
import { boardColours, locales } from '../content'

// The order of the running game's History window: its nights and days, and the facts in each.
export interface HistoryOrder {
  readonly days: 'latest' | 'earliest' // which phase comes first
  readonly facts: 'earliest' | 'latest' // within a phase
}

export interface Settings {
  readonly locale: Locale
  readonly boardColour: BoardColour // the board by day, and every other page
  readonly nightColour: BoardColour // the board by night
  // The Storyteller's own images for the board by day and by night, kept as data URLs so they
  // work offline, and whether each phase uses its image or its colour.
  readonly dayImage?: string | undefined
  readonly nightImage?: string | undefined
  readonly imageByDay: boolean
  readonly imageByNight: boolean
  readonly historyOrder: HistoryOrder
}

// The latest phase first, as it is the one being asked about, and each phase read as it happened.
export const defaultHistoryOrder: HistoryOrder = { days: 'latest', facts: 'earliest' }

// The bundled locale for a browser language tag: the exact tag, else the same language. Spanish
// from anywhere but Spain reads the Latin American translation, and Norwegian reads Bokmål.
const matchLocale = (tag: string): Locale | undefined => {
  const lower = tag.toLowerCase()
  const exact = locales.find((l) => l.toLowerCase() === lower)
  if (exact) return exact
  const [language = '', region] = lower.split('-')
  if (language === 'es' && region && region !== 'es' && locales.includes('es-419')) return 'es-419'
  const base = ['no', 'nb', 'nn'].includes(language) ? 'nb' : language
  return locales.find((l) => l.toLowerCase().split('-')[0] === base)
}

// The browser's language when it is one we have, English otherwise.
const browserLocale = (): Locale => matchLocale(typeof navigator !== 'undefined' ? navigator.language : 'en') ?? 'en'

// The export and the first browser render must match: English, or the language of a page that
// has one. The device's locale is applied after mount.
export const defaultSettings = (page?: Locale): Settings => ({ locale: page ?? 'en', boardColour: 'burgundy', nightColour: 'midnight',
  imageByDay: false, imageByNight: false, historyOrder: defaultHistoryOrder })

// An uploaded image is a data URL of a raster image, or nothing.
const imageOf = (value: unknown): string | undefined =>
  typeof value === 'string' && /^data:image\/(webp|jpeg|png);base64,/.test(value) ? value : undefined

export const withDefaults = (partial: Partial<Settings> | undefined, page?: Locale): Settings => ({
  // A translated entry page seeds a first visit; the root follows the browser. Saved choices win.
  locale: locales.find((l) => l === partial?.locale) ?? (page === 'en' ? undefined : page) ?? browserLocale(),
  // Older settings have no colour; unknown values must never become missing image sources.
  boardColour: boardColours.find((colour) => colour === partial?.boardColour) ?? 'burgundy',
  nightColour: boardColours.find((colour) => colour === partial?.nightColour) ?? 'midnight',
  ...(imageOf(partial?.dayImage) ? { dayImage: imageOf(partial?.dayImage)! } : {}),
  ...(imageOf(partial?.nightImage) ? { nightImage: imageOf(partial?.nightImage)! } : {}),
  imageByDay: partial?.imageByDay === true && !!imageOf(partial.dayImage),
  imageByNight: partial?.imageByNight === true && !!imageOf(partial.nightImage),
  historyOrder: {
    days: partial?.historyOrder?.days === 'earliest' ? 'earliest' : 'latest',
    facts: partial?.historyOrder?.facts === 'latest' ? 'latest' : 'earliest',
  },
})
