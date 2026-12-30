import React from 'react'
import Dialog from '@mui/material/Dialog'
import DialogTitle from '@mui/material/DialogTitle'
import DialogContent from '@mui/material/DialogContent'
import DialogActions from '@mui/material/DialogActions'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import { MdSettings } from 'react-icons/md'
import InfoFields from 'components/InfoFields'
import type { Info } from 'types'

interface Settings {
  /** Only rounds have a type */
  type?: string
  info?: Info
}

interface Props {
  title: string
  value: Settings
  withType?: boolean
  onSave: (settings: Settings) => void
}

const roundTypes: Record<string, string> = { '': 'Обычный', final: 'Финал' }

/** A button that opens the settings of a round or a theme */
export default function InfoDialog({ title, value, withType, onSave }: Props) {
  const [draft, setDraft] = React.useState<Settings>()
  const close = () => setDraft(undefined)

  const handleSave = () => {
    if (draft) onSave(draft)
    close()
  }

  const type = draft?.type ?? ''

  return (
    <>
      {/* A div, because the button is also placed inside an accordion header */}
      <IconButton
        component='div'
        aria-label={title}
        title={title}
        onClick={() => setDraft({ type: value.type, info: value.info })}
      >
        <MdSettings />
      </IconButton>
      <Dialog open={Boolean(draft)} onClose={close} fullWidth maxWidth='sm'>
        <DialogTitle>{title}</DialogTitle>
        <DialogContent>
          {withType && (
            <TextField
              select
              fullWidth
              label='Тип раунда'
              slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
              margin='normal'
              value={type}
              onChange={e => setDraft({ ...draft, type: e.target.value || undefined })}
              helperText='В финале игроки убирают темы по одной и отвечают на вопрос оставшейся'
            >
              {Object.entries({ ...(type && { [type]: type }), ...roundTypes }).map(
                ([id, label]) => (
                  <MenuItem key={id} value={id}>
                    {label}
                  </MenuItem>
                )
              )}
            </TextField>
          )}
          <div style={{ paddingTop: 10 }}>
            <InfoFields
              owner={withType ? 'round' : 'theme'}
              value={draft?.info}
              onChange={info => setDraft({ ...draft, info })}
            />
          </div>
        </DialogContent>
        <DialogActions>
          <Button onClick={close}>Отмена</Button>
          <Button onClick={handleSave}>Сохранить</Button>
        </DialogActions>
      </Dialog>
    </>
  )
}
