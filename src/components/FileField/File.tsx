import React from 'react'
import styles from './styles.module.scss'
import { generateWaveform } from 'utils'
import unknownFileType from 'assets/unknownFileType.svg'
import useSize from '@react-hook/size'
import type { FileType } from 'types'

export interface FileSource {
  name?: string
  size?: number | null
}

interface Props {
  type: FileType
  src: FileSource
  srcUrl: string
  onClick: () => void
  label?: string
}

const types: Record<FileType, React.ComponentType<Props>> = {
  image: Image,
  audio: Audio,
  video: Video,
  html: Html,
}

export default function File(props: Props) {
  const Component = types[props.type]
  return <Component {...props} />
}

function Image(props: Props) {
  return (
    <div
      onClick={props.onClick}
      onKeyDown={e => e.key === 'Enter' && props.onClick?.()}
      role='button'
      tabIndex={0}
      className={[styles.file, styles.image].join(' ')}
    >
      <img
        src={props.srcUrl}
        alt={props.srcUrl ? `Изображение для поля ${props.label} с именем «${props.src.name}»` : ''}
        className={[styles.file, styles.image].join(' ')}
        style={{ pointerEvents: 'none' }}
      />
    </div>
  )
}

/** Pages from packs are not trusted, so they are never rendered */
function Html(props: Props) {
  return (
    <button type='button' onClick={props.onClick} className={styles.file}>
      <img src={unknownFileType} alt={`HTML-страница ${props.src.name}`} />
    </button>
  )
}

function Audio(props: Props) {
  const [peaksImage, setPeaksImage] = React.useState<string>()
  const ref = React.useRef<HTMLDivElement>(null)
  const [width] = useSize(ref)

  React.useEffect(() => {
    if (!width) return
    let cleanup = () => {}
    generateWaveform(width, width, props.srcUrl).then(blob => {
      if (!blob) return

      const url = URL.createObjectURL(blob)
      setPeaksImage(url)
      cleanup = () => URL.revokeObjectURL(url)
    })
    return () => cleanup()
  }, [props.srcUrl, width])

  return (
    <div ref={ref}>
      <div
        onClick={props.onClick}
        onKeyDown={e => e.key === 'Enter' && props.onClick?.()}
        role='button'
        tabIndex={0}
        className={styles.file}
      >
        <img
          src={peaksImage}
          alt={
            props.srcUrl
              ? `Волноформа аудио-файла для поля ${props.label} с именем «${props.src.name}»`
              : ''
          }
          style={{ pointerEvents: 'none', width: '100%' }}
        />
      </div>
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      <audio src={props.srcUrl}></audio>
    </div>
  )
}

function Video(props: Props) {
  return (
    <div>
      <video
        src={props.srcUrl}
        onClick={props.onClick}
        onKeyDown={e => e.key === 'Enter' && props.onClick?.()}
        role='button'
        tabIndex={0}
        className={styles.file}
        onCanPlay={e => (e.currentTarget.playbackRate = 2)}
        loop
        autoPlay
        muted
      ></video>
    </div>
  )
}
