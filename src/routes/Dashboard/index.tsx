import React from 'react'
import styles from './styles.module.scss'

import { Create, Upload, ImportByURL, Loading, Pack } from './packTypes'
import { Link } from 'react-router'
import { loadLocalPacks } from '../../localStorage/localPacks'
import { useAppSelector } from 'store/hooks'
import type { Pack as PackData } from 'types'
import PackUploader, { type PackUploaderHandle } from './PackUploader'

export default function Dashboard() {
  return <LocalPacks />
}

export const DashboardContext = React.createContext<{ reloadPacks: () => void }>({
  reloadPacks: () => {},
})
function LocalPacks() {
  const dashboard = useAppSelector(state => state.dashboard)
  const [savedLocalPacks, setSavedLocalPacks] = React.useState<PackData[]>()
  const packUploaderRef = React.useRef<PackUploaderHandle>(null)

  const loadPacks = async () => {
    const packsUUID = await loadLocalPacks()
    const packs = packsUUID.sort((a, b) => a.creationTime - b.creationTime)
    setSavedLocalPacks(packs)
  }

  React.useEffect(() => {
    loadPacks()
  }, [])

  const contextActions = {
    reloadPacks: () => loadPacks(),
  }

  return (
    <div>
      <DashboardContext.Provider value={contextActions}>
        <div className={styles.packsList}>
          <PackBase type='create' />
          <PackBase type='upload' reloadPacks={loadPacks} />
          <PackBase type='importByURL' packUploaderRef={packUploaderRef} />
          {[...(dashboard?.uploading ?? [])].reverse().map(({ name }, i) => (
            <PackBase type='loading' name={name} key={i} />
          ))}
          {savedLocalPacks
            ? savedLocalPacks.map(pack => <PackBase type='pack' key={pack.uuid} pack={pack} />)
            : Array.from({ length: 5 }).map((_, i) => <PackBase type='loading' key={i} />)}
        </div>
        <PackUploader ref={packUploaderRef} />
      </DashboardContext.Provider>
    </div>
  )
}

type PackBaseProps =
  | { type: 'create' }
  | { type: 'upload'; reloadPacks: () => void }
  | { type: 'importByURL'; packUploaderRef: React.RefObject<PackUploaderHandle> }
  | { type: 'loading'; name?: string }
  | { type: 'pack'; pack: PackData }

function PackBase(props: PackBaseProps) {
  switch (props.type) {
    case 'create':
      return (
        <Link to='create'>
          <Create />
        </Link>
      )
    case 'pack':
      return (
        <Link to={`/pack/${props.pack.uuid}`}>
          <Pack pack={props.pack} />
        </Link>
      )
    case 'upload':
      return <Upload reloadPacks={props.reloadPacks} />
    case 'importByURL':
      return <ImportByURL packUploaderRef={props.packUploaderRef} />
    case 'loading':
      return <Loading name={props.name} />
  }
}
