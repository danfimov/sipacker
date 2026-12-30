import React from 'react'
import type { Theme as ThemeData } from 'types'
import type { ListItemProps } from 'components/ItemsList'
import styles from './styles.module.scss'
import ItemContent from './Questions'
import Item from 'components/ItemsList/Item'
import { MdDelete, MdExpandMore } from 'react-icons/md'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import TextField from '@mui/material/TextField'
import ClickIsolator from 'components/ClickIsolator'
import Handle from 'components/ItemsList/Handle'
import DeleteConfirmationDialog, {
  type DeleteConfirmationDialogHandle,
} from 'components/ConfirmationDialog/DeleteConfirmationDialog'

interface Props extends ListItemProps<ThemeData> {
  /** draggableId of the expanded theme */
  expandId?: string
  setExpand: (draggableId?: string) => void
  handleRemoveTheme: (index: number) => void
  handleChangeThemeName: (index: number, name: string) => void
}

function Theme(props: Props) {
  const theme = props.item
  const expand = props.draggableId === props.expandId
  const [themeName, setThemeName] = React.useState(theme.name)
  const confDialogRef = React.useRef<DeleteConfirmationDialogHandle>(null)

  const handleDelete = (e: React.SyntheticEvent) => {
    e.stopPropagation()
    confDialogRef.current
      ?.confirmThemeDeletion()
      .then(confirmed => confirmed && props.handleRemoveTheme(props.index))
  }

  const handleChangeThemeName = (e: React.ChangeEvent<HTMLInputElement>) => {
    const newThemeName = e.target.value
    setThemeName(newThemeName)
    props.handleChangeThemeName(props.index, newThemeName)
  }

  return (
    <>
      <Item draggableId={props.draggableId}>
        {provided => (
          <Accordion
            expanded={expand}
            onChange={(_, isExpand) => props.setExpand(isExpand ? props.draggableId : undefined)}
          >
            <AccordionSummary expandIcon={<MdExpandMore />}>
              <div className={styles.toolbar}>
                <Handle provided={provided} />
                <ClickIsolator className={styles.name}>
                  <TextField
                    value={themeName}
                    label='Название темы'
                    variant='outlined'
                    onChange={handleChangeThemeName}
                    size='small'
                    fullWidth
                  />
                </ClickIsolator>
                <ClickIsolator>
                  <div
                    role='button'
                    aria-label='Удалить тему'
                    tabIndex={0}
                    onClick={handleDelete}
                    onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleDelete(e)}
                    className={styles.deleteBtn}
                  >
                    <MdDelete />
                  </div>
                </ClickIsolator>
              </div>
            </AccordionSummary>
            <AccordionDetails>
              <ItemContent theme={theme} themeIndex={props.index} />
            </AccordionDetails>
          </Accordion>
        )}
      </Item>
      <DeleteConfirmationDialog ref={confDialogRef} />
    </>
  )
}

export default Theme
