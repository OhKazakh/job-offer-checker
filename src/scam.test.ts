import { describe, expect, it } from 'vitest'
import { scamSigns } from './scam'
import { ru } from './ru'
import { en, SAMPLE_AD } from './text'

const keys = (ad: string) => scamSigns(ad).map((s) => s.verdict.key)

describe('scam signs', () => {
  it.each([
    ['고객에게 현금 수거 후 전달하는 업무', 'scamCash'],
    ['현금을 전달해 주시면 됩니다', 'scamCash'],
    ['입금된 돈을 인출하여 전달', 'scamCash'],
    ['간단한 환전 업무', 'scamCash'],
    ['통장 대여해 주실 분', 'scamAccount'],
    ['체크카드를 보내주세요', 'scamAccount'],
    ['계좌 비밀번호 필요', 'scamAccount'],
    ['근무 전 보증금 10만원 입금', 'scamMoney'],
    ['교육비 5만원을 먼저 납부', 'scamMoney'],
    ['신분증 사진을 카톡으로 보내주세요', 'scamId'],
    ['신분증 사본 전송', 'scamId'],
    ['단기 고수익 알바', 'scamHighPay'],
    ['고액알바 모집', 'scamHighPay'],
  ])('%s', (ad, key) => {
    expect(keys(ad)).toEqual([key])
    expect(en.verdicts[key] && ru.verdicts[key]).toBeTruthy()
  })

  it.each([
    '급여 통장사본, 신분증 지참',
    '초보 가능, 경력무관',
    '현금 계산 및 캐셔 업무',
    '보증금 없음',
    '교육비 전액 지원',
    '급여는 본인 계좌로 입금',
    '배달 없음, 택배 보내기 업무',
    SAMPLE_AD,
  ])('leaves an ordinary ad alone: %s', (ad) => expect(keys(ad)).toEqual([]))

  it('quotes the words in the ad', () => {
    expect(scamSigns('일급 20만원\n현금 수거 업무')[0].quote).toBe('현금 수거')
  })
  it('only asks about high pay, but refuses the rest', () => {
    expect(scamSigns('고수익')[0].verdict.status).toBe('ask')
    expect(scamSigns('통장 대여')[0].verdict.status).toBe('no')
  })
})
