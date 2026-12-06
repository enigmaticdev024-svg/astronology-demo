export const TRANSIT_PLANETS = [
  'Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter',
  'Saturn', 'Chiron', 'Uranus', 'Neptune', 'Pluto',
] as const
export type Planet = (typeof TRANSIT_PLANETS)[number]

export const NATAL_POINTS = [...TRANSIT_PLANETS, 'Ascendant', 'MC'] as const
export type NatalPoint = (typeof NATAL_POINTS)[number]

/** Natal points used when the birth time is unknown (JD: no Moon, ASC, MC, houses). */
export const NO_TIME_POINTS: NatalPoint[] = [
  'Sun', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Chiron', 'Uranus', 'Neptune', 'Pluto',
]
export const TIME_ONLY_POINTS: NatalPoint[] = ['Moon', 'Ascendant', 'MC']

export const ASPECT_ANGLES = {
  conjunction: 0,
  sextile: 60,
  square: 90,
  trine: 120,
  opposition: 180,
} as const
export type Aspect = keyof typeof ASPECT_ANGLES
export const ASPECTS = Object.keys(ASPECT_ANGLES) as Aspect[]

/** Transiting planets whose periods are shown with time of day. */
export const FAST_PLANETS: Planet[] = ['Moon', 'Sun', 'Mercury', 'Venus', 'Mars']

export interface Place {
  name: string
  lat: number
  lon: number
  /** IANA time zone, e.g. "Europe/Berlin" */
  tz: string
}

export interface BirthInput {
  /** YYYY-MM-DD, local civil date at birth place */
  date: string
  /** HH:mm local civil time, or null if unknown */
  time: string | null
  place: Place
}

export interface NatalChart {
  input: BirthInput
  /** Birth moment as UTC ms epoch */
  utcMs: number
  /** UTC offset at birth in minutes (incl. historical DST) */
  offsetMinutes: number
  hasTime: boolean
  points: Partial<Record<NatalPoint, number>>
  /** 12 house cusps (ecliptic longitude), index 0 = 1st house. Null without birth time. */
  cusps: number[] | null
  houseSystem: 'Placidus' | 'Porphyry' | null
}

export interface Pass {
  start: number // ms epoch
  end: number
}

export interface TransitResult {
  kind: 'aspect' | 'house'
  /** Text-library key, e.g. "Saturn square Sun" or "Saturn in 7th house" */
  key: string
  planet: Planet
  aspect?: Aspect
  point?: NatalPoint
  house?: number
  orb?: number
  /** First entry into orb (ms epoch) */
  start: number
  /** Last exit from orb (ms epoch) */
  end: number
  /** Individual passes (more than one when retrograde motion causes re-entry) */
  passes: Pass[]
  /** Moments of exact aspect (ms epoch) */
  exact: number[]
  /** True if the interval is longer than the search horizon (start/end are bounds) */
  openStart: boolean
  openEnd: boolean
  withTime: boolean
}
