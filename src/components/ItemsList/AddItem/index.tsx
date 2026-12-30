import React from 'react'
import styles from './styles.module.scss'
import { MdCancel, MdAdd, MdDone } from 'react-icons/md'
import cx from 'classnames'
import Button from '@mui/material/Button'
import InputLabel from '@mui/material/InputLabel'
import FormControl from '@mui/material/FormControl'
import OutlinedInput from '@mui/material/OutlinedInput'
import InputAdornment from '@mui/material/InputAdornment'
import IconButton from '@mui/material/IconButton'

interface AddItemProps {
  onAdd: (name: string) => void
  inputLabel: string
  buttonLabel: string
  className?: string
}

export default function AddItem(props: AddItemProps) {
  const [addingItem, setAddingItem] = React.useState(false)

  return (
    <div className={[styles.addItem, props.className].join(' ')}>
      <ItemName
        setAddingItem={setAddingItem}
        handleAddItem={props.onAdd}
        className={cx(styles.button, { [styles.expand]: addingItem })}
        addingItem={addingItem}
        label={props.inputLabel}
      />
      <div className={cx([styles.button, styles.addButtonOuter], { [styles.expand]: !addingItem })}>
        <Button
          variant='contained'
          startIcon={<MdAdd />}
          onClick={() => setAddingItem(true)}
          className={styles.addButton}
        >
          {props.buttonLabel}
        </Button>
      </div>
    </div>
  )
}

interface ItemNameProps {
  setAddingItem: (adding: boolean) => void
  handleAddItem: (name: string) => void
  className?: string
  addingItem: boolean
  label: string
}

function ItemName(props: ItemNameProps) {
  const [value, setValue] = React.useState('')
  const outlinedInput = React.useRef<HTMLInputElement>(null)

  const handleDone = () => {
    props.setAddingItem(false)
    if (value.length) {
      props.handleAddItem(value)
      setValue('')
    }
  }

  React.useEffect(() => {
    props.addingItem && outlinedInput.current?.focus()
  }, [props.addingItem])

  return (
    <FormControl variant='outlined' className={props.className}>
      <InputLabel size='small'>{props.label}</InputLabel>
      <OutlinedInput
        label={props.label}
        size='small'
        type='text'
        value={value}
        onChange={e => setValue(e.target.value)}
        onKeyDown={e => e.key === 'Enter' && handleDone()}
        style={{ paddingRight: 0 }}
        inputRef={outlinedInput}
        endAdornment={
          <InputAdornment position='end'>
            <IconButton onClick={handleDone}>
              {!value.length ? <MdCancel /> : <MdDone />}
            </IconButton>
          </InputAdornment>
        }
      />
    </FormControl>
  )
}
