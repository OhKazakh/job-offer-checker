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

// Some bars are licensed as restaurants and some as adult venues, so a bar counts as both.
const BAR = '(?:위스키|칵테일|와인|토킹)\\s*바(?![가-힣])'

const JOBS: [Job, RegExp][] = [
  ['delivery', /배달|라이더|택배(?!\s*(?:물품)?\s*(?:포장|준비))|퀵서비스|대리운전|대리기사|배송/],
  ['construction', /건설|공사장|공사현장|철거|인테리어\s*현장/],
  ['nightlife', new RegExp(`노래방|노래연습장|노래주점|단란주점|유흥|룸살롱|나이트클럽|${BAR}`)],
  ['sales', /보험\s*설계|보험\s*영업|방문\s*판매|학습지/],
  ['factory', /공장|제조업|생산직|생산라인/],
  ['warehouse', /물류|상하차|창고|(?<!배송[^\n]*)택배\s*(?:물품)?\s*(?:포장|준비)/],
  ['tutoring', /과외/],
  ['teaching', /강사|회화\s*지도|키즈카페|영어캠프/],
  ['food', new RegExp(`카페|커피|식당|음식점|레스토랑|서빙|주방|치킨|고깃집|베이커리|바리스타|설거지|햄버거|${BAR}`)],
  ['store', /편의점|마트|판매원|캐셔|의류|올리브영|다이소/],
  ['office', /사무\s*보조|사무직|사무원|경리|고객\s*상담|콜센터|번역\s*(?:보조|업무)|데이터\s*입력|자료\s*입력/],
]

const DAYS = '월화수목금토일'

function readWage(text: string): [number, string] | null {
  const matches = [
    ...text.matchAll(/(최저\s*)?시급\s*[:：]?\s*약?\s*₩?\s*([\d.,]+)\s*(만)?\s*(?:(\d+)\s*(천)?)?\s*원?/g),
    ...text.matchAll(/()([\d,]{5,})()()()\s*원?\s*\/\s*(?:시간|h)/gi),
  ]
  const wages = matches.flatMap((m): { won: number; text: string; minimum: boolean }[] => {
    let won = Number(m[2].replace(/,/g, ''))
    if (m[3]) won = won * 10000 + Number(m[4] ?? 0) * (m[5] ? 1000 : 1)
    won = Math.round(won)
    // Outside this range it is not an hourly wage, or a screenshot misread it ("11,000" as "1,000", "9,500" as "92500").
    return won >= 5000 && won <= 50000 ? [{ won, text: m[0].trim(), minimum: Boolean(m[1]) }] : []
  })
  const offered = wages.filter((w) => !w.minimum)
  // When the ad gives several rates, the lowest is the one the student can count on.
  const lowest = (offered.length ? offered : wages).sort((a, b) => a.won - b.won)[0]
  return lowest ? [lowest.won, lowest.text] : null
}

const TIME = String.raw`(오전|오후|정오|새벽|저녁|밤)?\s*(\d{1,2})\s*(?::\s*(\d{2})|시\s*(?:(\d{1,2})\s*분|(반))?)`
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
  const range = line.match(/([월화수목금토일])(?:요일)?\s*(?:[~\-–]|부터)\s*([월화수목금토일])(?:요일)?(?!(?!까지|에)[가-힣])/)
  const list = line.match(/(?<![가-힣\d])[월화수목금토일](?:요일)?(?:\s*[,/·、]?\s*[월화수목금토일](?:요일)?)*(?![가-힣])/)
  const word = line.match(/평일|주중|주말|매일/)
  let text = ''
  if (range) {
    days = count(DAYS.indexOf(range[1]), DAYS.indexOf(range[2]))
    text = range[0]
  } else if (list && list[0].length > 1) {
    // A lone 월 or 일 usually means "per month" or "per day".
    days = [...new Set([...list[0].replace(/요일/g, '')].map((c) => DAYS.indexOf(c)).filter((d) => d >= 0))]
    text = list[0]
  } else if (word) {
    days = /평일|주중/.test(word[0]) ? count(0, 4) : word[0] === '주말' ? [5, 6] : count(0, 6)
    text = word[0]
  }
  if (days) {
    const weekend = days.filter((d) => d > 4).length
    return { weekday: days.length - weekend, weekend, unknown: false, text }
  }
  const number = line.match(/주\s*([1-7])\s*일/)
  return number ? { weekday: Number(number[1]), weekend: 0, unknown: true, text: number[0] } : null
}

const DAILY = /(?:하루|1일|일)\s*(\d{1,2}(?:\.5)?)\s*시간/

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
    const paid = line.match(DAILY)
    // Shorter paid hours next to the times mean an unpaid break.
    if (paid && Number(paid[1]) < end - start) return { hours: Number(paid[1]), text: `${m[0]}, ${paid[0]}` }
    return { hours: end - start - breakHours, text: m[0] }
  }
  const daily = line.match(DAILY)
  return daily ? { hours: Number(daily[1]), text: daily[0] } : null
}

type Hours = { weekday: number; weekend: number; unknown: boolean; text: string }

/** "주 20시간", but not "주 15시간 이상이면 주휴수당" or "주 10시간도 가능" */
const WEEKLY = /(?:주\s*|주\s*소정근로시간[\s\S]{0,120}?:\s*)(\d{1,2}(?:\.5)?)\s*시간(?!\s*(?:이상|미만|초과|도|부터))/

function readHours(text: string): Hours | null {
  const kept = text
    .replace(/\((오전|오후|정오|새벽|저녁|밤)\)/g, '$1')
    // A break written as clock times: keep its length, not its times.
    .replace(new RegExp(String.raw`휴게\s*시간\s*[:：]?\s*(${RANGE.source})`, 'g'), (_, range: string) => {
      const m = [...range.matchAll(RANGE)][0]
      const start = toHour(m.slice(1, 6))
      return `휴게 ${Math.round((toHour(m.slice(6, 11), start) - start) * 60)}분`
    })
  const lines = kept.split('\n').filter((l) => !/영업\s*시간|운영\s*시간|오픈\s*시간/.test(l))
  const all = lines.join(' ')
  const combine = (line: string, shift = readShift(line)): Hours | null => {
    const days = readDays(line)
    if (!days || !shift || shift === 'several' || shift.hours <= 0) return null
    return {
      weekday: days.weekday * shift.hours,
      weekend: days.weekend * shift.hours,
      unknown: days.unknown,
      text: `${days.text}, ${shift.text}`,
    }
  }
  const weekly = all.match(WEEKLY)
  const total = weekly && { weekday: Number(weekly[1]), weekend: 0, unknown: true, text: weekly[0] }

  const withShift = lines.filter((l) => readShift(l))
  const times = new Set([...all.matchAll(RANGE)].map((m) => {
    const start = toHour(m.slice(1, 6))
    return `${start}-${toHour(m.slice(6, 11), start)}`
  }))
  // Several different shifts only add up when each line names its own days.
  if (times.size > 1) {
    const parts = withShift.map((l) => combine(l))
    const named = parts.filter((p): p is Hours => p !== null && !p.unknown)
    const daysOnce = named.length === parts.length && new Set(named.map((p) => p.text.split(',')[0])).size === parts.length
    if (!daysOnce) return total
    return named.reduce((a, b) => ({
      weekday: a.weekday + b.weekday, weekend: a.weekend + b.weekend, unknown: false, text: `${a.text}; ${b.text}`,
    }))
  }
  // "주 2~3일", or all seven days listed as negotiable: the schedule is not settled.
  if (/주\s*[1-7]\s*일?\s*[~\-–]\s*[1-7]\s*일|월[, ]*화[, ]*수[, ]*목[, ]*금[, ]*토[, ]*일\s*\(?\s*협의/.test(all)) return total
  // The same shift may be written twice, so read it from the first line that has it.
  const first = withShift.map((l) => readShift(l)).find((s) => s && s !== 'several')
  const rest = all.match(/휴게(?:\s*시간)?\s*[:：]?\s*(\d+)\s*(분|시간)/)
  const alone = first && first !== 'several' && rest && !DAILY.test(first.text) && !withShift.some((l) => l.includes('휴게'))
    ? { ...first, hours: first.hours - Number(rest[1]) / (rest[2] === '분' ? 60 : 1) }
    : first
  const single = alone ? combine(all, alone) : null
  return single && !(single.unknown && total) ? single : total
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
  // "매장" is any workplace with customers, so it only counts when nothing else does.
  const shop = jobs.length ? null : jobText.match(/매장/)
  if (shop) jobs.push({ job: 'store', text: shop[0] })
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

/** Job apps share a title and a link, so a link with only a few Korean words around it is not an ad. */
export const isOnlyLink = (ad: string) => {
  const text = ad.replace(/(?:https?:\/\/|www\.)\S+/gi, '')
  return text !== ad && (text.match(/[가-힣]/g) ?? []).length < 20
}
