import { expect, it } from 'vitest'
import { markAd } from './marks'
import { readAd } from './readAd'
import { SAMPLE_AD } from './text'

const marked = (ad: string, quotes: string[] = []) =>
  markAd(ad, readAd(ad).found, quotes).filter((p) => p.at).map((p) => [p.at, p.text])

it('marks the words each answer comes from, in the order of the ad', () => {
  expect(marked(SAMPLE_AD)).toEqual([
    ['job', '치킨'], ['hours', '월~금'], ['hours', '17:00~22:00'], ['pay', '시급: 11,000원'], ['pay', '주휴수당 포함'],
  ])
})

it('never changes the ad itself', () => {
  for (const ad of [SAMPLE_AD, '', '안녕하세요', '시급 １１,０００원 월～금 17:00～22:00 홀서빙'])
    expect(markAd(ad, readAd(ad).found, []).map((p) => p.text).join('')).toBe(ad)
})

it('marks scam words and drops marks that overlap them', () => {
  const ad = '현금 수거 업무, 현금 수거'
  expect(markAd(ad, { job: '수거' }, ['현금 수거'])).toEqual([
    { text: '현금 수거', at: 'scam' }, { text: ' 업무, 현금 수거' },
  ])
})
