import styles from './styles.module.scss'
import AddItem from 'components/ItemsList/AddItem'
import ItemsList, { type DragResult } from 'components/ItemsList'
import ThemeComponent from './Theme'
import type { Theme } from 'types'

interface Props {
  onDragEnd: (result: DragResult) => void
  themes: Theme[]
  expand?: string
  setExpand: (draggableId?: string) => void
  handleAddTheme: (name: string) => void
  handleRemoveTheme: (index: number) => void
  handleChangeTheme: (index: number, patch: Partial<Theme>) => void
}

export default function ThemesEditing(props: Props) {
  return (
    <>
      <ItemsList
        onDragEnd={props.onDragEnd}
        list={props.themes}
        draggableProps={{
          setExpand: props.setExpand,
          handleRemoveTheme: props.handleRemoveTheme,
          handleChangeTheme: props.handleChangeTheme,
          expandId: props.expand,
        }}
        noItemsLabel='Еще нет созданных тем'
        itemComponent={ThemeComponent}
      />
      <AddItem
        onAdd={props.handleAddTheme}
        inputLabel='Название темы'
        buttonLabel='Добавить тему'
        className={styles.addTheme}
      />
    </>
  )
}
