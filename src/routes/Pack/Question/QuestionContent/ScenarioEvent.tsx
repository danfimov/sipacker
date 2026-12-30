import React from 'react'
import type { Placement, ScenarioEvent as EventItem, ScenarioEventType } from 'types'
import type { ListItemProps } from 'components/ItemsList'
import styles from './styles.module.scss'
import {
  MdCode,
  MdDelete,
  MdExpandMore,
  MdImage,
  MdMusicNote,
  MdVideocam,
  MdShortText,
  MdRecordVoiceOver,
} from 'react-icons/md'
import Item from 'components/ItemsList/Item'
import Handle from 'components/ItemsList/Handle'
import Typography from '@mui/material/Typography'

import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import Checkbox from '@mui/material/Checkbox'
import FormControlLabel from '@mui/material/FormControlLabel'
import FileField from 'components/FileField'
import Fade from '@mui/material/Fade'

interface Props extends ListItemProps<EventItem> {
  onDelete: (index: number) => void
  onChange: (index: number, patch: Partial<EventItem>) => void
  expandAll: boolean
}

const eventIcons: Partial<Record<ScenarioEventType, React.ReactElement>> = {
  image: <MdImage />,
  audio: <MdMusicNote />,
  video: <MdVideocam />,
  html: <MdCode />,
  text: <MdShortText />,
}

const placements: Record<Placement, string> = {
  screen: 'На экране',
  replic: 'Речь ведущего',
  background: 'В фоне',
}

const eventPlacements: Partial<Record<ScenarioEventType, Placement[]>> = {
  text: ['screen', 'replic'],
  audio: ['background', 'screen'],
}

export default function ScenarioEvent(props: Props) {
  const [expand, setExpand] = React.useState(false)
  const { type, placement, duration, waitForFinish, data } = props.item
  const isSpeech = type === 'text' && placement === 'replic'
  const update = (patch: Partial<EventItem>) => props.onChange(props.index, patch)
  const formatTime = (time: number | undefined) => (time ? `${time} cек.` : 'Авто')

  const handleDelete = (e: React.SyntheticEvent) => {
    e.stopPropagation()
    props.onDelete(props.index)
  }

  React.useEffect(() => {
    if (props.expandAll !== undefined) {
      setExpand(props.expandAll)
    }
  }, [props.expandAll])

  return (
    <Item draggableId={props.draggableId}>
      {provided => (
        <Accordion expanded={expand} onChange={(_, expanded) => setExpand(expanded)}>
          <AccordionSummary expandIcon={<MdExpandMore />}>
            <div className={styles.item}>
              <Handle provided={provided} />
              <Typography variant='body1' className={styles.itemType}>
                {
                  {
                    image: 'Изображение',
                    audio: 'Аудио',
                    video: 'Видео',
                    html: 'HTML',
                    text: isSpeech ? 'Слово ведущего' : 'Текст',
                    marker: <i>[Игроки отвечают]</i>,
                  }[type]
                }
                <span className={styles.spacing} />
                {isSpeech ? <MdRecordVoiceOver /> : eventIcons[type]}
              </Typography>
              {type !== 'marker' && (
                <Fade in={!expand}>
                  <Typography variant='body2' color='text.secondary'>
                    {waitForFinish ? '' : 'Вместе со следующим · '}
                    {formatTime(duration)}
                  </Typography>
                </Fade>
              )}
              <div
                role='button'
                aria-label='Удалить событие'
                tabIndex={0}
                onClick={handleDelete}
                onKeyDown={e => (e.key === 'Enter' || e.key === ' ') && handleDelete(e)}
                className={styles.deleteBtn}
              >
                <MdDelete />
              </div>
            </div>
          </AccordionSummary>
          <AccordionDetails>
            <div className={styles.details}>
              <div className={styles.contentRow}>
                <div className={styles.eventContent}>
                  {type === 'marker' ? (
                    <Typography variant='caption'>
                      Все события, идущие после этого, будут проигрываться после ответа игрока.
                    </Typography>
                  ) : type === 'text' ? (
                    <TextField
                      value={data.text ?? ''}
                      onChange={e => update({ data: { text: e.target.value } })}
                      label={isSpeech ? 'Фраза, которую произносит ведущий' : 'Введите текст'}
                      multiline
                      rows={4}
                      fullWidth
                    />
                  ) : (
                    <FileField
                      type={type}
                      value={data.file}
                      onChange={file => update({ data: { file } })}
                    />
                  )}
                </div>
                {type !== 'marker' && (
                  <div className={styles.timeField}>
                    <TextField
                      label='Время (сек)'
                      placeholder='Авто'
                      size='small'
                      type='number'
                      slotProps={{
                        htmlInput: { min: 1, step: 1 },
                        inputLabel: { shrink: true },
                      }}
                      fullWidth
                      value={duration ?? ''}
                      onChange={e =>
                        update({
                          duration: e.target.value === '' ? undefined : Number(e.target.value),
                        })
                      }
                    />
                    {eventPlacements[type] && (
                      <TextField
                        select
                        label='Где'
                        size='small'
                        fullWidth
                        value={placement}
                        onChange={e => update({ placement: e.target.value as Placement })}
                      >
                        {[...new Set([...eventPlacements[type], placement])].map(id => (
                          <MenuItem key={id} value={id}>
                            {placements[id] ?? id}
                          </MenuItem>
                        ))}
                      </TextField>
                    )}
                    <FormControlLabel
                      control={
                        <Checkbox
                          checked={!waitForFinish}
                          onChange={e => update({ waitForFinish: !e.target.checked })}
                        />
                      }
                      label='Вместе со следующим'
                    />
                  </div>
                )}
              </div>
            </div>
          </AccordionDetails>
        </Accordion>
      )}
    </Item>
  )
}
