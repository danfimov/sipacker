import type { ReactNode } from 'react'
import styles from './styles.module.scss'
import { GrCircleQuestion } from 'react-icons/gr'
import Tooltip from '@mui/material/Tooltip'
import IconButton from '@mui/material/IconButton'

export default function WithHint(props: { hint: ReactNode; children: ReactNode }) {
  return (
    <div className={styles.hint}>
      {props.children}
      <Tooltip title={props.hint}>
        <IconButton>
          <GrCircleQuestion />
        </IconButton>
      </Tooltip>
    </div>
  )
}
