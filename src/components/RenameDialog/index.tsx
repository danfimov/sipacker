import React from 'react'
import Button from '@mui/material/Button'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import MuiDialog from '@mui/material/Dialog'
import TextField from '@mui/material/TextField'

/** newName не передаётся, если пользователь отменил переименование */
type RenameCallback = (newName?: string) => void

export interface RenameDialogHandle {
  askToRename(callback: RenameCallback, subject: string, oldName: string): void
}

const RenameDialog = React.forwardRef<RenameDialogHandle>((_props, ref) => {
  const [open, setOpen] = React.useState(false)
  const [callback, setCallback] = React.useState<RenameCallback>(() => () => {})
  const [subject, setSubject] = React.useState('')
  const [oldName, setOldName] = React.useState('')
  const [value, setValue] = React.useState('')

  React.useImperativeHandle(ref, () => ({
    askToRename(callback, subject, oldName) {
      setCallback(() => callback)
      setSubject(subject)
      setOldName(oldName)
      setValue(oldName)
      setOpen(true)
    },
  }))

  const handleCancel = () => {
    setOpen(false)
    callback()
  }

  const handleRename = () => {
    setOpen(false)
    callback(value)
  }

  return (
    <MuiDialog maxWidth='xs' open={open} onClose={handleCancel}>
      <DialogTitle>Переименовать {subject}</DialogTitle>
      <DialogContent>
        <TextField
          label='Новое имя'
          placeholder={oldName}
          variant='outlined'
          value={value}
          onChange={e => setValue(e.target.value)}
          style={{ marginTop: 15 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={handleCancel} color='primary'>
          Отмена
        </Button>
        <Button onClick={handleRename} color='primary' disabled={!value.length}>
          Переименовать
        </Button>
      </DialogActions>
    </MuiDialog>
  )
})

RenameDialog.displayName = 'RenameDialog'

export default RenameDialog
