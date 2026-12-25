export type Course = 'language' | 'associate' | 'bachelor12' | 'bachelor34' | 'graduate'
export type Job =
  | 'food' | 'store' | 'office' | 'factory' | 'delivery' | 'construction'
  | 'nightlife' | 'sales' | 'tutoring' | 'teaching' | 'warehouse' | 'other'
export type HolidayPay = 'included' | 'separate' | 'none'

export type Student = {
  course: Course
  /** TOPIK level or its official equivalent, 0 to 5 */
  korean: number
  englishTrack: boolean
  bonus: boolean
  /** Only matters for language courses */
  sixMonths: boolean
}

/** null means the ad does not say */
export type Offer = {
  job: Job | null
  agency: boolean
  weekdayHours: number | null
  weekendHours: number | null
  wage: number | null
  holidayPay: HolidayPay | null
  probation: boolean
  startDate: string
}

export type Status = 'ok' | 'no' | 'ask'
export type Source = 'manual' | 'studyInKorea' | 'minimumWage' | 'wageLaw' | 'hoursLaw' | 'jobScams' | 'fraudAccounts'
export type Verdict = { status: Status; key: string; vars: Record<string, number>; sources: Source[] }

// HiKorea stay manual, 4 December 2026 edition. Language course row: Study in Korea.
const LIMITS: Record<Course, { level: number; low: number; met: number; bonus: number }> = {
  language: { level: 2, low: 10, met: 20, bonus: 25 },
  associate: { level: 3, low: 10, met: 25, bonus: 30 },
  bachelor12: { level: 3, low: 10, met: 25, bonus: 30 },
  bachelor34: { level: 4, low: 10, met: 25, bonus: 30 },
  graduate: { level: 4, low: 15, met: 30, bonus: 35 },
}

const WAGE_2026 = 10320
const WAGE_2027 = 10700
// shortcut: knows 2026 and 2027 only, add the 2028 wage when it is announced
const minimumWage = (date: string) => (date < '2027-01-01' ? WAGE_2026 : WAGE_2027)

const verdict = (status: Status, key: string, sources: Source[], vars: Record<string, number> = {}): Verdict =>
  ({ status, key, sources, vars })

const meetsLevel = (s: Student) =>
  s.korean >= LIMITS[s.course].level || (s.englishTrack && s.course !== 'language')

/** Weekend hours do not count once a degree student meets the language level. */
export const freeWeekends = (s: Student) => s.course !== 'language' && meetsLevel(s)

export function weekdayLimit(s: Student): number {
  const row = LIMITS[s.course]
  if (!meetsLevel(s)) return row.low
  return s.bonus || s.korean >= 5 ? row.bonus : row.met
}

export function checkJob(s: Student, o: Offer): Verdict {
  if (o.agency) return verdict('no', 'jobAgency', ['manual'])
  switch (o.job) {
    case 'delivery':
    case 'construction':
    case 'nightlife':
    case 'sales':
      return verdict('no', `job_${o.job}`, ['manual'])
    case 'factory':
      return s.korean >= 4 ? verdict('ok', 'jobFactoryOk', ['manual']) : verdict('no', 'jobFactoryNo', ['manual'])
    case 'food':
    case 'store':
    case 'office':
      return verdict('ok', 'jobOk', ['manual'])
    case 'tutoring':
    case 'teaching':
    case 'warehouse':
      return verdict('ask', `job_${o.job}`, ['manual'])
    default:
      return verdict('ask', o.job ? 'jobOther' : 'jobMissing', ['manual'])
  }
}

export function checkHours(s: Student, o: Offer): Verdict {
  const sources: Source[] = s.course === 'language' ? ['studyInKorea', 'manual'] : ['manual', 'studyInKorea']
  if (s.course === 'language' && !s.sixMonths) return verdict('no', 'hoursTooEarly', sources)

  const limit = weekdayLimit(s)
  const free = freeWeekends(s)
  const known = (o.weekdayHours ?? 0) + (free ? 0 : o.weekendHours ?? 0)
  const missing = o.weekdayHours === null || (!free && o.weekendHours === null)
  const vars = { hours: known, limit }

  if (known > limit) return verdict('no', free ? 'hoursOverWeekday' : 'hoursOver', sources, vars)
  if (missing) return verdict('ask', 'hoursMissing', sources, vars)
  return verdict('ok', free ? 'hoursOkWeekday' : 'hoursOk', sources, vars)
}

/** One paid day off a week from 15 hours, in proportion to a 40-hour week and at most 8 hours. */
const paidHolidayHours = (hours: number) => (hours < 15 ? 0 : Math.min(hours, 40) / 5)

export function checkPay(o: Offer): Verdict {
  let min = minimumWage(o.startDate)
  const { wage } = o
  if (wage === null) return verdict('ask', 'payMissing', ['minimumWage'], { min })
  if (wage < min) return verdict('no', 'payLow', ['minimumWage'], { wage, min })
  if (o.probation) return verdict('ask', 'payProbation', ['wageLaw', 'minimumWage'], { wage, min })
  if (wage < WAGE_2027) return verdict('no', 'payMustRise', ['minimumWage'], { wage, min: WAGE_2027 })
  // A job that starts in late 2026 runs into 2027, so the higher wage decides from here.
  min = WAGE_2027

  if (o.weekdayHours === null || o.weekendHours === null) {
    return verdict('ask', 'payHoursMissing', ['minimumWage', 'hoursLaw'], { wage, min })
  }
  const hours = o.weekdayHours + o.weekendHours
  if (hours < 15) return verdict('ok', 'payOkShort', ['minimumWage', 'hoursLaw'], { wage, min })

  const holidayHours = paidHolidayHours(hours)
  const holiday = Math.round(holidayHours * wage)
  const needed = Math.ceil((min * (hours + holidayHours)) / hours)
  const vars = { wage, min, hours, holiday, needed }
  const sources: Source[] = ['hoursLaw', 'minimumWage']
  switch (o.holidayPay) {
    case 'included':
      return wage < needed ? verdict('no', 'payHolidayLow', sources, vars) : verdict('ok', 'payHolidayIncluded', sources, vars)
    case 'none':
      return verdict('no', 'payHolidayMissing', sources, vars)
    case 'separate':
      return verdict('ok', 'payOk', sources, vars)
    default:
      return verdict('ask', 'payHolidayAsk', sources, vars)
  }
}

/** Estimates before tax, to the nearest ₩1,000. "offered" counts holiday pay only when the ad pays it on top. */
export function monthlyPay(o: Offer): { offered: number; legal: number } | null {
  const hours = (o.weekdayHours ?? 0) + (o.weekendHours ?? 0)
  if (!o.wage || !hours || o.weekdayHours === null || o.weekendHours === null) return null
  const month = (weekly: number) => Math.round((weekly * 365) / 12 / 7 / 1000) * 1000
  const withHoliday = hours + paidHolidayHours(hours)
  return { offered: month(o.wage * (o.holidayPay === 'separate' ? withHoliday : hours)), legal: month(WAGE_2027 * withHoliday) }
}
