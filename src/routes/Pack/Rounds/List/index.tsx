import React from 'react'
import styles from './styles.module.scss'
import Round from './Round'
import { reorder } from 'utils'
import type { Round as RoundData } from 'types'
import AddItem from 'components/ItemsList/AddItem'
import { useAppDispatch, usePack } from 'store/hooks'
import { saveLocalPack } from 'localStorage/localPacks'
import ItemsList, { type DragResult } from 'components/ItemsList'
import EditingToolbar from 'components/EditingToolbar'
import { loadPack } from 'store/packSlice'

function RoundsList() {
  const dispatch = useAppDispatch()
  const pack = usePack()
  const [rounds, setRounds] = React.useState<RoundData[]>([])
  const [editing, setEditing] = React.useState(false)

  React.useEffect(() => setRounds(pack.rounds), [pack.rounds])

  const handleAddRound = async (name: string) => {
    const packRounds = [...pack.rounds]
    packRounds.push({ name, themes: [] })
    updateRounds(packRounds)
  }

  const handleRemoveRound = (index: number) => {
    const packRounds = [...pack.rounds]
    packRounds.splice(index, 1)
    updateRounds(packRounds)
  }

  const onDragEnd = (result: DragResult) => {
    const items = reorder(rounds, result.source.index, result.destination.index)
    updateRounds(items)
  }

  const handleSwitchEditing = () => {
    setEditing(!editing)
  }

  const handleRoundNameChange = (e: React.ChangeEvent<HTMLInputElement>, index: number) => {
    const namesList = [...rounds]
    namesList[index] = { ...namesList[index], name: e.target.value }
    updateRounds(namesList)
  }

  const updateRounds = async (items: RoundData[]) => {
    setRounds(items)
    const newPack = { ...pack, rounds: items }
    await saveLocalPack(newPack)
    dispatch(loadPack(newPack))
  }

  const names = rounds.map(pack => pack.name)

  return (
    <div className={styles.rounds}>
      <EditingToolbar
        showButton={Boolean(rounds.length)}
        onSwitch={handleSwitchEditing}
        editing={editing}
        heading='Раунды пака'
      />
      <ItemsList
        onDragEnd={onDragEnd}
        droppableClassName={styles.droppable}
        itemComponent={Round}
        draggableProps={{
          pack,
          editing,
          handleRemoveRound: handleRemoveRound,
          handleRoundNameChange: handleRoundNameChange,
          roundNamesTextInput: names,
        }}
        list={rounds}
        noItemsLabel='Еще нет раундов'
      />
      <AddItem onAdd={handleAddRound} inputLabel='Название раунда' buttonLabel='Добавить раунд' />
    </div>
  )
}

export default RoundsList
