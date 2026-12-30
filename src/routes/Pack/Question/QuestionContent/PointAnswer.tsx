import React from 'react'
import styles from './styles.module.scss'
import FormHelperText from '@mui/material/FormHelperText'
import Slider from '@mui/material/Slider'
import Typography from '@mui/material/Typography'
import { getFile } from 'localStorage/fileStorage'
import type { ScenarioEvent } from 'types'

/** The game never uses a smaller deviation */
const minDeviation = 0.02
const round = (value: number) => Math.round(value * 100) / 100

interface Props {
  scenario: ScenarioEvent[]
  /** x,y,ratio: the point relative to the image size and the aspect ratio of the image */
  answer: string
  /** Fraction of the smaller side of the image */
  deviation?: number
  error?: string
  onChange: (answer: string) => void
  onChangeDeviation: (deviation: number) => void
}

export default function PointAnswer(props: Props) {
  const markerIndex = props.scenario.findIndex(({ type }) => type === 'marker')
  const question = markerIndex === -1 ? props.scenario : props.scenario.slice(0, markerIndex)
  const fileURI = question.filter(({ type }) => type === 'image').at(-1)?.data.file
  const src = useFileSrc(fileURI)
  const [ratio, setRatio] = React.useState(1)

  const [x, y] = props.answer.split(',').map(Number)
  const hasPoint = props.answer !== '' && !Number.isNaN(x) && !Number.isNaN(y)
  const deviation = Math.max(props.deviation ?? 0, minDeviation)

  const setPoint = (x: number, y: number) => {
    const clamp = (value: number) => round(Math.min(Math.max(value, 0), 1))
    props.onChange([clamp(x), clamp(y), round(ratio)].join(','))
  }

  const handleClick = (e: React.MouseEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    setPoint((e.clientX - rect.left) / rect.width, (e.clientY - rect.top) / rect.height)
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const steps: Record<string, [number, number]> = {
      ArrowLeft: [-0.01, 0],
      ArrowRight: [0.01, 0],
      ArrowUp: [0, -0.01],
      ArrowDown: [0, 0.01],
    }
    const step = steps[e.key]
    if (!step) return
    e.preventDefault()
    setPoint((hasPoint ? x : 0.5) + step[0], (hasPoint ? y : 0.5) + step[1])
  }

  if (!src)
    return (
      <FormHelperText error={Boolean(props.error)}>
        Добавьте в сценарий изображение, на котором нужно указать точку
      </FormHelperText>
    )

  return (
    <div className={styles.point}>
      <Typography variant='body2' color='text.secondary'>
        Нажмите на место, которое должны указать игроки
      </Typography>
      <div
        className={styles.pointImage}
        role='button'
        aria-label='Выбрать точку'
        tabIndex={0}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        <img
          src={src}
          alt=''
          onLoad={({ currentTarget: image }) => setRatio(image.naturalWidth / image.naturalHeight)}
        />
        {hasPoint && (
          <span
            className={styles.pointMarker}
            style={{
              left: `${x * 100}%`,
              top: `${y * 100}%`,
              width: `${(200 * deviation) / Math.max(ratio, 1)}%`,
            }}
          />
        )}
      </div>
      <Typography variant='body2'>
        Допустимое отклонение: {Math.round(deviation * 100)}% меньшей стороны
      </Typography>
      <Slider
        aria-label='Допустимое отклонение'
        value={deviation}
        min={minDeviation}
        max={0.5}
        step={0.01}
        onChange={(_, value) => props.onChangeDeviation(value as number)}
      />
      {props.error && <FormHelperText error>{props.error}</FormHelperText>}
    </div>
  )
}

function useFileSrc(fileURI: string | undefined) {
  const [src, setSrc] = React.useState<string>()

  React.useEffect(() => {
    let url: string | undefined
    let cancelled = false
    if (fileURI)
      getFile(fileURI).then(file => {
        if (cancelled || !file) return
        if (file.blob) url = URL.createObjectURL(file.blob)
        setSrc(url ?? file.url)
      })
    return () => {
      cancelled = true
      setSrc(undefined)
      if (url) URL.revokeObjectURL(url)
    }
  }, [fileURI])

  return src
}
