import React from 'react'
import clone from 'just-clone'
import { v4 as uuidv4 } from 'uuid'
import styles from './styles.module.scss'
import Typography from '@mui/material/Typography'
import ItemsList, { type DragResult } from 'components/ItemsList'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import Tooltip from '@mui/material/Tooltip'
import ScenarioEvent from './ScenarioEvent'
import {
  MdImage,
  MdMusicNote,
  MdVideocam,
  MdShortText,
  MdRecordVoiceOver,
  MdFlag,
  MdCode,
  MdUnfoldMore,
  MdUnfoldLess,
} from 'react-icons/md'
import { reorder } from 'utils'
import type { ScenarioEvent as ScenarioEventData, Placement, ScenarioEventType } from 'types'
import { scenarioHint } from './hints'
import WithHint from './WithHint'
import { useAppDispatch, usePack } from 'store/hooks'
import { useParams } from 'react-router'
import { saveLocalPack } from 'localStorage/localPacks'
import { loadPack } from 'store/packSlice'

export interface ScenarioHandle {
  getScenario(): ScenarioEventData[]
}

interface Props {
  newQuestion: boolean
  newQuestionScenario: ScenarioEventData[]
  setNewQuestionScenario: (scenario: ScenarioEventData[]) => void
}

const Scenario = React.forwardRef<ScenarioHandle, Props>(
  ({ newQuestion, newQuestionScenario, setNewQuestionScenario }, ref) => {
    const [scenario, setScenario] = React.useState<ScenarioEventData[]>([])
    const [initialized, setInitialized] = React.useState(false)
    const [scenarioUpdateTimeout, setScenarioUpdateTimeout] =
      React.useState<ReturnType<typeof setTimeout>>()
    const [expandAll, setExpandAll] = React.useState<boolean>(() => {
      const saved = localStorage.getItem('sipacker_scenario_expand_all')
      return saved ? JSON.parse(saved) : false
    })
    const params = useParams()
    const dispatch = useAppDispatch()
    const pack = usePack()
    const round = params.roundIndex
    const questionPrice = params.questionPrice
    const questions = pack.rounds[Number(round) - 1].themes[Number(params.themeIndex) - 1].questions
    const question = newQuestion
      ? null
      : questions.find(({ price }) => price === Number(questionPrice))
    React.useEffect(() => {
      if (newQuestion) {
        setScenario(newQuestionScenario)
        setInitialized(true)
        return
      }
      if (!question?.scenario) {
        setInitialized(true)
        return
      }
      const withIds = clone(question.scenario).map(event => ({
        ...event,
        _id: event._id ?? uuidv4(),
      }))
      setScenario(withIds)
      setInitialized(true)
    }, [question?.scenario, newQuestion, newQuestionScenario])

    const handleExpandAllChange = (newValue: boolean) => {
      setExpandAll(newValue)
      localStorage.setItem('sipacker_scenario_expand_all', JSON.stringify(newValue))
    }

    const updateQuestionScenario = React.useCallback(
      async (scenario: ScenarioEventData[]) => {
        if (newQuestion) {
          setNewQuestionScenario(scenario)
          return
        }
        const currentPack = clone(pack)
        const roundIdx = Number(params.roundIndex) - 1
        const questions =
          currentPack.rounds[roundIdx].themes[Number(params.themeIndex) - 1].questions
        const question = questions.find(({ price }) => price === Number(questionPrice))
        if (!question) return
        // Saving updates the pack and runs this effect again
        if (JSON.stringify(question.scenario) === JSON.stringify(scenario)) return
        question.scenario = scenario
        await saveLocalPack(currentPack)
        dispatch(loadPack(currentPack))
      },
      [
        pack,
        params.roundIndex,
        params.themeIndex,
        questionPrice,
        dispatch,
        newQuestion,
        setNewQuestionScenario,
      ]
    )

    React.useEffect(() => {
      if (!initialized) return
      clearTimeout(scenarioUpdateTimeout)
      const scenarioUpdateQueue = setTimeout(() => updateQuestionScenario(scenario), 1000)
      setScenarioUpdateTimeout(scenarioUpdateQueue)
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [scenario, updateQuestionScenario, initialized])

    React.useImperativeHandle(ref, () => ({
      getScenario() {
        clearTimeout(scenarioUpdateTimeout)
        return scenario
      },
    }))

    const onDragEnd = (result: DragResult) => {
      const items = reorder(scenario, result.source.index, result.destination.index)
      setScenario(items)
    }

    const handleAddEvent = (type: ScenarioEventType, placement: Placement = 'screen') => {
      setScenario([...scenario, { _id: uuidv4(), type, placement, waitForFinish: true, data: {} }])
    }

    const handleDelete = (index: number) => {
      const newScenario = [...scenario]
      newScenario.splice(index, 1)
      setScenario(newScenario)
    }

    const handleChange = (index: number, patch: Partial<ScenarioEventData>) => {
      setScenario(scenario.map((event, i) => (i === index ? { ...event, ...patch } : event)))
    }

    return (
      <div className={styles.scenario}>
        <div className={styles.scenarioHeader}>
          <WithHint hint={scenarioHint}>
            <Typography variant='h6'>Сценарий</Typography>
          </WithHint>
          {scenario.length > 0 && (
            <Tooltip title={expandAll ? 'Свернуть всё' : 'Развернуть всё'}>
              <IconButton onClick={() => handleExpandAllChange(!expandAll)} size='small'>
                {expandAll ? <MdUnfoldLess /> : <MdUnfoldMore />}
              </IconButton>
            </Tooltip>
          )}
        </div>
        {scenario.length < 100 && (
          <div className={styles.addEventButtons}>
            <Button
              variant='contained'
              startIcon={<MdShortText />}
              onClick={() => handleAddEvent('text')}
              sx={{ backgroundColor: '#2196f3', '&:hover': { backgroundColor: '#1976d2' } }}
            >
              Текст
            </Button>
            <Button
              variant='contained'
              startIcon={<MdRecordVoiceOver />}
              onClick={() => handleAddEvent('text', 'replic')}
              sx={{ backgroundColor: '#9c27b0', '&:hover': { backgroundColor: '#7b1fa2' } }}
            >
              Слово ведущего
            </Button>
            <Button
              variant='contained'
              startIcon={<MdImage />}
              onClick={() => handleAddEvent('image')}
              sx={{ backgroundColor: '#4caf50', '&:hover': { backgroundColor: '#388e3c' } }}
            >
              Изображение
            </Button>
            <Button
              variant='contained'
              startIcon={<MdMusicNote />}
              onClick={() => handleAddEvent('audio', 'background')}
              sx={{ backgroundColor: '#ff9800', '&:hover': { backgroundColor: '#f57c00' } }}
            >
              Аудио
            </Button>
            <Button
              variant='contained'
              startIcon={<MdVideocam />}
              onClick={() => handleAddEvent('video')}
              sx={{ backgroundColor: '#f44336', '&:hover': { backgroundColor: '#d32f2f' } }}
            >
              Видео
            </Button>
            <Button
              variant='contained'
              startIcon={<MdCode />}
              onClick={() => handleAddEvent('html')}
              sx={{ backgroundColor: '#607d8b', '&:hover': { backgroundColor: '#455a64' } }}
            >
              HTML
            </Button>
            <Button
              variant='outlined'
              startIcon={<MdFlag />}
              onClick={() => handleAddEvent('marker')}
              sx={{ borderColor: '#757575', color: '#757575' }}
            >
              [Игроки отвечают]
            </Button>
          </div>
        )}
        <ItemsList
          onDragEnd={onDragEnd}
          list={scenario}
          draggableProps={{
            onDelete: handleDelete,
            onChange: handleChange,
            expandAll,
          }}
          noItemsLabel='Сценарий пуст'
          itemComponent={ScenarioEvent}
        />
      </div>
    )
  }
)

Scenario.displayName = 'Scenario'
export default Scenario
