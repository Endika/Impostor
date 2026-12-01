import type { GameConfig } from '../../domain/game/types'
import { readJson, writeJson } from './storage'

const CONFIG_KEY = 'impostor.config'

export function loadConfig(): Partial<GameConfig> | null {
  return readJson(CONFIG_KEY) as Partial<GameConfig> | null
}

export function saveConfig(config: GameConfig): void {
  writeJson(CONFIG_KEY, config)
}
