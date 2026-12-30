import React from 'react'
import styles from '../styles.module.scss'
import AddForm from './AddForm'
import UploadingFiles, { type UploadingFilesHandle } from './UploadingFiles'
import type { StorageTab } from '../index'
import Preview from './Preview/'

export type UploadStage = 'addForm' | 'preview' | 'uploading'

export interface UploadError {
  filename: string
  errorMessage: unknown
}

interface Props {
  packUUID: string
  setTab: (tab: StorageTab) => void
}

export default function Upload(props: Props) {
  const [files, setFiles] = React.useState<File[]>([])
  const [errors, setErrors] = React.useState<UploadError[]>([])
  const [stage, setStage] = React.useState<UploadStage>('addForm')
  const uploadingFilesRef = React.useRef<UploadingFilesHandle>(null)

  const continueUploading = (filesList: File[]) => {
    setStage('uploading')
    uploadingFilesRef.current?.upload(filesList)
  }
  const cancel = () => setStage('addForm')

  return (
    <div className={styles.upload}>
      {stage === 'addForm' && (
        <AddForm
          setFiles={setFiles}
          setTab={props.setTab}
          setErrors={setErrors}
          packUUID={props.packUUID}
          setStage={setStage}
        />
      )}
      {stage === 'preview' && (
        <Preview onContinue={continueUploading} onCancel={cancel} files={files} />
      )}
      <UploadingFiles
        ref={uploadingFilesRef}
        display={stage === 'uploading'}
        errors={errors}
        setErrors={setErrors}
        setStage={setStage}
        setTab={props.setTab}
      />
    </div>
  )
}
