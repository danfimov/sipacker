import React from 'react'
import type { UrlFileInfo } from 'types'
import type { StorageTab } from '../index'
import type { UploadError, UploadStage } from './index'
import styles from '../styles.module.scss'
import Dropzone from 'react-dropzone'
import { FormikTextField } from 'components/FormikField'
import { MdFileUpload } from 'react-icons/md'
import { saveFileAsURL, allowedFileTypes } from 'localStorage/fileStorage'
import { useFormik, type FormikErrors } from 'formik'
import * as yup from 'yup'
import Button from '@mui/material/Button'
import Tooltip from '@mui/material/Tooltip'
import contentType from 'content-type'

const urlName = (url: string) => url.split('/').at(-1) || 'Без названия'

export async function getUrlFileInfo(url: string): Promise<UrlFileInfo> {
  let response
  try {
    response = await fetch(url, { headers: { 'X-SIPacker-External-Media': 'True' } })
  } catch (e) {
    throw "Couldn't get the image"
  }
  if (response?.status !== 200) throw "Couldn't get the image"

  const { type } = contentType.parse(response.headers.get('content-type') ?? '')
  if (!allowedFileTypes.includes(type)) throw 'File mime-type is not supported'

  const blob = await response.blob()
  return {
    type,
    size: blob.size,
    name: response.headers.get('content-disposition') || urlName(url),
  }
}

interface Props {
  setTab: (tab: StorageTab) => void
  setErrors: (errors: UploadError[]) => void
  setFiles: (files: File[]) => void
  setStage: (stage: UploadStage) => void
  packUUID: string
}

interface FormValues {
  url: string
  /** Filled in while validating the URL */
  file?: UrlFileInfo
}

function AddForm(props: Props) {
  const { setFiles, setStage } = props
  React.useEffect(() => {
    const handlePaste = (event: ClipboardEvent) => {
      const items = event.clipboardData?.items ?? []
      const files: File[] = []
      for (let file of items) {
        if (file.kind === 'file') {
          const blob = file.getAsFile()
          if (blob) files.push(blob)
        }
      }
      if (!files.length) return
      setFiles(files)
      setStage('preview')
    }
    document.addEventListener('paste', handlePaste)
    return () => document.removeEventListener('paste', handlePaste)
  }, [setFiles, setStage])

  const handleDrop = (files: File[]) => {
    props.setFiles(files)
    props.setStage('preview')
  }

  const validate = async (values: FormValues): Promise<FormikErrors<FormValues> | undefined> => {
    const url = values.url.startsWith('!') ? values.url.substring(1) : values.url
    try {
      await yup.string().url('Некорректный формат адреса').required('Введите адрес').validate(url)
    } catch (e) {
      return { url: (e as yup.ValidationError).errors.join('. ') }
    }
    if (!url.startsWith('http')) return { url: 'Поддерживается только схема https' }
    if (url.startsWith('http://')) {
      values.file = {
        type: 'unknown',
        size: null,
        name: urlName(url),
      }
    } else {
      try {
        const file = await getUrlFileInfo(url)
        values.file = file
      } catch (e) {
        switch (e) {
          case "Couldn't get the image":
            return { url: 'Не удалось получить изображение' }

          case 'File mime-type is not supported':
            return { url: 'Неподдерживаемый тип файла' }

          default:
            return { url: 'Неизвестная ошибка' }
        }
      }
    }
  }

  const formik = useFormik<FormValues>({
    initialValues: { url: '' },
    validate,
    validateOnChange: false,
    validateOnBlur: false,
    onSubmit: async values => {
      if (!values.file) return
      let hasErrors = false
      try {
        const url = values.url.startsWith('!') ? values.url.substring(1) : values.url
        await saveFileAsURL(url, values.file, props.packUUID)
      } catch (e) {
        console.error(e)
        hasErrors = true
        props.setErrors([{ filename: values.file.name, errorMessage: e }])
        props.setStage('addForm')
      }
      !hasErrors && props.setTab('added')
    },
  })

  const httpScheme = formik.values.url?.startsWith('http:')

  return (
    <div className={styles.addForm}>
      <Dropzone onDropAccepted={handleDrop} accept={allowedFileTypes}>
        {({ getRootProps, getInputProps }) => (
          <div className={styles.dropzone} {...getRootProps()}>
            <input {...getInputProps()} />
            <span className={styles.flex}>
              <MdFileUpload /> Загрузите, перетащите или вставьте медиа-файлы
            </span>
            <span className={styles.supportedTypes}>
              <span>Поддерживаемые типы файлов:</span>
              <span>Фото: png, jpeg, gif, webp, avif</span>
              <span>Аудио: mp3, wav, ogg, opus</span>
              <span>Видео: mp4</span>
              <span>Страницы: html</span>
            </span>
          </div>
        )}
      </Dropzone>
      <form onSubmit={formik.handleSubmit} className={styles.downloadByURL}>
        <span className={styles.hint}>Или загрузить по URL:</span>
        <FormikTextField
          name='url'
          formik={formik}
          label='Адрес файла'
          placeholder='https://example.com/image.png'
          size='small'
          className={styles.input}
        />
        <Tooltip
          title={
            httpScheme ? (
              <p>
                В связи с техническими ограничениями браузера добавлять медиа-контент можно только
                по протоколу https. Однако, текущая версия SIGame не поддерживает https, поэтому вы
                можете добавить http ссылку в SIPacker, дописав ! в начале адреса, но в таком случае
                вы не сможете просматривать файлы через Хранилище файлов. Если вы все равно желаете
                добавить файл, напишите его адрес вот так: <pre>!{formik.values.url}</pre>
              </p>
            ) : (
              ''
            )
          }
        >
          <span>
            <Button type='submit' disabled={httpScheme}>
              Добавить
            </Button>
          </span>
        </Tooltip>
      </form>
    </div>
  )
}

export default AddForm
