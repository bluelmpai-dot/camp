import { describe, expect, it, vi } from 'vitest'
import { KEY_SOUND_MS, renderKeySound } from './keySound'
import { createClickPlayer, isSoundTarget } from './clickPlayer'
import { readSoundOn, SOUND_KEY, writeSoundOn } from './soundStorage'

const RATE = 48000

const rms = (samples: Float32Array, from: number, to: number) => {
  let sum = 0
  for (let i = from; i < to; i++) sum += samples[i] * samples[i]
  return Math.sqrt(sum / (to - from))
}

const zeroCrossingsPerSecond = (samples: Float32Array, rate: number, until: number) => {
  let crossings = 0
  for (let i = 1; i < until; i++) if (Math.sign(samples[i]) !== Math.sign(samples[i - 1])) crossings += 1
  return crossings / (until / rate)
}

/** The "average pitch" of a sound: how fast it changes from sample to sample. Hiss and clack push it up. */
const brightnessHz = (samples: Float32Array, rate: number) => {
  let energy = 0
  let change = 0
  for (let i = 1; i < samples.length; i++) {
    energy += samples[i] * samples[i]
    change += (samples[i] - samples[i - 1]) ** 2
  }
  return (Math.sqrt(change / energy) * rate) / (2 * Math.PI)
}

describe('renderKeySound', () => {
  it('renders a short press that never clips', () => {
    const press = renderKeySound(RATE, { kind: 'press', seed: 1 })
    expect(press.length).toBe(Math.round((RATE * KEY_SOUND_MS) / 1000))
    const peak = press.reduce((max, s) => Math.max(max, Math.abs(s)), 0)
    expect(peak).toBeGreaterThan(0.5)
    expect(peak).toBeLessThanOrEqual(1)
  })

  it('is a quick thock that dies away, not a ring', () => {
    const press = renderKeySound(RATE, { kind: 'press', seed: 2 })
    const fifth = Math.floor(press.length / 5)
    expect(rms(press, press.length - fifth, press.length)).toBeLessThan(rms(press, 0, fifth) * 0.05)
  })

  it('sounds creamy: low and muffled, with no sharp high click', () => {
    const press = renderKeySound(RATE, { kind: 'press', seed: 3 })
    // A bright clicky switch crosses zero thousands of times a second; a muffled thock does not
    expect(zeroCrossingsPerSecond(press, RATE, Math.floor(press.length / 2))).toBeLessThan(2500)
  })

  it('starts round, not with a hard edge', () => {
    for (const kind of ['press', 'release'] as const) {
      const sound = renderKeySound(RATE, { kind, seed: 5 })
      const peak = sound.reduce((max, s) => Math.max(max, Math.abs(s)), 0)
      // A snap is all in the first fraction of a millisecond
      const opening = sound.subarray(0, Math.round(RATE * 0.0003)).reduce((max, s) => Math.max(max, Math.abs(s)), 0)
      expect(opening).toBeLessThan(peak * 0.1)
    }
  })

  it('is smooth, with no scratchy hiss: most of its energy sits low', () => {
    for (const kind of ['press', 'release'] as const) {
      expect(brightnessHz(renderKeySound(RATE, { kind, seed: 6 }), RATE)).toBeLessThan(650)
    }
  })

  it('still has a small, clean click on top of the thock', () => {
    // Without the tick the sound would be a dull thud near the body pitch
    expect(brightnessHz(renderKeySound(RATE, { kind: 'press', seed: 6 }), RATE)).toBeGreaterThan(250)
  })

  it('makes the same sound for the same seed and a slightly different one otherwise', () => {
    const a = renderKeySound(RATE, { kind: 'press', seed: 7 })
    expect(renderKeySound(RATE, { kind: 'press', seed: 7 })).toEqual(a)
    expect(renderKeySound(RATE, { kind: 'press', seed: 8 })).not.toEqual(a)
  })

  it('lets the key come back up more quietly than it went down', () => {
    const press = renderKeySound(RATE, { kind: 'press', seed: 4 })
    const release = renderKeySound(RATE, { kind: 'release', seed: 4 })
    expect(rms(release, 0, release.length)).toBeLessThan(rms(press, 0, press.length))
  })
})

function fakeAudio() {
  const started: number[] = []
  const context = {
    sampleRate: RATE,
    state: 'running',
    currentTime: 0,
    destination: {},
    resume: vi.fn(() => Promise.resolve()),
    createBuffer: vi.fn((_channels: number, length: number) => ({ copyToChannel: vi.fn(), length })),
    createBufferSource: vi.fn(() => ({ buffer: null, playbackRate: { value: 1 }, connect: vi.fn(), start: () => started.push(1) })),
    createGain: vi.fn(() => ({ gain: { value: 1 }, connect: vi.fn() })),
  }
  return { context, started }
}

describe('createClickPlayer', () => {
  it('waits for the first click to make audio, then reuses it', () => {
    const { context, started } = fakeAudio()
    const make = vi.fn(() => context as unknown as AudioContext)
    const player = createClickPlayer(make)
    expect(make).not.toHaveBeenCalled()
    player.play('press')
    player.play('release')
    expect(make).toHaveBeenCalledTimes(1)
    expect(started).toHaveLength(2)
  })

  it('wakes audio that the browser suspended', () => {
    const { context } = fakeAudio()
    context.state = 'suspended'
    createClickPlayer(() => context as unknown as AudioContext).play('press')
    expect(context.resume).toHaveBeenCalled()
  })

  it('stays silent, and never breaks the click, when audio is unavailable', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const player = createClickPlayer(() => {
      throw new Error('no audio')
    })
    expect(() => {
      player.play('press')
      player.play('press')
    }).not.toThrow()
    expect(warn).toHaveBeenCalledTimes(1)
    warn.mockRestore()
  })
})

describe('isSoundTarget', () => {
  it('clicks on controls make a sound; plain text and disabled controls do not', () => {
    document.body.innerHTML = `
      <button id="b"><span id="inner">Go</span></button>
      <a id="a" href="#x">Link</a>
      <input id="c" type="checkbox" />
      <button id="d" disabled>Off</button>
      <p id="p">Text</p>`
    const el = (id: string) => document.getElementById(id)
    expect(isSoundTarget(el('inner'))).toBe(true)
    expect(isSoundTarget(el('a'))).toBe(true)
    expect(isSoundTarget(el('c'))).toBe(true)
    expect(isSoundTarget(el('d'))).toBe(false)
    expect(isSoundTarget(el('p'))).toBe(false)
    expect(isSoundTarget(null)).toBe(false)
  })
})

describe('sound setting', () => {
  it('is on until it is turned off, and remembers the choice', () => {
    window.localStorage.removeItem(SOUND_KEY)
    expect(readSoundOn()).toBe(true)
    writeSoundOn(false)
    expect(readSoundOn()).toBe(false)
    writeSoundOn(true)
    expect(readSoundOn()).toBe(true)
  })

  it('stays quiet if the setting cannot be read', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const broken = {
      getItem: () => {
        throw new Error('blocked')
      },
    } as unknown as Storage
    expect(readSoundOn(broken)).toBe(false)
    warn.mockRestore()
  })
})
