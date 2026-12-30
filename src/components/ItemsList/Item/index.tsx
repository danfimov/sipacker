import type { ReactNode } from 'react'
import { useSortable } from '@dnd-kit/sortable'
import Card from '@mui/material/Card'
import styles from './styles.module.scss'

type SortableListeners = ReturnType<typeof useSortable>['listeners']

export interface ProvidedDragProps {
  dragHandleProps: SortableListeners
}

interface Props {
  draggableId: string
  className?: string
  children: (provided: ProvidedDragProps) => ReactNode
}

export default function Item(props: Props) {
  const { listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: props.draggableId,
  })

  const style = {
    transform: transform ? `translate(0px, ${transform.y}px)` : undefined,
    transition,
    opacity: isDragging ? 0.5 : 1,
  }

  return (
    <Card className={[props.className, styles.item].join(' ')} ref={setNodeRef} style={style}>
      {props.children({ dragHandleProps: listeners })}
    </Card>
  )
}
