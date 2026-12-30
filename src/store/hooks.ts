import { useDispatch, useSelector } from 'react-redux'
import type { AppDispatch, RootState } from './index'
import type { Pack } from 'types'

export const useAppDispatch = useDispatch.withTypes<AppDispatch>()
export const useAppSelector = useSelector.withTypes<RootState>()

/** Открытый пак. Только для компонентов внутри маршрута /pack/:packUUID, где он уже загружен */
export function usePack(): Pack {
  const pack = useAppSelector(state => state.pack)
  if (!pack || pack === 'notFound') throw new Error('Пак не загружен')
  return pack
}
