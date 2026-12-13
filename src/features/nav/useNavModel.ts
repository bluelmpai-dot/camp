import { useMemo } from 'react'
import { focusOf } from '../../domain/focus'
import { useStore } from '../../state/StoreProvider'
import { navModel, type NavModel } from './sections'

export function useNavModel(): NavModel {
  const { state } = useStore()
  const focus = focusOf(state.settings)
  return useMemo(() => navModel(focus), [focus])
}
