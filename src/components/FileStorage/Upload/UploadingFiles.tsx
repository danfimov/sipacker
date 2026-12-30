import React from 'react'
import styles from '../styles.module.scss'
import { MdDone } from 'react-icons/md'
import CircularProgress from '@mui/material/CircularProgress'
import Button from '@mui/material/Button'
import { saveFile } from 'localStorage/fileStorage'
import { usePack } from 'store/hooks'
import type { StorageTab } from '../index'
import type { UploadError, UploadStage } from './index'

export interface UploadingFilesHandle {
  upload(files: File[]): Promise<void>
}

interface Props {
  errors: UploadError[]
  setErrors: (errors: UploadError[]) => void
  setStage: (stage: UploadStage) => void
  setTab: (tab: StorageTab) => void
  display: boolean
}

const errorMessages: Record<string, string> = {
  'File with such hash already exist': 'Такой файл уже загружен в этот пак',
  'File mime-type is not supported': 'Неподдерживаемый тип файла',
}

const UploadingFiles = React.forwardRef<UploadingFilesHandle, Props>((props, ref) => {
  const [uploadingFileIndex, setUploadingFileIndex] = React.useState(0)
  const [filesListLength, setFilesListLength] = React.useState(0)
  const [stage, setStage] = React.useState('uploading')
  const pack = usePack()

  React.useImperativeHandle(ref, () => ({
    async upload(files) {
      setFilesListLength(files.length)
      setStage('uploading')
      const errors: UploadError[] = []
      for (const [fileIndex, file] of files.entries()) {
        setUploadingFileIndex(fileIndex + 1)
        try {
          await saveFile(file, pack.uuid)
        } catch (e) {
          console.error(e)
          errors.push({ filename: file.name, errorMessage: e })
          props.setErrors([...errors])
        }
      }
      setStage('uploaded')
      if (!errors.length) props.setTab('added')
    },
  }))

  return (
    <div className={styles.uploadingFiles} style={{ display: props.display ? undefined : 'none' }}>
      <div className={styles.uploadingScreen}>
        <div className={styles.uploadingCaption}>
          {stage === 'uploading' && (
            <>
              <CircularProgress size={20} thickness={10} />
              <span className={styles.caption}>
                Загрузка файла {uploadingFileIndex} из {filesListLength}
              </span>
            </>
          )}
          {stage === 'uploaded' && (
            <>
              <MdDone />
              <span className={styles.caption}>
                {props.errors.length < filesListLength ? 'Файлы загружены' : 'Операция завершена'}
              </span>
            </>
          )}
        </div>
        {Boolean(props.errors.length) && (
          <div className={styles.errors}>
            <span>Ошибки во время загрузки файлов:</span>
            {props.errors.map((error, i) => (
              <span key={i}>
                Файл «{error.filename}»:{' '}
                {errorMessages[String(error.errorMessage)] ?? String(error.errorMessage)}
              </span>
            ))}
          </div>
        )}
        {stage === 'uploaded' && (
          <Button variant='contained' onClick={() => props.setStage('addForm')}>
            ОК
          </Button>
        )}
      </div>
    </div>
  )
})

UploadingFiles.displayName = 'UploadingFiles'

export default UploadingFiles
