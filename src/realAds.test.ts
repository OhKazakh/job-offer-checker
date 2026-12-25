import { describe, expect, it } from 'vitest'
import { readAd } from './readAd'

// Made-up lines that repeat the layouts real listings use.
const hours = (text: string) => {
  const r = readAd(text)
  return r.weekdayHours === null ? null : [r.weekdayHours, r.weekendHours, r.daysUnknown]
}

describe('layouts from real listings', () => {
  it.each([
    ['same shift written twice', '근무요일\n월, 수, 금\n근무시간\n14:00 ~ 18:30\n조건: 주 3일 / 14시 00분~ 18시 30분', [13.5, 0, false]],
    ['half of the day in brackets', '(오전) 10시 00분 ~ (오후) 3시 00분\n주 5일 근무', [25, 0, true]],
    ['noon', '(오전) 9시 00분 ~ (정오) 12시 00분\n주 5일 근무', [15, 0, true]],
    ['break given as clock times', '화요일부터 일요일까지\n(오후) 5시 00분 ~ (오후) 9시 30분\n휴게 시간\n17시00분~17시30분', [16, 8, false]],
    ['a break on its own is not a shift', '주 5일\n휴게시간 12:00~13:00', null],
    ['stated weekly total', '주 소정근로시간\n: 20시간\n(오전) 10시 00분 ~ (오후) 3시 00분\n주 5일 근무', [20, 0, true]],
    ['stated total after a help text', '주 소정근로시간\n도움말\n1주 동안 일하기로 정한 시간\n: 20시간\n10:00 ~ 15:00\n주 5일 근무', [20, 0, true]],
    ['paid hours given next to the times', '주 2일 근무 (토,일) 09:00~ 17:30 / 일 7.5시간 근무', [0, 15, false]],
    ['a break is not taken off paid hours', '월, 수, 금 / 하루 5시간\n휴게 30분', [15, 0, false]],
    ['every day listed as negotiable', '월, 화, 수, 목, 금, 토, 일 (협의 가능)\n10:00 ~ 14:00', null],
    ['some days listed as negotiable', '월, 수, 금 (협의 가능)\n10:00 ~ 14:00', [12, 0, false]],
    ['weekday or weekend shifts with a stated total', '주중 : 09:00~15:00, 주말 : 09:00~16:00, 주 14시간 이내\n주 2일 근무', [14, 0, true]],
    ['choice of crews with a stated total', 'A조: 목·금 10:00~16:00 / 토 10:00~14:30\nB조: 토 11:30~16:00 / 일·월 10:00~16:00\n실근로 주 15시간', [15, 0, true]],
    ['holiday pay condition is not the schedule', '주 15시간 이상 근무 시 주휴수당 지급', null],
    ['shorter weeks on request are not the schedule', '주 10시간도 가능', null],
    ['fewer days in the text than in the header', '월, 화, 수, 목, 금, 토\n11:00 ~ 19:00\n주 2~3일 근무', null],
  ])('hours: %s', (_, text, want) => {
    expect(hours(text)).toEqual(want)
  })

  it.each([
    ['시급 20,000원\n시급: 15,000~20,000원', 15000],
    ['환산 시급 약 13,000원', 13000],
    ['최저시급 10,320원 이상\n시급 12,000원', 12000],
  ])('wage: %s', (text, want) => {
    expect(readAd(text).wage).toBe(want)
  })

  it.each([
    ['경리사무원 모집', 'office'],
    ['고객 상담, 번역 업무', 'office'],
    ['음식점 홀서빙, 매장 정리', 'food'],
    ['휴대폰 매장 판매', 'store'],
    ['쇼핑몰 택배 포장', 'warehouse'],
    ['택배물품포장원', 'warehouse'],
    ['택배 배송 및 포장', 'delivery'],
  ])('job: %s', (text, want) => {
    expect(readAd(text)).toMatchObject({ job: want, jobOptions: [] })
  })

  it('asks which kind of bar it is', () => {
    expect(readAd('위스키바 매장 직원, 홀서빙')).toMatchObject({ job: null, jobOptions: ['nightlife', 'food'] })
    expect(readAd('칵테일바 직원')).toMatchObject({ job: null, jobOptions: ['nightlife', 'food'] })
  })
})
