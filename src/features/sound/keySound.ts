/**
 * A soft, "creamy" mechanical key, synthesised so no audio file ships with the app:
 * a round, low thock (lubed switch in a dampened case) with a small, clean click
 * on top. No noise at all, so there is no hiss or scratch, and a rounded onset
 * so it never snaps.
 */
export type KeyStroke = 'press' | 'release'

export interface KeySoundOptions {
  readonly kind: KeyStroke
  /** Small differences per seed so repeated clicks don't sound machine-gunned. */
  readonly seed: number
}

export const KEY_SOUND_MS = 90

/** Rounded (raised-cosine) onset; long enough to take the snap off, short enough to stay clicky. */
const ATTACK_S = 0.0028
/** The click's own, quicker onset, so it lands just ahead of the thock. */
const TICK_ATTACK_S = 0.0015
/** Two gentle low-pass stages over the whole sound smooth any remaining edge. */
const SMOOTHING_HZ = 2600
const PEAK = 0.9

interface Voice {
  /** Fundamental of the thock (Hz), how far it settles as the key bottoms out, and how long it rings. */
  readonly bodyHz: number
  readonly bodyDrop: number
  readonly bodyDecayS: number
  /** A soft, hollow overtone that makes it "creamy" rather than a plain thud. */
  readonly warmHz: number
  readonly warmDecayS: number
  readonly warmLevel: number
  /** The click: a clean, very short damped tone instead of a burst of noise. */
  readonly tickHz: number
  readonly tickDecayS: number
  readonly tickLevel: number
  /** Overall loudness relative to a press. */
  readonly level: number
}

const VOICES: Record<KeyStroke, Voice> = {
  press: {
    bodyHz: 150,
    bodyDrop: 0.15,
    bodyDecayS: 0.02,
    warmHz: 340,
    warmDecayS: 0.011,
    warmLevel: 0.35,
    tickHz: 1350,
    tickDecayS: 0.0032,
    tickLevel: 0.85,
    level: 1,
  },
  release: {
    bodyHz: 210,
    bodyDrop: 0.1,
    bodyDecayS: 0.011,
    warmHz: 430,
    warmDecayS: 0.007,
    warmLevel: 0.3,
    tickHz: 1550,
    tickDecayS: 0.0024,
    tickLevel: 0.6,
    level: 0.35,
  },
}

/** Pitch spread between seeds (±). */
const PITCH_SPREAD = 0.05
const LEVEL_SPREAD = 0.1

/** Small, fast, seeded PRNG (mulberry32): the same seed always gives the same click. */
function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const onset = (t: number, attackS: number) => (t >= attackS ? 1 : 0.5 - 0.5 * Math.cos((Math.PI * t) / attackS))
const envelope = (t: number, decayS: number, attackS = ATTACK_S) => onset(t, attackS) * Math.exp(-t / decayS)

/** Two one-pole low-pass stages, in place over a fresh array. */
function smooth(samples: Float32Array<ArrayBuffer>, sampleRate: number): Float32Array<ArrayBuffer> {
  const k = 1 - Math.exp((-2 * Math.PI * SMOOTHING_HZ) / sampleRate)
  const out = new Float32Array(samples.length)
  let a = 0
  let b = 0
  for (let i = 0; i < samples.length; i++) {
    a += k * (samples[i] - a)
    b += k * (a - b)
    out[i] = b
  }
  return out
}

/** Renders one key stroke as mono samples in -1..1. */
export function renderKeySound(sampleRate: number, { kind, seed }: KeySoundOptions): Float32Array<ArrayBuffer> {
  const voice = VOICES[kind]
  const random = seededRandom(seed)
  const pitch = 1 + (random() * 2 - 1) * PITCH_SPREAD
  const level = voice.level * (1 - random() * LEVEL_SPREAD)
  const length = Math.round((sampleRate * KEY_SOUND_MS) / 1000)

  const raw = new Float32Array(length)
  let bodyPhase = 0
  for (let i = 0; i < length; i++) {
    const t = i / sampleRate
    const bodyHz = voice.bodyHz * pitch * (1 - voice.bodyDrop * (1 - Math.exp(-t / voice.bodyDecayS)))
    bodyPhase += (2 * Math.PI * bodyHz) / sampleRate
    raw[i] =
      Math.sin(bodyPhase) * envelope(t, voice.bodyDecayS) +
      voice.warmLevel * Math.sin(2 * Math.PI * voice.warmHz * pitch * t) * envelope(t, voice.warmDecayS) +
      voice.tickLevel * Math.sin(2 * Math.PI * voice.tickHz * pitch * t) * envelope(t, voice.tickDecayS, TICK_ATTACK_S)
  }

  const smoothed = smooth(raw, sampleRate)
  const peak = smoothed.reduce((max, s) => Math.max(max, Math.abs(s)), 0) || 1
  const gain = (PEAK * level) / peak
  return smoothed.map((s) => s * gain)
}
