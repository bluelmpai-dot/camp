/** Whether clicks make the key sound on this device. On unless someone turns it off. */
export const SOUND_KEY = 'student-dashboard:sound'
const OFF = 'off'
const ON = 'on'

export function readSoundOn(storage: Storage = window.localStorage): boolean {
  try {
    return storage.getItem(SOUND_KEY) !== OFF
  } catch (error) {
    // Storage blocked: stay quiet rather than make noise nobody can switch off.
    console.warn('[student-dashboard] Could not read the click sound setting.', error)
    return false
  }
}

export function writeSoundOn(on: boolean, storage: Storage = window.localStorage): void {
  try {
    storage.setItem(SOUND_KEY, on ? ON : OFF)
  } catch (error) {
    console.warn('[student-dashboard] Could not save the click sound setting.', error)
  }
}
