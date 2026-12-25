import { describe, expect, it } from 'vitest'
import { isOnlyLink, readAd } from './readAd'

describe('readAd', () => {
  it('reads a full ad', () => {
    const r = readAd(`[카페 알바 모집]
시급: 11,000원 (주휴수당 별도)
근무요일: 월~금
근무시간: 18:00~22:00
업무: 홀서빙, 음료 제조`)
    expect(r).toMatchObject({
      job: 'food', agency: false, wage: 11000, holidayPay: 'separate', weekdayHours: 20, weekendHours: 0,
    })
    expect(r.found.wage).toBe('시급: 11,000원')
  })

  it.each([
    ['시급 10,700원', 10700],
    ['시급 10700', 10700],
    ['시급 1만 1천원', 11000],
    ['시급 1만1500원', 11500],
    ['시급 1.2만원', 12000],
    ['시급 12,000~13,000원', 12000],
    ['11,500원/시간', 11500],
    ['시급 협의', null],
    ['월급 2,500,000원', null],
    ['시급 협의 (월 2,000,000원 가능)', null],
    ['2027년 최저시급 지급', null],
  ])('wage: %s', (text, wage) => {
    expect(readAd(text).wage).toBe(wage)
  })

  it.each([
    ['월,수,금 18시~22시', 12, 0],
    ['화/목 오후 6시~10시', 8, 0],
    ['토,일 10:00~18:00', 0, 16],
    ['주말 10:00-15:30', 0, 11],
    ['평일 오전 9시 30분 ~ 오후 1시', 17.5, 0],
    ['금토 22:00~02:00', 4, 4],
    ['금~일 18:00~23:00', 5, 10],
    ['매일 18:00~20:00', 10, 4],
    ['월~금 18:00~22:00\n토,일 12:00~18:00', 20, 12],
    ['월~금 09:00~18:00 (휴게시간 1시간)', 40, 0],
    ['월~금 09:00~14:30 휴게 30분', 25, 0],
    ['월~금까지 18:00~22:00', 20, 0],
    ['월요일, 수요일 13:00~17:00', 8, 0],
  ])('hours: %s', (text, weekday, weekend) => {
    expect(readAd(text)).toMatchObject({ weekdayHours: weekday, weekendHours: weekend, daysUnknown: false })
  })

  it.each([
    ['주 3일 18:00~22:00', 12],
    ['주5일, 하루 4시간', 20],
    ['주 20시간 근무', 20],
  ])('treats unnamed days as weekdays and says so: %s', (text, weekday) => {
    expect(readAd(text)).toMatchObject({ weekdayHours: weekday, weekendHours: 0, daysUnknown: true })
  })

  it.each(['근무시간 협의', '월~금 근무', '18:00~22:00', '월 200만원 18:00~22:00', '1월 5일부터 18:00~22:00',
    '월~금 오전 09:00~13:00, 오후 14:00~18:00 중 택1'])(
    'leaves unclear hours empty: %s', (text) => {
      expect(readAd(text)).toMatchObject({ weekdayHours: null, weekendHours: null })
    },
  )

  it('does not read opening hours as work hours', () => {
    expect(readAd('영업시간 월~일 10:00~22:00\n근무 토,일 12:00~17:00')).toMatchObject({ weekdayHours: 0, weekendHours: 10 })
  })

  it.each([
    ['배달 라이더 모집', 'delivery'],
    ['편의점 야간 알바', 'store'],
    ['한식당 주방보조', 'food'],
    ['건설현장 보조', 'construction'],
    ['노래방 카운터', 'nightlife'],
    ['화장품 공장 포장', 'factory'],
    ['물류센터 상하차', 'warehouse'],
    ['초등 영어 과외', 'tutoring'],
    ['영어학원 강사', 'teaching'],
    ['식당 서빙 (배달 없음)', 'food'],
    ['좋은 분을 찾습니다', null],
  ])('job: %s', (text, job) => {
    expect(readAd(text).job).toBe(job)
  })

  it('does not choose when the ad matches several kinds of job', () => {
    expect(readAd('치킨집 홀서빙 및 배달')).toMatchObject({ job: null, jobOptions: ['delivery', 'food'] })
  })

  it.each([
    ['주휴수당 포함', 'included'],
    ['시급 13,000원(주휴포함)', 'included'],
    ['주휴수당 지급', 'separate'],
    ['주휴수당 없음', 'none'],
    ['주휴수당 미지급', 'none'],
    ['식사 제공', null],
  ])('holiday pay: %s', (text, holidayPay) => {
    expect(readAd(text).holidayPay).toBe(holidayPay)
  })

  it('spots agencies and training pay', () => {
    expect(readAd('OO아웃소싱 파견직')).toMatchObject({ agency: true })
    expect(readAd('수습 3개월 90%')).toMatchObject({ probation: true })
    expect(readAd('수습기간 없음')).toMatchObject({ probation: false })
  })

  it('finds nothing in empty or foreign text', () => {
    for (const text of ['', '   ', 'Hello, looking for a barista']) {
      expect(readAd(text)).toMatchObject({ job: null, wage: null, weekdayHours: null, holidayPay: null })
      expect(readAd(text).found).toEqual({})
    }
  })
})

describe('a pasted link', () => {
  it.each(['https://www.albamon.com/jobs/detail/123', 'www.daangn.com/kr/jobs/abc', '[당근알바] 카페 알바 https://www.daangn.com/kr/jobs/abc'])('%s', (ad) =>
    expect(isOnlyLink(ad)).toBe(true))
  it.each(['', '카페 알바', '카페 홀서빙 모집합니다. 월~금 17:00~22:00, 시급 11,000원, 주휴수당 별도 지급 https://example.com'])('not a link: %s', (ad) =>
    expect(isOnlyLink(ad)).toBe(false))
})
