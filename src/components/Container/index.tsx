import React from 'react'
import { useLocation } from 'react-router'
import styles from './styles.module.scss'
import { useAppDispatch } from 'store/hooks'
import { loadLocalPack } from '../../localStorage/localPacks'
import { loadPack } from 'store/packSlice'

function Container(props: React.PropsWithChildren) {
  const dispatch = useAppDispatch()
  const route = useLocation()

  const routeChanged = React.useCallback(
    async (pathParts: string[]) => {
      if (pathParts[0] === 'pack') {
        const packUUID = pathParts[1]
        const pack = await loadLocalPack(packUUID)
        dispatch(loadPack(pack ?? 'notFound'))
      }
    },
    [dispatch]
  )

  React.useEffect(() => {
    routeChanged(route.pathname.split('/').filter(String))
  }, [route, routeChanged])

  return <div className={styles.container}>{props.children}</div>
}

export default Container
