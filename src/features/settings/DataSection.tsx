import { useId, useState, type ChangeEvent } from 'react'
import { Icon } from '../../components/ui/Icon'
import { createDemoState, createEmptyState } from '../../domain/seed'
import { useStore } from '../../state/StoreProvider'
import { backupFileName, downloadText, parseBackup, readFileText, serializeBackup } from './backup'
import { SettingsSection } from './SettingsSection'

type Notice = { readonly kind: 'done' | 'error'; readonly text: string } | null

function NoticeLine({ notice }: { notice: Notice }) {
  if (!notice) return null
  const error = notice.kind === 'error'
  return (
    <p className={error ? 'field-error' : 't-caption settings-status'} role={error ? 'alert' : 'status'}>
      {notice.text}
    </p>
  )
}

function useRestore(setNotice: (n: Notice) => void) {
  const { dispatch } = useStore()
  return async (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const result = parseBackup(await readFileText(file))
      if (!result.ok) {
        setNotice({ kind: 'error', text: result.reason })
        return
      }
      if (!window.confirm('Replace everything on this device with the backup? Your current entries will be lost.')) return
      dispatch({ type: 'state/replace', state: result.state })
      setNotice({ kind: 'done', text: `Restored ${file.name}.` })
    } catch (err) {
      console.error('[CAMP] Could not read the backup file', err)
      setNotice({ kind: 'error', text: "Couldn't read that file. Try downloading the backup again." })
    }
  }
}

export function DataSection() {
  const { state, dispatch } = useStore()
  const [notice, setNotice] = useState<Notice>(null)
  const inputId = useId()
  const restore = useRestore(setNotice)

  const download = () => {
    downloadText(serializeBackup(state), backupFileName(new Date()))
    setNotice({ kind: 'done', text: 'Backup downloaded. Keep it somewhere safe.' })
  }

  const loadSample = () => {
    if (!window.confirm('Replace everything with sample data? Your entries will be lost.')) return
    dispatch({ type: 'state/replace', state: createDemoState(new Date()) })
    setNotice({ kind: 'done', text: 'Sample data loaded.' })
  }

  const startEmpty = () => {
    if (!window.confirm('Clear all courses, tasks, spending and logs? This cannot be undone.')) return
    dispatch({ type: 'state/replace', state: createEmptyState(state.settings) })
    setNotice({ kind: 'done', text: 'Everything cleared. Your preferences were kept.' })
  }

  return (
    <SettingsSection
      id="data"
      description="Everything is stored only in this browser. Nothing is uploaded, so keep a backup before you switch devices."
    >
      <div className="settings-rows">
        <div className="settings-row">
          <div className="row-main">
            <p className="t-body">Backup</p>
            <p className="t-caption">A single .json file with your courses, tasks, spending and logs.</p>
          </div>
          <div className="settings-row-actions">
            <button type="button" className="btn btn-secondary pressable" onClick={download}>
              <Icon name="download" size={15} />
              Download backup
            </button>
            <label className="btn btn-secondary pressable file-button" htmlFor={inputId}>
              <Icon name="upload" size={15} />
              Restore from backup
            </label>
            <input id={inputId} className="sr-only" type="file" accept="application/json,.json" onChange={(e) => void restore(e)} />
          </div>
        </div>
        <div className="settings-row">
          <div className="row-main">
            <p className="t-body">Start over</p>
            <p className="t-caption">Try CAMP with sample data, or clear the board and keep only your preferences.</p>
          </div>
          <div className="settings-row-actions">
            <button type="button" className="btn btn-secondary pressable" onClick={loadSample}>
              Load sample data
            </button>
            <button type="button" className="btn btn-danger pressable" onClick={startEmpty}>
              Start empty
            </button>
          </div>
        </div>
      </div>
      <NoticeLine notice={notice} />
    </SettingsSection>
  )
}
