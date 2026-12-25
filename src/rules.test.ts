import { describe, expect, it } from 'vitest'
import { checkHours, checkJob, checkPay, monthlyPay, weekdayLimit, type Offer, type Student } from './rules'

const student: Student = { course: 'bachelor12', korean: 3, englishTrack: false, bonus: false, sixMonths: true }
const offer: Offer = {
  job: 'food', agency: false, weekdayHours: 20, weekendHours: 0,
  wage: 11000, holidayPay: 'separate', probation: false, startDate: '2027-01-10',
}

describe('weekday limit, from the December 2026 manual', () => {
  it.each([
    ['language', 2, 10, 20, 25],
    ['associate', 3, 10, 25, 30],
    ['bachelor12', 3, 10, 25, 30],
    ['bachelor34', 4, 10, 25, 30],
    ['graduate', 4, 15, 30, 35],
  ] as const)('%s needs level %i: %i / %i / %i hours', (course, korean, low, met, bonus) => {
    expect(weekdayLimit({ ...student, course, korean: korean - 1 })).toBe(low)
    expect(weekdayLimit({ ...student, course, korean })).toBe(met)
    expect(weekdayLimit({ ...student, course, korean, bonus: true })).toBe(bonus)
  })
  it('gives the bonus for Korean level 5 on its own', () => {
    expect(weekdayLimit({ ...student, korean: 5 })).toBe(30)
  })
  it('gives no bonus when the language level is not met', () => {
    expect(weekdayLimit({ ...student, korean: 0, bonus: true })).toBe(10)
  })
  it('accepts an English certificate for degree courses but not language courses', () => {
    expect(weekdayLimit({ ...student, korean: 0, englishTrack: true })).toBe(25)
    expect(weekdayLimit({ ...student, course: 'language', korean: 0, englishTrack: true })).toBe(10)
  })
})

describe('hours', () => {
  it('allows exactly the limit and refuses one hour more', () => {
    expect(checkHours(student, { ...offer, weekdayHours: 25 }).status).toBe('ok')
    expect(checkHours(student, { ...offer, weekdayHours: 26 }).status).toBe('no')
  })
  it('leaves weekends unlimited for degree students who meet the level', () => {
    expect(checkHours(student, { ...offer, weekdayHours: 25, weekendHours: 16 }).status).toBe('ok')
  })
  it('counts weekends when the level is not met', () => {
    expect(checkHours({ ...student, korean: 0 }, { ...offer, weekdayHours: 0, weekendHours: 12 }).status).toBe('no')
  })
  it('counts weekends for language students', () => {
    const s: Student = { ...student, course: 'language', korean: 2 }
    expect(checkHours(s, { ...offer, weekdayHours: 15, weekendHours: 6 }).status).toBe('no')
  })
  it('refuses language students before six months', () => {
    const s: Student = { ...student, course: 'language', korean: 4, sixMonths: false }
    expect(checkHours(s, { ...offer, weekdayHours: 5 }).key).toBe('hoursTooEarly')
  })
  it('asks when hours are missing, unless the known part is already over', () => {
    expect(checkHours(student, { ...offer, weekdayHours: null }).status).toBe('ask')
    expect(checkHours(student, { ...offer, weekendHours: null }).status).toBe('ok')
    expect(checkHours({ ...student, korean: 0 }, { ...offer, weekdayHours: 5, weekendHours: null }).status).toBe('ask')
    expect(checkHours({ ...student, korean: 0 }, { ...offer, weekdayHours: 12, weekendHours: null }).status).toBe('no')
  })
})

describe('job type', () => {
  it.each(['delivery', 'construction', 'nightlife', 'sales'] as const)('refuses %s', (job) => {
    expect(checkJob(student, { ...offer, job }).status).toBe('no')
  })
  it('allows factory work only from Korean level 4', () => {
    expect(checkJob({ ...student, korean: 3 }, { ...offer, job: 'factory' }).status).toBe('no')
    expect(checkJob({ ...student, korean: 4 }, { ...offer, job: 'factory' }).status).toBe('ok')
  })
  it('refuses agency work even when the job itself is fine', () => {
    expect(checkJob(student, { ...offer, agency: true }).key).toBe('jobAgency')
  })
  it.each(['tutoring', 'teaching', 'warehouse', 'other', null] as const)('does not guess about %s', (job) => {
    expect(checkJob(student, { ...offer, job }).status).toBe('ask')
  })
})

describe('pay', () => {
  it('uses the minimum wage of the year the job starts', () => {
    const low = { ...offer, weekdayHours: 10, wage: 10500 }
    expect(checkPay({ ...low, startDate: '2027-01-01' }).status).toBe('no')
    expect(checkPay({ ...low, startDate: '2026-12-31' }).key).toBe('payMustRise')
    expect(checkPay({ ...low, startDate: '2026-12-31', wage: 10300 }).key).toBe('payLow')
  })
  it('accepts exactly the minimum under 15 hours', () => {
    expect(checkPay({ ...offer, weekdayHours: 14, wage: 10700, holidayPay: null }).status).toBe('ok')
  })
  it('needs 20% more when holiday pay is inside the hourly wage', () => {
    const o: Offer = { ...offer, weekdayHours: 15, holidayPay: 'included' }
    expect(checkPay({ ...o, wage: 12839 }).key).toBe('payHolidayLow')
    expect(checkPay({ ...o, wage: 12840 }).status).toBe('ok')
  })
  it('uses the 2027 wage for holiday pay when a job starts just before the raise', () => {
    const o: Offer = { ...offer, weekdayHours: 20, holidayPay: 'included', wage: 12500, startDate: '2026-12-26' }
    expect(checkPay(o)).toMatchObject({ status: 'no', key: 'payHolidayLow', vars: { needed: 12840 } })
  })
  it('counts weekend hours towards the 15-hour line', () => {
    expect(checkPay({ ...offer, weekdayHours: 8, weekendHours: 7, holidayPay: 'none' }).key).toBe('payHolidayMissing')
  })
  it('asks about holiday pay when the ad is silent, and shows what is owed', () => {
    const r = checkPay({ ...offer, weekdayHours: 20, wage: 11000, holidayPay: null })
    expect(r).toMatchObject({ status: 'ask', key: 'payHolidayAsk', vars: { holiday: 44000 } })
  })
  it('caps holiday pay at eight hours', () => {
    expect(checkPay({ ...offer, weekdayHours: 50, wage: 11000, holidayPay: null }).vars.holiday).toBe(88000)
  })
  it('asks when the wage or hours are missing', () => {
    expect(checkPay({ ...offer, wage: null }).status).toBe('ask')
    expect(checkPay({ ...offer, weekdayHours: null }).status).toBe('ask')
    expect(checkPay({ ...offer, weekdayHours: null, wage: 9000 }).status).toBe('no')
  })
  it('asks about reduced training pay', () => {
    expect(checkPay({ ...offer, probation: true }).key).toBe('payProbation')
  })
})

describe('messages', () => {
  it('has text for every verdict the rules can return', async () => {
    const { en } = await import('./text')
    const source = (await import('./rules.ts?raw')).default
    const keys = [...source.matchAll(/'((?:job|hours|pay)[A-Z]\w+)'/g)].map((m) => m[1]).filter((k) => k !== 'hoursLaw' && k !== 'jobScams')
    expect(keys.length).toBeGreaterThan(20)
    expect(keys.filter((k) => !en.verdicts[k])).toEqual([])
    for (const job of ['delivery', 'construction', 'nightlife', 'sales', 'tutoring', 'teaching', 'warehouse']) {
      expect(en.verdicts[`job_${job}`]).toBeTruthy()
    }
  })
})

describe('monthly pay', () => {
  it('compares the ad with the legal minimum for the same hours', () => {
    // 25 h + 5 h holiday pay, 365 / 12 / 7 weeks a month
    expect(monthlyPay({ ...offer, weekdayHours: 25, wage: 11000, holidayPay: 'included' })).toEqual({ offered: 1195000, legal: 1395000 })
  })
  it('adds holiday pay only when the ad pays it on top', () => {
    expect(monthlyPay({ ...offer, weekdayHours: 25, wage: 11000, holidayPay: 'separate' })?.offered).toBe(1434000)
    expect(monthlyPay({ ...offer, weekdayHours: 25, wage: 11000, holidayPay: null })?.offered).toBe(1195000)
  })
  it('has no holiday pay under 15 hours', () => {
    expect(monthlyPay({ ...offer, weekdayHours: 10, wage: 11000 })).toEqual({ offered: 478000, legal: 465000 })
  })
  it('gives nothing when the pay or the hours are missing', () => {
    expect(monthlyPay({ ...offer, wage: null })).toBeNull()
    expect(monthlyPay({ ...offer, weekendHours: null })).toBeNull()
    expect(monthlyPay({ ...offer, weekdayHours: 0 })).toBeNull()
  })
})
