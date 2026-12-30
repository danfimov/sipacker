import styles from './styles.module.scss'
import IconButton from '@mui/material/IconButton'
import { MdEdit, MdDone } from 'react-icons/md'
import Typography from '@mui/material/Typography'

interface Props {
  showButton: boolean
  editing: boolean
  onSwitch: () => void
  heading: string
  children?: React.ReactNode
}

export default function EditingToolbar(props: Props) {
  return (
    <div className={styles.toolbar}>
      <h2 className={styles.text}>{props.heading}</h2>
      {props.showButton && props.editing && (
        <>
          <Typography color='text.secondary' className={styles.hint}>
            Все изменения сохраняются автоматически
          </Typography>
        </>
      )}
      {props.children}
      {props.showButton && (
        <IconButton onClick={props.onSwitch}>{props.editing ? <MdDone /> : <MdEdit />}</IconButton>
      )}
    </div>
  )
}
