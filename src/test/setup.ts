import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { MotionGlobalConfig } from 'motion/react'
import { afterEach } from 'vitest'

// Motion settles at once in tests, so rows that animate out are gone when a test looks
MotionGlobalConfig.skipAnimations = true

// Vitest runs without globals, so Testing Library cannot register this itself.
afterEach(() => cleanup())
