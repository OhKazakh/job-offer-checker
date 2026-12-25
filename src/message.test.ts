import { describe, expect, it } from 'vitest'
import { employerMessage, QUESTIONS } from './message'
import { checkHours, checkJob, checkPay, type Offer, type Student } from './rules'
import { en } from './text'

const student: Student = { course: 'bachelor12', korean: 3, englishTrack: false, bonus: false, sixMonths: false }
const good: Offer = {
  job: 'food', agency: false, weekdayHours: 20, weekendHours: 0, wage: 13000, holidayPay: 'separate',
  probation: false, startDate: '2027-01-10',
}
const write = (o: Partial<Offer> = {}, s: Partial<Student> = {}) => {
  const st = { ...student, ...s }
  const offer = { ...good, ...o }
  return employerMessage(st, { job: checkJob(st, offer), hours: checkHours(st, offer), pay: checkPay(offer) })
}
const keys = (o: Partial<Offer> = {}, s: Partial<Student> = {}) => write(o, s)?.questions.map((q) => q.key)

describe('message to the employer', () => {
  it('asks only for the permit form when the offer is fine', () => {
    expect(keys()).toEqual(['permitForm'])
  })

  it.each([
    ['delivery work', { job: 'delivery' }, {}],
    ['a bar with hosts', { job: 'nightlife' }, {}],
    ['a factory below Korean level 4', { job: 'factory' }, {}],
    ['a language student in the first 6 months', {}, { course: 'language' }],
  ] as [string, Partial<Offer>, Partial<Student>][])('writes nothing for %s', (_, o, s) => {
    expect(write(o, s)).toBeNull()
  })

  it.each([
    ['unknown job', { job: null }, ['duties', 'permitForm']],
    ['agency', { agency: true }, ['directContract', 'permitForm']],
    ['warehouse', { job: 'warehouse' }, ['directContract', 'permitForm']],
    ['no hours, asked once', { weekdayHours: null, weekendHours: null }, ['schedule', 'permitForm']],
    ['no weekend hours', { weekendHours: null }, ['scheduleOnly', 'permitForm']],
    ['too many weekday hours', { weekdayHours: 30 }, ['fewerWeekdayHours', 'permitForm']],
    ['no pay', { wage: null }, ['wage', 'permitForm']],
    ['pay below the minimum', { wage: 9000 }, ['raiseToMinimum', 'permitForm']],
    ['training pay', { probation: true }, ['training', 'permitForm']],
    ['holiday pay not mentioned', { holidayPay: null }, ['holidayPay', 'permitForm']],
    ['holiday pay refused', { holidayPay: 'none' }, ['holidayPayOwed', 'permitForm']],
    ['holiday pay does not fit in the wage', { wage: 11000, holidayPay: 'included' }, ['holidayPayTooLow', 'permitForm']],
    ['wage only legal in 2026', { wage: 10400, startDate: '2026-12-28' }, ['raiseIn2027', 'permitForm']],
  ] as [string, Partial<Offer>, string[]][])('%s', (_, o, want) => {
    expect(keys(o)).toEqual(want)
  })

  it('counts weekends for a student below the Korean level', () => {
    expect(keys({ weekdayHours: 8, weekendHours: 8 }, { korean: 1 })).toEqual(['fewerHours', 'permitForm'])
  })

  it('asks a factory for its extra form', () => {
    expect(keys({ job: 'factory' }, { korean: 4 })).toEqual(['factoryForm', 'permitForm'])
  })

  it('puts the numbers and the visa in the Korean text', () => {
    const text = write({ weekdayHours: 30, wage: 9000 })!.korean
    expect(text).toContain('D-2')
    expect(text).toContain('주 25시간')
    expect(text).toContain('10,700원')
    expect(text).not.toMatch(/[{}]|undefined|NaN/)
    expect(write({}, { course: 'language', sixMonths: true })!.korean).toContain('D-4')
  })

  it('explains every question in English with the same numbers', () => {
    const slots = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()
    for (const [key, korean] of Object.entries(QUESTIONS)) {
      expect(en.questions[key as keyof typeof QUESTIONS], key).toBeTruthy()
      expect(slots(en.questions[key as keyof typeof QUESTIONS]), key).toEqual(slots(korean))
    }
  })
})
