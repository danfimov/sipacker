import React from 'react'
import type { Pack, Round as RoundData } from 'types'
import type { ListItemProps } from 'components/ItemsList'
import styles from './styles.module.scss'
import CardContent from '@mui/material/CardContent'
import CardActionArea from '@mui/material/CardActionArea'
import { darkTheme } from '../../../../App'
import { Link } from 'react-router'
import { MdDelete } from 'react-icons/md'
import IconButton from '@mui/material/IconButton'
import TextField from '@mui/material/TextField'
import Item from 'components/ItemsList/Item'
import DeleteConfirmationDialog, {
  type DeleteConfirmationDialogHandle,
} from 'components/ConfirmationDialog/DeleteConfirmationDialog'
import Typography from '@mui/material/Typography'
import Handle from 'components/ItemsList/Handle'
import { ContextMenuActions } from 'components/ContextMenu'

interface Props extends ListItemProps<RoundData> {
  pack: Pack
  editing: boolean
  handleRemoveRound: (index: number) => void
  roundNamesTextInput: string[]
  handleRoundNameChange: (e: React.ChangeEvent<HTMLInputElement>, index: number) => void
}

export default function Round(props: Props) {
  const confirmationDialogRef = React.useRef<DeleteConfirmationDialogHandle>(null)
  const contextMenuActions = React.useContext(ContextMenuActions)

  const handleRemoveRound = async () => {
    if (!(await confirmationDialogRef.current?.confirmRoundDeletion())) return
    props.handleRemoveRound(props.index)
  }

  const handleOpenMenu = (e: React.MouseEvent<HTMLElement>) => {
    contextMenuActions.open(e, [
      { name: 'Удалить', icon: <MdDelete />, action: () => handleRemoveRound() },
    ])
  }

  return (
    <Item draggableId={props.draggableId} className={styles.cardOfRound}>
      {provided => (
        <>
          <Handle provided={provided} className={props.editing ? undefined : styles.handleHidden} />
          {!props.editing ? (
            <Link
              to={`/pack/${props.pack.uuid}/rounds/${props.index + 1}`}
              className={styles.link}
              onContextMenu={handleOpenMenu}
            >
              <CardActionArea>
                <ItemContent {...props} />
              </CardActionArea>
            </Link>
          ) : (
            <div className={styles.item}>
              <ItemContent {...props} />
              <Toolbar handleRemoveRound={handleRemoveRound} />
            </div>
          )}
          <DeleteConfirmationDialog ref={confirmationDialogRef} />
        </>
      )}
    </Item>
  )
}

function ItemContent(props: Props) {
  const round = props.item

  return (
    <CardContent style={{ paddingBottom: darkTheme.spacing(2) }} className={styles.flex1}>
      {props.editing ? (
        <TextField
          value={props.roundNamesTextInput[props.index]}
          label='Название раунда'
          variant='outlined'
          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
            props.handleRoundNameChange(e, props.index)
          }
          size='small'
          className={styles.inputField}
        />
      ) : (
        <Typography variant='body2' color='text.secondary' className={styles.flex2}>
          Раунд {props.index + 1}. {round.name}
          {round.type === 'final' && ' (финал)'}
        </Typography>
      )}
    </CardContent>
  )
}

function Toolbar(props: { handleRemoveRound: () => void }) {
  return (
    <IconButton onClick={props.handleRemoveRound} className={styles.delete}>
      <MdDelete />
    </IconButton>
  )
}
