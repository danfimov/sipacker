import styles from './styles.module.scss'
import Autocomplete from '@mui/material/Autocomplete'
import TextField from '@mui/material/TextField'
import type { Info } from 'types'

interface Props {
  /** Defines when the game shows the comments */
  owner: 'round' | 'theme' | 'question'
  value?: Info
  onChange: (info: Info) => void
}

const hints = {
  round: 'Показывается в начале раунда',
  theme: 'Показывается вместе с темой, до вопроса',
  question: 'Показывается в конце вопроса, после правильного ответа',
}
const showmanHints = {
  round: 'Сохраняется в паке, но во время игры не показывается',
  theme: 'Сохраняется в паке, но во время игры не показывается',
  question: 'Ведущий видит его в начале вопроса',
}

/** Authors, sources and comments of a round, theme or question */
export default function InfoFields({ owner, value = {}, onChange }: Props) {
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
  const comment = (name: 'comments' | 'showmanComments', label: string, hint: string) => (
    <TextField
      label={label}
      helperText={hint}
      value={value[name] ?? ''}
      onChange={e => onChange({ ...value, [name]: e.target.value })}
      multiline
      fullWidth
    />
  )

  return (
    <div className={styles.fields}>
      {comment('comments', 'Комментарий для игроков', hints[owner])}
      {comment('showmanComments', 'Комментарий для ведущего', showmanHints[owner])}
      {list('authors', 'Авторы')}
      {list('sources', 'Источники')}
    </div>
  )
}
