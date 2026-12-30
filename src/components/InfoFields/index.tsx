import styles from './styles.module.scss'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import type { Info } from 'types'

interface Props {
  value?: Info
  onChange: (info: Info) => void
}

/** Authors, sources and comments of a round, theme or question */
export default function InfoFields({ value = {}, onChange }: Props) {
  const list = (name: 'authors' | 'sources', label: string) => (
    <Autocomplete
      multiple
      freeSolo
      autoSelect
      options={[] as string[]}
      value={value[name] ?? []}
      onChange={(_, items) => onChange({ ...value, [name]: items })}
      renderInput={props => (
        <TextField {...props} label={label} placeholder='Нажмите Enter, чтобы добавить' />
      )}
    />
  )
  const comment = (name: 'comments' | 'showmanComments', label: string) => (
    <TextField
      label={label}
      value={value[name] ?? ''}
      onChange={e => onChange({ ...value, [name]: e.target.value })}
      multiline
      fullWidth
    />
  )

  return (
    <div className={styles.fields}>
      {comment('comments', 'Комментарий для игроков')}
      {comment('showmanComments', 'Комментарий для ведущего')}
      {list('authors', 'Авторы')}
      {list('sources', 'Источники')}
    </div>
  )
}
