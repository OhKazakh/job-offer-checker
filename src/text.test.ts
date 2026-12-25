import { describe, expect, it } from 'vitest'
import { ru } from './ru'
import { en, pickLanguage } from './text'

const flat = (value: unknown, path = ''): [string, string][] =>
  typeof value === 'string' ? [[path, value]] : Object.entries(value as object).flatMap(([k, v]) => flat(v, `${path}.${k}`))
const slots = (s: string) => [...s.matchAll(/\{\w+\}/g)].map((m) => m[0]).sort()

describe('Russian', () => {
  const russian = new Map(flat(ru))

  it('has every English text and nothing extra', () => {
    expect([...russian.keys()].sort()).toEqual(flat(en).map(([k]) => k).sort())
  })

  it('uses the same numbers and is really in Russian', () => {
    for (const [key, english] of flat(en)) {
      expect(slots(russian.get(key)!), key).toEqual(slots(english))
      if (/[a-z]/i.test(english)) expect(russian.get(key), key).toMatch(/[а-яё]/i)
    }
  })
})

it('starts in Russian only when the browser prefers it', () => {
  expect(pickLanguage(['ru-RU', 'en'])).toBe('ru')
  expect(pickLanguage(['kk-KZ', 'ru', 'en'])).toBe('ru')
  expect(pickLanguage(['en-US', 'ru'])).toBe('en')
  expect(pickLanguage(['ko-KR'])).toBe('en')
})
