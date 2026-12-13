import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import { createClickPlayer, isSoundTarget, type ClickPlayer } from './clickPlayer'
import { readSoundOn, writeSoundOn } from './soundStorage'

interface SoundApi {
  readonly soundOn: boolean
  readonly setSoundOn: (on: boolean) => void
}

const SoundContext = createContext<SoundApi | null>(null)

/** Main (left / touch / pen) button only. */
const PRIMARY_BUTTON = 0

/**
 * Every click on a control makes a soft key sound: the press on the way down,
 * a quieter return on the way up. Keyboard activation (Enter / Space) plays the press.
 */
export function SoundProvider({ children, player }: { readonly children: ReactNode; readonly player?: ClickPlayer }) {
  const [soundOn, setOn] = useState(readSoundOn)
  const clicks = useMemo(() => player ?? createClickPlayer(), [player])

  const setSoundOn = useCallback((on: boolean) => {
    writeSoundOn(on)
    setOn(on)
  }, [])

  useEffect(() => {
    if (!soundOn) return
    let pressed = false
    const down = (event: PointerEvent) => {
      pressed = event.button === PRIMARY_BUTTON && isSoundTarget(event.target)
      if (pressed) clicks.play('press')
    }
    const up = () => {
      if (pressed) clicks.play('release')
      pressed = false
    }
    // detail 0 = the click came from the keyboard, not a pointer
    const keyClick = (event: MouseEvent) => {
      if (event.detail === 0 && isSoundTarget(event.target)) clicks.play('press')
    }
    document.addEventListener('pointerdown', down, true)
    document.addEventListener('pointerup', up, true)
    document.addEventListener('pointercancel', up, true)
    document.addEventListener('click', keyClick, true)
    return () => {
      document.removeEventListener('pointerdown', down, true)
      document.removeEventListener('pointerup', up, true)
      document.removeEventListener('pointercancel', up, true)
      document.removeEventListener('click', keyClick, true)
    }
  }, [soundOn, clicks])

  const value = useMemo(() => ({ soundOn, setSoundOn }), [soundOn, setSoundOn])
  return <SoundContext.Provider value={value}>{children}</SoundContext.Provider>
}

export function useSound(): SoundApi {
  const api = useContext(SoundContext)
  if (!api) throw new Error('useSound must be used inside SoundProvider')
  return api
}
