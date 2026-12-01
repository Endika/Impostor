import { defineConfig, mergeConfig } from 'vitest/config'
import base from '../vitest.config'

// Instrumented code runs the game-flow tests far slower than vitest's 5 s default allows.
export default mergeConfig(base, defineConfig({ test: { testTimeout: 60_000 } }))
