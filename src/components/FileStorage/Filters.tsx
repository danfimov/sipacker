import React from 'react'
import type { Pack } from 'types'
import styles from './styles.module.scss'
import { MdFilterList, MdDelete } from 'react-icons/md'
import Stack from '@mui/material/Stack'
import FormControlLabel from '@mui/material/FormControlLabel'
import Checkbox from '@mui/material/Checkbox'
import Typography from '@mui/material/Typography'
import { ContextMenuActions } from 'components/ContextMenu'
import { deleteFilesOfPack, getDeletedPacks, getAllURIsFromPack } from 'localStorage/fileStorage'
import { useAppDispatch } from 'store/hooks'
import { fileUnlinked } from 'store/fileRenderingSlice'

export interface PackCheckbox {
  /** null — удалённые паки */
  uuid: string | null
  checked: boolean
}

interface Props {
  packs: (Pack | null)[]
  checkboxes: PackCheckbox[]
  onChange: (checkboxes: PackCheckbox[]) => void
  reloadPacks: () => void
}

export default function Filters(props: Props) {
  const contextMenuActions = React.useContext(ContextMenuActions)
  const dispatch = useAppDispatch()

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>, i: number) => {
    const checkboxes = [...props.checkboxes]
    checkboxes[i] = { ...checkboxes[i], checked: e.target.checked }
    props.onChange(checkboxes)
  }

  const handleOpenMenu = (uuid: string | null) => (e: React.MouseEvent<HTMLElement>) => {
    contextMenuActions.open(e, [
      {
        name: 'Удалить',
        icon: <MdDelete />,
        action: async () => {
          if (uuid === null) {
            const deletedPacks = await getDeletedPacks()
            await Promise.all(
              deletedPacks.map(async packUUID => {
                const fileURIs = await getAllURIsFromPack(packUUID)
                fileURIs.forEach(fileURI => dispatch(fileUnlinked({ fileURI })))
                await deleteFilesOfPack(packUUID)
              })
            )
          } else {
            const fileURIs = await getAllURIsFromPack(uuid)
            fileURIs.forEach(fileURI => dispatch(fileUnlinked({ fileURI })))
            await deleteFilesOfPack(uuid)
          }
          props.reloadPacks()
        },
      },
    ])
  }

  return (
    <Stack className={styles.filters}>
      <div className={styles.text}>
        <MdFilterList />
        <Typography variant='overline' color='text.secondary'>
          Фильтры
        </Typography>
      </div>
      {props.packs.map((pack, i) => (
        <FormControlLabel
          key={i}
          control={
            <Checkbox
              checked={Boolean(props.checkboxes[i]?.checked)}
              onChange={e => handleChange(e, i)}
            />
          }
          className={styles.checkbox}
          label={pack === null ? 'Удаленные паки' : pack.name}
          onContextMenu={handleOpenMenu(pack === null ? null : pack.uuid)}
        />
      ))}
    </Stack>
  )
}
