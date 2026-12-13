/** Whether this browser has finished (or skipped) the first-run guide. */
export const TOUR_KEY = 'student-dashboard:tour'
const DONE = 'done'

export function readTourDone(storage: Storage = window.localStorage): boolean {
  try {
    return storage.getItem(TOUR_KEY) === DONE
  } catch (error) {
    // Storage blocked: don't nag on every visit, just skip the guide.
    console.warn('[student-dashboard] Could not read the guide setting.', error)
    return true
  }
}

export function writeTourDone(storage: Storage = window.localStorage): void {
  try {
    storage.setItem(TOUR_KEY, DONE)
  } catch (error) {
    console.warn('[student-dashboard] Could not save the guide setting.', error)
  }
}
