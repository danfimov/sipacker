import React from 'react'
import { useAppDispatch, usePack } from 'store/hooks'
import { useLocation } from 'react-router'
import { uuidRegex } from '../../../consts'
import { saveLocalPack } from 'localStorage/localPacks'
import clone from 'just-clone'
import NotFound404 from 'components/NotFound404'
import { reorder } from 'utils'
import type { DragResult } from 'components/ItemsList'
import type { Round, Theme } from 'types'
import RoundTable from './RoundTable'
import ThemesEditing from './ThemesEditing'
import EditingToolbar from 'components/EditingToolbar'
import InfoDialog from 'components/InfoDialog'
import { loadPack } from 'store/packSlice'

function RoundThemes() {
  const route = useLocation()
  const roundIndex = Number(
    route.pathname.split(new RegExp(`/pack/${uuidRegex}/rounds/`), 2)[1]?.replace(/\/$/, '')
  )
  const [expand, setExpand] = React.useState<string>()
  const [editing, setEditing] = React.useState(false)

  const dispatch = useAppDispatch()
  const pack = usePack()

  const round: Round | undefined = pack.rounds[roundIndex - 1]
  const [themes, setThemes] = React.useState<Theme[]>(round?.themes ?? [])

  const handleAddTheme = async (name: string) => {
    const roundThemes = [...themes]
    roundThemes.push({ name, id: Date.now(), questions: [] }) // eslint-disable-line react-hooks/purity
    updateThemes(roundThemes)
  }

  const onDragEnd = (result: DragResult) => {
    const items = reorder(themes, result.source.index, result.destination.index)
    updateThemes(items)
  }

  const updateThemes = (items: Theme[]) => {
    setThemes(items)
    return updateRound({ themes: items })
  }

  const handleSaveSettings = ({ type, info }: Pick<Round, 'type' | 'info'>) =>
    updateRound({ type, info })

  const updateRound = async (patch: Partial<Round>) => {
    const newPack = clone(pack)
    Object.assign(newPack.rounds[roundIndex - 1], patch)
    await saveLocalPack(newPack)
    dispatch(loadPack(newPack))
  }

  const handleRemoveTheme = (index: number) => {
    const roundThemes = [...themes]
    roundThemes.splice(index, 1)
    updateThemes(roundThemes)
  }

  const handleChangeTheme = (index: number, patch: Partial<Theme>) => {
    updateThemes(themes.map((theme, i) => (i === index ? { ...theme, ...patch } : theme)))
  }

  React.useEffect(() => {
    if (round) setThemes(round.themes)
  }, [round])

  if (!round) return <NotFound404 />

  return (
    <div>
      <EditingToolbar
        showButton={Boolean(themes.length)}
        onSwitch={() => setEditing(!editing)}
        editing={editing}
        heading={`Темы и вопросы раунда ${round.name}`}
      >
        <InfoDialog title='Настройки раунда' value={round} withType onSave={handleSaveSettings} />
      </EditingToolbar>
      {themes.length && !editing ? (
        <RoundTable themes={themes} />
      ) : (
        <ThemesEditing
          themes={themes}
          onDragEnd={onDragEnd}
          expand={expand}
          setExpand={setExpand}
          handleAddTheme={handleAddTheme}
          handleRemoveTheme={handleRemoveTheme}
          handleChangeTheme={handleChangeTheme}
        />
      )}
    </div>
  )
}

export default RoundThemes
