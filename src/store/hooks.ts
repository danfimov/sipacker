import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from './index'
import type { Pack } from 'types'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

/** The open pack. Only for components inside the /pack/:packUUID route, where it is already loaded */
export function usePack(): Pack {
  const pack = useAppSelector(state => state.pack)
  if (!pack || pack === 'notFound') throw new Error('Pack is not loaded')
  return pack
}
