import { renderKeySound, type KeyStroke } from './keySound'

/** A few takes of each stroke, picked at random, so a run of clicks sounds like a real keyboard. */
const TAKES = 4
/** Loud enough to feel, quiet enough to sit under music. */
const VOLUME = 0.18
/** Tiny extra pitch wobble on top of the takes (±). */
const RATE_JITTER = 0.03

const INTERACTIVE =
  'button, a[href], input, select, textarea, summary, label, [role="button"], [role="tab"], [role="radio"], [role="option"]'

/** True when the click landed on something you can use (and that is not disabled). */
export function isSoundTarget(target: EventTarget | null): boolean {
  if (!(target instanceof Element)) return false
  const control = target.closest(INTERACTIVE)
  if (!control) return false
  return !control.matches(':disabled') && control.getAttribute('aria-disabled') !== 'true'
}

export interface ClickPlayer {
  readonly play: (stroke: KeyStroke) => void
}

/** Returns null where the browser has no Web Audio (the app then stays silent). */
type MakeContext = () => AudioContext | null

const defaultContext: MakeContext = () => (typeof AudioContext === 'undefined' ? null : new AudioContext())

interface Ready {
  readonly context: AudioContext
  readonly takes: Record<KeyStroke, readonly AudioBuffer[]>
}

function prepare(context: AudioContext): Ready {
  const render = (kind: KeyStroke) =>
    Array.from({ length: TAKES }, (_, seed) => {
      const samples = renderKeySound(context.sampleRate, { kind, seed: seed + 1 })
      const buffer = context.createBuffer(1, samples.length, context.sampleRate)
      buffer.copyToChannel(samples, 0)
      return buffer
    })
  return { context, takes: { press: render('press'), release: render('release') } }
}

/**
 * Plays the key sound. Audio is only created on the first click (browsers
 * allow it then), and any failure leaves the app silent, never broken.
 */
export function createClickPlayer(makeContext: MakeContext = defaultContext): ClickPlayer {
  let ready: Ready | null = null
  let unavailable = false

  const ensure = (): Ready | null => {
    if (ready || unavailable) return ready
    try {
      const context = makeContext()
      if (!context) {
        unavailable = true
        return null
      }
      ready = prepare(context)
    } catch (error) {
      unavailable = true
      console.warn('[student-dashboard] Click sound is unavailable here.', error)
    }
    return ready
  }

  const play = (stroke: KeyStroke) => {
    const audio = ensure()
    if (!audio) return
    try {
      start(audio, stroke)
    } catch (error) {
      console.warn('[student-dashboard] Could not play the click sound.', error)
    }
  }

  return { play }
}

function start({ context, takes }: Ready, stroke: KeyStroke) {
  if (context.state === 'suspended') {
    context.resume().catch((error: unknown) => console.warn('[student-dashboard] Could not wake audio for the click sound.', error))
  }
  const options = takes[stroke]
  const source = context.createBufferSource()
  source.buffer = options[Math.floor(Math.random() * options.length)]
  source.playbackRate.value = 1 + (Math.random() * 2 - 1) * RATE_JITTER
  const gain = context.createGain()
  gain.gain.value = VOLUME
  source.connect(gain)
  gain.connect(context.destination)
  source.start()
}
