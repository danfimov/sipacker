import React from 'react'
import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import {
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import Typography from '@mui/material/Typography'
import listStyles from './styles.module.scss'

export interface DragResult {
  source: { index: number }
  destination: { index: number }
}

export interface ListItemProps<T> {
  index: number
  draggableId: string
  item: T
}

interface Props<T extends object, P extends object> {
  droppableClassName?: string
  /** Дополнительные пропсы для каждого itemComponent */
  draggableProps: P
  list: T[]
  itemComponent: React.ComponentType<ListItemProps<T> & P>
  noItemsLabel: string
  onDragEnd: (result: DragResult) => void
}

let lastId = 0

/**
 * Идентификаторы элементов списка. Элемент узнаётся по _id или по ссылке, а если объект
 * пересоздан (переименование, сохранение пака) — по позиции, чтобы поле ввода не теряло фокус
 */
function assignIds<T extends object>(list: T[], previousList: T[], previousIds: string[]) {
  const known = new Map(previousList.map((item, i) => [item, previousIds[i]]))
  const kept = new Set(list.map(item => known.get(item)))
  return list.map((item, i) => {
    if ('_id' in item && typeof item._id === 'string') return item._id
    const id = known.get(item)
    if (id) return id
    const sameLength = list.length === previousList.length
    if (sameLength && !kept.has(previousIds[i])) return previousIds[i]
    return `item-${++lastId}`
  })
}

function useStableIds<T extends object>(list: T[]) {
  const [state, setState] = React.useState(() => ({ list, ids: assignIds(list, [], []) }))
  if (state.list === list) return state.ids
  const ids = assignIds(list, state.list, state.ids)
  setState({ list, ids })
  return ids
}

export default function ItemsList<T extends object, P extends object>(props: Props<T, P>) {
  const items = useStableIds(props.list)

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  )

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event

    if (!over || active.id === over.id) {
      return
    }

    // Find source and destination indices
    const oldIndex = items.indexOf(String(active.id))
    const newIndex = items.indexOf(String(over.id))

    if (oldIndex !== -1 && newIndex !== -1) {
      // Call the original onDragEnd with react-beautiful-dnd compatible format
      props.onDragEnd({
        source: { index: oldIndex },
        destination: { index: newIndex },
      })
    }
  }

  const ItemComponent = props.itemComponent

  return (
    <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
      <SortableContext items={items} strategy={verticalListSortingStrategy}>
        <div className={props.droppableClassName}>
          {props.list.length > 0 ? (
            props.list.map((item, i) => {
              return (
                <ItemComponent
                  key={items[i]}
                  index={i}
                  draggableId={items[i]}
                  item={item}
                  {...props.draggableProps}
                />
              )
            })
          ) : (
            <Typography variant='body1' gutterBottom className={listStyles.noItems}>
              {props.noItemsLabel}
            </Typography>
          )}
        </div>
      </SortableContext>
    </DndContext>
  )
}
