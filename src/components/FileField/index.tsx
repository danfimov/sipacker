import React from 'react'
import styles from './styles.module.scss'
import Typography from '@mui/material/Typography'
import Button from '@mui/material/Button'
import { getFile } from 'localStorage/fileStorage'
import FileStorage, { type FileStorageHandle } from 'components/FileStorage'
import { useAppDispatch, usePack } from 'store/hooks'
import CircularProgress from '@mui/material/CircularProgress'
import { MdErrorOutline } from 'react-icons/md'
import { filesize } from 'utils'
import unknownFileType from 'assets/unknownFileType.svg'
import File, { type FileSource } from './File'
import type { FileType } from 'types'
import {
  fileRenderingStarted,
  fileRenderingStopped,
  setFileUnlinkCallback,
} from 'store/fileRenderingSlice'

interface Props {
  label?: string
  value?: string
  type: FileType
  onChange: (fileURI: string | undefined) => void
}

function FileField(props: Props) {
  const [src, setSrc] = React.useState<FileSource & { fileURI?: string }>({})
  // null — файл не выбран, undefined — загружается
  const [srcUrl, setSrcUrl] = React.useState<string | null | undefined>(null)
  const [noFile, setNoFile] = React.useState(false)
  const fileStorage = React.useRef<FileStorageHandle>(null)
  const currentBlobUrl = React.useRef<string | null>(null)
  const dispatch = useAppDispatch()
  const pack = usePack()

  React.useEffect(() => {
    if (!src.fileURI) return
    dispatch(setFileUnlinkCallback({ fileURI: src.fileURI, callback: () => setNoFile(true) }))
  }, [src.fileURI, dispatch])

  React.useEffect(() => {
    const fileURI = props.value
    let fileURIForCleanup: string | null = null
    setSrcUrl(undefined)
    if (fileURI) {
      ;(async () => {
        const file = await getFile(fileURI)
        if (!file) return setNoFile(true)
        else setNoFile(false)

        const name = file.fileName
        const size = file.size
        setSrc({ name, size })

        // Revoke the previous blob URL before creating a new one
        if (currentBlobUrl.current) {
          URL.revokeObjectURL(currentBlobUrl.current)
          currentBlobUrl.current = null
        }

        if (!file.blob) {
          setSrcUrl(file.type === 'unknown' ? unknownFileType : file.url)
        } else {
          const url = URL.createObjectURL(file.miniature ?? file.blob)
          currentBlobUrl.current = url
          setSrcUrl(url)
        }

        fileURIForCleanup = file.fileURI
        dispatch(fileRenderingStarted({ fileURI: file.fileURI, callback: () => setNoFile(true) }))
      })()
    } else {
      setSrc({})
      setSrcUrl(null)
      if (currentBlobUrl.current) {
        URL.revokeObjectURL(currentBlobUrl.current)
        currentBlobUrl.current = null
      }
    }
    return () => {
      if (fileURIForCleanup) {
        dispatch(fileRenderingStopped({ fileURI: fileURIForCleanup }))
      }
    }
  }, [props.value, dispatch])

  // Revoke blob URL on unmount
  React.useEffect(() => {
    return () => {
      if (currentBlobUrl.current) {
        URL.revokeObjectURL(currentBlobUrl.current)
        currentBlobUrl.current = null
      }
    }
  }, [])

  const handleClick = async () => {
    const result = await new Promise<string | undefined>(resolve =>
      fileStorage.current?.open(pack.uuid, props.type, resolve)
    )
    if (!result) {
      return
    }
    props.onChange(result)
  }

  const handleClear = () => {
    setNoFile(false)
    props.onChange(undefined)
  }

  return (
    <div className={styles.container}>
      {props.label && (
        <Typography
          component='span'
          variant='inherit'
          color='text.primary'
          gutterBottom
          className={styles.label}
        >
          {props.label}:
        </Typography>
      )}
      <div className={styles.preview}>
        {srcUrl === null ? (
          <Placeholder onClick={handleClick} />
        ) : noFile ? (
          <FileMissingIcon onClick={handleClick} />
        ) : srcUrl === undefined ? (
          <Loading />
        ) : (
          <File
            type={props.type}
            src={src}
            srcUrl={srcUrl}
            label={props.label}
            onClick={handleClick}
          />
        )}
        <div className={styles.info}>
          {noFile ? (
            <FileMissing />
          ) : src.size !== undefined ? (
            <FileInfo src={src} />
          ) : (
            <FileNotSelected />
          )}
          <Button variant='contained' onClick={handleClear} disabled={!srcUrl && !noFile}>
            Очистить поле
          </Button>
        </div>
      </div>
      <FileStorage ref={fileStorage} />
    </div>
  )
}

export default FileField

interface ClickableProps {
  onClick: () => void
}

function Placeholder({ onClick }: ClickableProps) {
  return (
    <div
      className={styles.placeholder}
      onClick={onClick}
      onKeyDown={e => e.key === 'Enter' && onClick()}
      role='button'
      tabIndex={0}
    >
      <span>Нажмите, чтобы выбрать</span>
    </div>
  )
}

function FileMissingIcon({ onClick }: ClickableProps) {
  return (
    <div
      className={styles.fileMissing}
      onClick={onClick}
      onKeyDown={e => e.key === 'Enter' && onClick()}
      role='button'
      tabIndex={0}
    >
      <MdErrorOutline className={styles.icon} />
    </div>
  )
}

function FileMissing() {
  return (
    <span>Файл не найден. Вероятно, вы выбрали его, но затем удалили из хранилища файлов.</span>
  )
}

function FileInfo({ src }: { src: FileSource }) {
  return (
    <>
      <span>Название файла: {src.name}</span>
      <span>Размер файла: {filesize(src.size ?? null)}</span>
    </>
  )
}

function FileNotSelected() {
  return <span>Файл не выбран</span>
}

function Loading() {
  return (
    <div className={styles.loading}>
      <CircularProgress />
    </div>
  )
}
