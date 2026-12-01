import { nextUsedWords } from '../../domain/content/usedWordCycle'
import type { LocaleCode } from '../../domain/game/types'
import { readJson, writeJson } from './storage'

const keyFor = (locale: LocaleCode): string => `impostor.usedWords.${locale}`

export function loadUsedWords(locale: LocaleCode): string[] {
  const parsed = readJson(keyFor(locale))
  return Array.isArray(parsed) ? parsed.filter((w): w is string => typeof w === 'string') : []
}

export function addUsedWord(locale: LocaleCode, word: string, pool: string[]): void {
  writeJson(keyFor(locale), nextUsedWords(loadUsedWords(locale), word, pool))
}
