import type { HolidayPay, Job } from './rules'

export type Reading = {
  job: Job | null
  /** Filled when the ad matches more than one kind of job */
  jobOptions: Job[]
  agency: boolean
  weekdayHours: number | null
  weekendHours: number | null
  /** The ad gives a number of days but not which ones; counted as weekdays, the strictest reading */
  daysUnknown: boolean
  wage: number | null
  holidayPay: HolidayPay | null
  probation: boolean
  /** The words in the ad each value came from */
  found: Partial<Record<'job' | 'agency' | 'hours' | 'wage' | 'holidayPay' | 'probation', string>>
}

const JOBS: [Job, RegExp][] = [
  ['delivery', /배달|라이더|택배|퀵서비스|대리운전|대리기사|배송/],
  ['construction', /건설|공사장|공사현장|철거|인테리어\s*현장/],
  ['nightlife', /노래방|노래연습장|노래주점|단란주점|유흥|룸살롱|나이트클럽/],
  ['sales', /보험\s*설계|보험\s*영업|방문\s*판매|학습지/],
  ['factory', /공장|제조업|생산직|생산라인/],
  ['warehouse', /물류|상하차|창고/],
  ['tutoring', /과외/],
  ['teaching', /강사|회화\s*지도|키즈카페|영어캠프/],
  ['food', /카페|커피|식당|음식점|레스토랑|서빙|주방|치킨|고깃집|베이커리|바리스타|설거지|햄버거/],
  ['store', /편의점|마트|매장|판매원|캐셔|의류|올리브영|다이소/],
  ['office', /사무\s*보조|사무직|번역\s*보조|데이터\s*입력|자료\s*입력/],
]

const DAYS = '월화수목금토일'

function readWage(text: string): [number, string] | null {
  const m =
    text.match(/시급\s*[:：]?\s*₩?\s*([\d.,]+)\s*(만)?\s*(?:(\d+)\s*(천)?)?\s*원?/) ??
    text.match(/([\d,]{5,})()()()\s*원?\s*\/\s*(?:시간|h)/i)
  if (!m) return null
  let won = Number(m[1].replace(/,/g, ''))
  if (m[2]) won = won * 10000 + Number(m[3] ?? 0) * (m[4] ? 1000 : 1)
  won = Math.round(won)
  // Outside this range it is not an hourly wage.
  return won >= 1000 && won <= 100000 ? [won, m[0].trim()] : null
}

const TIME = String.raw`(오전|오후|새벽|저녁|밤)?\s*(\d{1,2})\s*(?::\s*(\d{2})|시\s*(?:(\d{1,2})\s*분|(반))?)`
const RANGE = new RegExp(String.raw`${TIME}\s*(?:~|-|–|부터)\s*${TIME}`, 'g')

function toHour([half, h, m1, m2, m3]: (string | undefined)[], after?: number): number {
  let hour = Number(h)
  if (/오후|저녁|밤/.test(half ?? '') && hour < 12) hour += 12
  if (/오전|새벽/.test(half ?? '') && hour === 12) hour = 0
  const time = hour + (m3 ? 0.5 : Number(m1 ?? m2 ?? 0) / 60)
  // "오후 6시~10시": the end shares the half of the day the start named.
  if (after !== undefined && !half && time <= after && time + 12 > after && after >= 12 && hour <= 12 && !m1) return time + 12
  return time
}

function readDays(line: string): { weekday: number; weekend: number; unknown: boolean; text: string } | null {
  const count = (from: number, to: number) => {
    const days = []
    for (let d = from; ; d = (d + 1) % 7) {
      days.push(d)
      if (d === to) return days
    }
  }
  let days: number[] | null = null
  const range = line.match(/([월화수목금토일])(?:요일)?\s*[~\-–]\s*([월화수목금토일])(?:요일)?(?!(?!까지|에)[가-힣])/)
  const list = line.match(/(?<![가-힣\d])[월화수목금토일](?:요일)?(?:\s*[,/·、]?\s*[월화수목금토일](?:요일)?)*(?![가-힣])/)
  const word = line.match(/평일|주말|매일/)
  let text = ''
  if (range) {
    days = count(DAYS.indexOf(range[1]), DAYS.indexOf(range[2]))
    text = range[0]
  } else if (list && list[0].length > 1) {
    // A lone 월 or 일 usually means "per month" or "per day".
    days = [...new Set([...list[0].replace(/요일/g, '')].map((c) => DAYS.indexOf(c)).filter((d) => d >= 0))]
    text = list[0]
  } else if (word) {
    days = word[0] === '평일' ? count(0, 4) : word[0] === '주말' ? [5, 6] : count(0, 6)
    text = word[0]
  }
  if (days) {
    const weekend = days.filter((d) => d > 4).length
    return { weekday: days.length - weekend, weekend, unknown: false, text }
  }
  const number = line.match(/주\s*([1-7])\s*일/)
  return number ? { weekday: Number(number[1]), weekend: 0, unknown: true, text: number[0] } : null
}

function readShift(line: string): { hours: number; text: string } | null | 'several' {
  const ranges = [...line.matchAll(RANGE)]
  if (ranges.length > 1) return 'several'
  const rest = line.match(/휴게(?:시간)?\s*[:：]?\s*(\d+)\s*(분|시간)/)
  const breakHours = rest ? Number(rest[1]) / (rest[2] === '분' ? 60 : 1) : 0
  if (ranges.length === 1) {
    const m = ranges[0]
    const start = toHour(m.slice(1, 6))
    let end = toHour(m.slice(6, 11), start)
    if (end <= start) end += 24
    if (start > 24 || end - start > 16) return null
    return { hours: end - start - breakHours, text: m[0] }
  }
  const daily = line.match(/(?:하루|1일|일)\s*(\d{1,2}(?:\.5)?)\s*시간/)
  return daily ? { hours: Number(daily[1]), text: daily[0] } : null
}

type Hours = { weekday: number; weekend: number; unknown: boolean; text: string }

function readHours(text: string): Hours | null {
  const lines = text.split('\n').filter((l) => !/영업\s*시간|운영\s*시간|오픈\s*시간/.test(l))
  const all = lines.join(' ')
  const combine = (line: string): Hours | null => {
    const days = readDays(line)
    const shift = readShift(line)
    if (!days || !shift || shift === 'several' || shift.hours <= 0) return null
    return {
      weekday: days.weekday * shift.hours,
      weekend: days.weekend * shift.hours,
      unknown: days.unknown,
      text: `${days.text}, ${shift.text}`,
    }
  }

  const withShift = lines.filter((l) => readShift(l))
  // Several shifts only add up when each line names its own days.
  if (withShift.length > 1) {
    const parts = withShift.map(combine)
    const named = parts.filter((p): p is Hours => p !== null && !p.unknown)
    const daysOnce = named.length === parts.length && new Set(named.map((p) => p.text.split(',')[0])).size === parts.length
    if (!daysOnce) return null
    return named.reduce((a, b) => ({
      weekday: a.weekday + b.weekday, weekend: a.weekend + b.weekend, unknown: false, text: `${a.text}; ${b.text}`,
    }))
  }
  const single = combine(all)
  if (single) return single
  const weekly = all.match(/주\s*(\d{1,2})\s*시간/)
  return weekly && !withShift.length ? { weekday: Number(weekly[1]), weekend: 0, unknown: true, text: weekly[0] } : null
}

function readHolidayPay(text: string): [HolidayPay, string] | null {
  const m = text.match(/주휴\s*(?:수당)?\s*[:：]?\s*(포함|없음|미지급|별도|지급|있음|O|X)/i)
  if (!m) return null
  const word = m[1].toUpperCase()
  return [word === '포함' ? 'included' : /없음|미지급|X/.test(word) ? 'none' : 'separate', m[0]]
}

export function readAd(ad: string): Reading {
  const text = ad.normalize('NFKC').replace(/[〜∼～]/g, '~')
  const jobText = text.replace(/(?:배달|배송|택배)\s*(?:업무)?\s*(?:없음|없습니다|안\s*함|X)/gi, '')
  const jobs = JOBS.flatMap(([job, words]) => {
    const m = jobText.match(words)
    return m ? [{ job, text: m[0] }] : []
  })
  const agency = text.match(/파견|도급|아웃소싱|인력사무소|용역/)
  const probation = text.match(/수습(?!\s*(?:기간)?\s*(?:없음|X))[^\n]{0,15}/i)
  const hours = readHours(text)
  const wage = readWage(text)
  const holidayPay = readHolidayPay(text)

  const found: Reading['found'] = {}
  if (jobs.length) found.job = jobs.map((j) => j.text).join(', ')
  if (agency) found.agency = agency[0]
  if (hours) found.hours = hours.text
  if (wage) found.wage = wage[1]
  if (holidayPay) found.holidayPay = holidayPay[1]
  if (probation) found.probation = probation[0].trim()

  return {
    job: jobs.length === 1 ? jobs[0].job : null,
    jobOptions: jobs.length > 1 ? jobs.map((j) => j.job) : [],
    agency: Boolean(agency),
    weekdayHours: hours?.weekday ?? null,
    weekendHours: hours?.weekend ?? null,
    daysUnknown: hours?.unknown ?? false,
    wage: wage?.[0] ?? null,
    holidayPay: holidayPay?.[0] ?? null,
    probation: Boolean(probation),
    found,
  }
}
