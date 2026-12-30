import type { ProvidedDragProps } from './Item'
import styles from './styles.module.scss'
import { MdDragHandle } from 'react-icons/md'

interface Props {
  provided: ProvidedDragProps
  className?: string
}

export default function Handle(props: Props) {
  return (
    <div
      className={[styles.handle, props.className].filter(Boolean).join(' ')}
      {...props.provided.dragHandleProps}
    >
      <MdDragHandle />
    </div>
  )
}
