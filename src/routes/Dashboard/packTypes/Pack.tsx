import React from 'react'
import type { Pack as PackData } from 'types'
import styles from '../styles.module.scss'
import { MdDelete } from 'react-icons/md'
import { ContextMenuActions } from 'components/ContextMenu'
import { BiRename } from 'react-icons/bi'
import { formatDate } from '../../../utils'

import PackImage from './index'
import DeleteConfirmationDialog, {
  type DeleteConfirmationDialogHandle,
} from 'components/ConfirmationDialog/DeleteConfirmationDialog'
import { DashboardContext } from '../index'
import RenameDialog, { type RenameDialogHandle } from 'components/RenameDialog'
import { loadLocalPack, saveLocalPack } from 'localStorage/localPacks'

export default function Pack(props: { pack: PackData }) {
  const confDialogRef = React.useRef<DeleteConfirmationDialogHandle>(null)
  const renameDialog = React.useRef<RenameDialogHandle>(null)
  const dashboardActions = React.useContext(DashboardContext)
  const creationTime = formatDate(new Date(props.pack.creationTime))
  const contextMenuActions = React.useContext(ContextMenuActions)

  const handleOpenMenu = (e: React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>) => {
    contextMenuActions.open(e, [
      { name: 'Переименовать', icon: <BiRename />, action: () => handleRenamePack() },
      { name: 'Удалить', icon: <MdDelete />, action: () => handleDeletePack() },
    ])
  }

  const handleDeletePack = () => {
    confDialogRef.current
      ?.confirmPackDeletion(props.pack.uuid)
      .then(confirmed => confirmed && dashboardActions.reloadPacks())
  }

  const handleRenamePack = async () => {
    const newName = await new Promise<string | undefined>(resolve =>
      renameDialog.current?.askToRename(resolve, 'пак', props.pack.name)
    )
    if (newName !== undefined) {
      const pack = await loadLocalPack(props.pack.uuid)
      if (!pack) return
      await saveLocalPack({ ...pack, name: newName })
      dashboardActions.reloadPacks()
    }
  }

  return (
    <>
      <div
        className={[styles.packBase, styles.pack].join(' ')}
        onContextMenu={handleOpenMenu}
        role='button'
        tabIndex={0}
        onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleOpenMenu(e)}
      >
        <PackImage src={props.pack.logo} />
        <div className={styles.info}>
          <span className={styles.name}>{props.pack.name}</span>
          <span className={styles.time}>Создано: {creationTime}</span>
        </div>
      </div>
      <div
        role='presentation'
        onClick={e => e.stopPropagation()}
        onKeyDown={e => e.stopPropagation()}
      >
        <DeleteConfirmationDialog ref={confDialogRef} />
        <RenameDialog ref={renameDialog} />
      </div>
    </>
  )
}
