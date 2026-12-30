import React from 'react'
import styles from './styles.module.scss'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import IconButton from '@mui/material/IconButton'
import DialogContent from '@mui/material/DialogContent'
import { MdClose } from 'react-icons/md'
import Filters, { type PackCheckbox } from './Filters'
import { loadLocalPacks } from 'localStorage/localPacks'
import { getDeletedPacks } from 'localStorage/fileStorage'
import List, { type ListHandle } from './List'
import type { FileType, Pack } from 'types'
import Tabs from '@mui/material/Tabs'
import Tab from '@mui/material/Tab'
import Upload from './Upload/'

/** fileURI of the selected file */
type SelectCallback = (fileURI: string) => void

export interface FileStorageHandle {
  open(packUUID: string, acceptableType: FileType, callback: SelectCallback): void
}

export type StorageTab = 'added' | 'upload'

const noop = () => {}

const FileStorage = React.forwardRef<FileStorageHandle>((_props, ref) => {
  const [tab, setTab] = React.useState<StorageTab>('added')
  const [open, setOpen] = React.useState(false)
  const [callback, setCallback] = React.useState<SelectCallback>(() => noop)
  const [packs, setPacks] = React.useState<(Pack | null)[]>([])
  const [packUUID, setPackUUID] = React.useState('')
  const [checkboxes, setCheckboxes] = React.useState<PackCheckbox[]>([])
  const [acceptableType, setAcceptableType] = React.useState<FileType>()
  const listRef = React.useRef<ListHandle>(null)

  const handleClose = () => {
    setOpen(false)
    setCallback(() => noop)
  }

  const handleSelect = (selectedFile: string) => {
    handleClose()
    setTimeout(() => callback(selectedFile), 1)
  }

  const loadPacks = async () => {
    // null: group of files from deleted packs
    const packs: (Pack | null)[] = await loadLocalPacks()
    const deletedPacks = await getDeletedPacks()
    if (deletedPacks.length) packs.push(null)
    setPacks(packs)
    setCheckboxes(
      packs.map(pack => {
        const packUUID = pack && pack.uuid
        const checked = checkboxes.find(({ uuid }) => uuid === packUUID)?.checked
        return {
          uuid: packUUID,
          checked: checked !== undefined ? checked : pack !== null,
        }
      })
    )
  }

  React.useImperativeHandle(ref, () => ({
    async open(packUUID, acceptableType, callback) {
      setCallback(() => callback)
      await loadPacks()
      setOpen(true)
      setPackUUID(packUUID)
      setAcceptableType(acceptableType)
    },
  }))

  const filteredPacks: Record<string, string | undefined> = Object.fromEntries(
    checkboxes
      .filter(cb => cb.checked)
      .map(checkedPack => [
        checkedPack.uuid,
        checkedPack.uuid === null
          ? 'Удаленные паки'
          : packs.find(pack => pack?.uuid === checkedPack.uuid)?.name,
      ])
  )

  React.useEffect(() => listRef.current?.reset(), [checkboxes])

  return (
    <Dialog open={open} onClose={handleClose}>
      <DialogTitle className={styles.title}>
        <span>Хранилище файлов</span>
        <IconButton
          onClick={handleClose}
          className={styles.close}
          sx={{ color: theme => theme.palette.grey[500] }}
        >
          <MdClose />
        </IconButton>
      </DialogTitle>
      <DialogContent className={styles.dialog}>
        <Tabs
          value={tab}
          variant='fullWidth'
          onChange={(_, tab: StorageTab) => setTab(tab)}
          textColor='inherit'
          className={styles.tabs}
        >
          <Tab label='Добавленные' value='added' />
          <Tab label='Загрузить' value='upload' />
        </Tabs>
        {tab === 'added' && (
          <div className={styles.files}>
            <Filters
              packs={packs}
              checkboxes={checkboxes}
              onChange={setCheckboxes}
              reloadPacks={loadPacks}
            />
            <List
              ref={listRef}
              packs={filteredPacks}
              handleSelect={handleSelect}
              acceptableType={acceptableType}
            />
          </div>
        )}
        {tab === 'upload' && <Upload packUUID={packUUID} setTab={setTab} />}
      </DialogContent>
    </Dialog>
  )
})

FileStorage.displayName = 'FileStorage'
export default FileStorage
