import { describe, expect, it } from 'vitest'
import { tidy } from './screenshot'
import { readAd } from './readAd'

describe('text read from a screenshot', () => {
  it.each([
    ['시급 12.500원', '시급 12,500원'],
    ['시급 12 000원', '시급 12,000원'],
    ['11100 ~ 15:00', '11:00 ~ 15:00'],
    ['급여             시급 12500원', '급여 시급 12500원'],
    ['직종\n\n \n서비스\n', '직종\n서비스'],
  ])('repairs %j', (read, tidied) => expect(tidy(read)).toBe(tidied))

  it.each(['시급 12,500원', '일 7.5시간 근무', '010.1234.5678', '10:00 ~ 14:00', '월 2 100,000원'])('leaves %j alone', (text) =>
    expect(tidy(text)).toBe(text))

  it.each([
    ['11,000 lost a digit', '시급 1,000원'],
    ['the comma in 12,500 became a digit', '시급 122500원'],
    ['the comma in 9,500 became a digit', '시급 92500원'],
  ])('asks for the wage when %s', (_, text) => expect(readAd(text).wage).toBeNull())
})
