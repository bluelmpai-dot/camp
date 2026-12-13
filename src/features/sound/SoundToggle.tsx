import { Segmented } from '../../components/ui/Segmented'
import { useSound } from './SoundProvider'

const OPTIONS = ['On', 'Off'] as const

export function SoundToggle() {
  const { soundOn, setSoundOn } = useSound()
  return (
    <div className="appearance-mode">
      <p className="field-label">Click sound</p>
      <Segmented options={OPTIONS} value={soundOn ? 'On' : 'Off'} onChange={(v) => setSoundOn(v === 'On')} label="Click sound" />
      <p className="t-caption">A soft, creamy key press on every click.</p>
    </div>
  )
}
