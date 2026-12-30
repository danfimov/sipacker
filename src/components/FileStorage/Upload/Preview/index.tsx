import React from 'react'
import styles from './styles.module.scss'
import Button from '@mui/material/Button'
import cx from 'classnames'
import RadioGroup from '@mui/material/RadioGroup'
import FormControlLabel from '@mui/material/FormControlLabel'
import Radio from '@mui/material/Radio'
import { filesize, getType } from 'utils'
import Compressor from 'compressorjs'
import { MdInfoOutline } from 'react-icons/md'
import { mimeTypes } from 'localStorage/fileStorage/saveFile'

const compressableTypes = ['image/png', 'image/jpeg']

interface FileVersion {
  size: number
  src: string
  blob: File
}
type FileVersions = WeakMap<File, FileVersion>

interface SelectedFile {
  blob: File
  index: number
}

interface PreviewProps {
  files: File[]
  onContinue: (files: File[]) => void
  onCancel: () => void
}

export default function Preview(props: PreviewProps) {
  const [selectedFile, setSelectedFile] = React.useState<SelectedFile>({
    blob: props.files[0],
    index: 0,
  })
  const [originals, setOriginals] = React.useState<FileVersions>()
  const [compresses, setCompresses] = React.useState<FileVersions>()
  const [files, setFiles] = React.useState<File[]>(props.files)

  const [compressing, setCompressing] = React.useState(true)

  const compressFiles = async () => {
    setCompressing(true)
    const originalsMap = originals ?? new WeakMap<File, FileVersion>()
    const compressesMap = compresses ?? new WeakMap<File, FileVersion>()
    for (let file of props.files) {
      if (!compressableTypes.includes(file.type)) continue

      const originalSrcURL = URL.createObjectURL(file)
      originalsMap.set(file, { size: file.size, src: originalSrcURL, blob: file })

      const compressedFile = await new Promise<File>(
        // compressorjs keeps the source file name, so the result is a File
        resolve =>
          new Compressor(file, {
            quality: 0.7,
            // Large PNG files would be converted to JPEG and lose transparency
            convertSize: Infinity,
            success: result => resolve(result as File),
            error: () => resolve(file),
          })
      )
      const compressedSrcURL = URL.createObjectURL(compressedFile)
      compressesMap.set(file, {
        size: compressedFile.size,
        src: compressedSrcURL,
        blob: compressedFile,
      })
    }
    setOriginals(originalsMap)
    setCompresses(compressesMap)
    // Compressed versions are used by default
    setFiles(
      props.files.map(file => {
        const compressed = compressesMap.get(file)
        return compressed && compressed.size < file.size ? compressed.blob : file
      })
    )
    setCompressing(false)
  }

  React.useEffect(() => {
    setFiles(props.files)
    compressFiles()
  }, [props.files]) // eslint-disable-line react-hooks/exhaustive-deps

  const setFile = (index: number, newValue: File) => {
    const newFiles = [...files]
    newFiles[index] = newValue
    setFiles(newFiles)
  }

  const original = originals?.get(selectedFile.blob)
  const compressed = compresses?.get(selectedFile.blob)

  return (
    <div className={styles.preview}>
      <div className={styles.list}>
        <div className={styles.scrollable}>
          {props.files.map((file, i) => (
            <div
              className={cx(styles.treeFile, { [styles.selected]: selectedFile.blob === file })}
              key={i}
              title={file.name}
              onClick={() => setSelectedFile({ blob: file, index: i })}
              onKeyDown={e =>
                (e.key === 'Enter' || e.key === ' ') && setSelectedFile({ blob: file, index: i })
              }
              role='button'
              tabIndex={0}
            >
              {file.name}
            </div>
          ))}
        </div>
        <div className={styles.actions}>
          <Button
            onClick={() => props.onContinue(files)}
            color='primary'
            variant='contained'
            disabled={compressing}
          >
            {compressing ? 'Сжатие…' : 'Продолжить'}
          </Button>
          <Button onClick={props.onCancel} color='primary'>
            Отмена
          </Button>
        </div>
      </div>
      <div className={styles.file}>
        <h2>{selectedFile.blob.name}</h2>
        <h4>{getType(selectedFile.blob.type)}</h4>
        {original && compressed && original.size !== compressed.size ? (
          <VersionChoose
            original={original}
            compressed={compressed}
            version={files[selectedFile.index] === compressed.blob ? 'compressed' : 'original'}
            selectedFile={selectedFile}
            setFile={setFile}
          />
        ) : (
          <FileInfo file={selectedFile} />
        )}
      </div>
    </div>
  )
}

interface VersionChooseProps {
  original: FileVersion
  compressed: FileVersion
  version: 'original' | 'compressed'
  selectedFile: SelectedFile
  setFile: (index: number, file: File) => void
}

function VersionChoose(props: VersionChooseProps) {
  const { original, compressed } = props
  const compressedPercent = 100 - (compressed.size / original.size) * 100

  const handleChangeVersion = (_: unknown, newValue: string) => {
    if (newValue === 'original') props.setFile(props.selectedFile.index, original.blob)
    else if (newValue === 'compressed') props.setFile(props.selectedFile.index, compressed.blob)
  }

  return (
    <div className={styles.choose}>
      <div className={styles.versionsPreview}>
        <div
          onClick={() => handleChangeVersion(null, 'original')}
          onKeyDown={e => e.key === 'Enter' && handleChangeVersion(null, 'original')}
          role='button'
          tabIndex={0}
        >
          <img src={original.src} alt='Оригинал' />
        </div>
        <div
          onClick={() => compressedPercent !== 0 && handleChangeVersion(null, 'compressed')}
          onKeyDown={e =>
            e.key === 'Enter' && compressedPercent !== 0 && handleChangeVersion(null, 'compressed')
          }
          role='button'
          tabIndex={0}
        >
          <img src={compressed.src} alt='Сжатая версия' />
        </div>
      </div>
      <RadioGroup
        value={props.version}
        onChange={handleChangeVersion}
        name='version-chooser'
        row
        className={styles.row}
      >
        <FormControlLabel
          value='original'
          control={<Radio />}
          label={<RadioLabel label='Использовать оригинал' sublabel={filesize(original.size)} />}
        />
        <FormControlLabel
          value='compressed'
          disabled={compressedPercent === 0}
          control={<Radio />}
          label={
            <RadioLabel
              label='Сжать изображение'
              sublabel={`${filesize(compressed.size)} (-${compressedPercent.toFixed(2)}%)`}
            />
          }
        />
      </RadioGroup>
    </div>
  )
}

function RadioLabel(props: { label: string; sublabel: string }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <span>{props.label}</span>
      <span style={{ color: '#a0a0a0' }}>{props.sublabel}</span>
    </div>
  )
}

function FileInfo(props: { file: SelectedFile }) {
  const [src, setSrc] = React.useState<string>()

  React.useEffect(() => {
    const src = URL.createObjectURL(props.file.blob)
    setSrc(src)
    return () => URL.revokeObjectURL(src)
  }, [props.file])

  return (
    <div className={styles.fileInfo}>
      {mimeTypes.image.includes(props.file.blob.type) && <img src={src} alt='' />}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      {mimeTypes.audio.includes(props.file.blob.type) && <audio controls src={src} />}
      {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
      {mimeTypes.video.includes(props.file.blob.type) && <video controls src={src} />}
      <div className={styles.info}>
        <span>Размер: {filesize(props.file.blob.size)}</span>
        <span className={styles.hint}>
          <MdInfoOutline /> Сжатие файла этого типа в браузере невозможно, попробуйте сжать файл
          самостоятельно и загрузить сжатую версию.
        </span>
      </div>
    </div>
  )
}
