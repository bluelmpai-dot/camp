import { Segmented } from '../../components/ui/Segmented'
import { useSound } from './SoundProvider'

const OPTIONS = ['On', 'Off'] as const

export function SoundToggle() {
  const { soundOn, setSoundOn } = useSound()
  return (
    <div className="settings-row">
      <div className="row-main">
        <p className="t-body">Click sound</p>
        <p className="t-caption">A soft, creamy key press.</p>
      </div>
      <Segmented options={OPTIONS} value={soundOn ? 'On' : 'Off'} onChange={(v) => setSoundOn(v === 'On')} label="Click sound" />
    </div>
  )
}
