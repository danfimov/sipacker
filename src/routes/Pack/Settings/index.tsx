import React from 'react'
import type { Pack } from 'types'
import styles from './styles.module.scss'
import { useFormik } from 'formik'
import * as yup from 'yup'
import { format } from '../../../consts'
import {
  FormikTextField,
  FormikAutocomplete,
  FormikSelect,
  FormikSlider,
  FormikImageField,
} from 'components/FormikField'
import { useAppDispatch, usePack } from 'store/hooks'
import Button from '@mui/material/Button'
import { useBeforeUnload } from '../../../hooks/useBeforeUnload'
import { useNavigate } from 'react-router'
import { saveLocalPack } from 'localStorage/localPacks'
import { initValues } from '../../../utils'
import { loadPack } from 'store/packSlice'

const validationSchema = yup.object({
  logo: yup.string(),
  name: yup.string().required('Заполните поле названия'),
  authors: yup.array().ensure().min(1, 'Заполните поле автора').required('Заполните поле автора'),
  publisher: yup.string(),
  difficulty: yup
    .number()
    .positive()
    .min(1)
    .max(10)
    .integer('Число должно быть целым')
    .required('Заполните поле сложности'),
  comment: yup.string(),
  tags: yup.array().ensure(),
  language: yup.string().required('Заполните поле язык'),
  restriction: yup.string(),
  sources: yup.array().ensure(),
  showmanComments: yup.string(),
})

const removeDuplicates = (cur: string, i: number, array: string[]) =>
  !array.slice(0, i).some(value => value.toUpperCase() === cur.toUpperCase())

type SettingsValues = Omit<
  Pack,
  'uuid' | 'version' | 'creationTime' | 'date' | 'rounds' | 'global' | 'contactUri'
>

/** Response of https://sigame.ru/api/tags */
interface TagsResponse {
  data: { _id: unknown; count: number }[]
}

function Settings() {
  const [submitting, setSubmitting] = React.useState(false)
  const [tags, setTags] = React.useState<string[]>([])
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const pack = usePack()
  const initialValues = initValues<SettingsValues>(validationSchema, pack)

  React.useEffect(() => {
    fetch('https://sigame.ru/api/tags')
      .then(response => response.json())
      .then((json: TagsResponse) =>
        setTags(
          json.data
            .sort((a, b) => a.count - b.count)
            .reverse()
            .filter(({ count }) => count >= 4)
            .map(({ _id }) => _id)
            .filter(tag => typeof tag === 'string')
            .filter(removeDuplicates)
        )
      )
      .catch(() => {})
  }, [])

  const formik = useFormik({
    initialValues,
    validationSchema,
    validateOnChange: false,
    validateOnBlur: false,
    onSubmit: async values => {
      setSubmitting(true)
      const updatedPack: Pack = { ...pack, ...values }
      await saveLocalPack(updatedPack)
      dispatch(loadPack(updatedPack))
      navigate(`/pack/${updatedPack.uuid}`)
    },
  })

  useBeforeUnload(Object.keys(formik.touched).length > 0)

  return (
    <div className={styles.container}>
      <form onSubmit={formik.handleSubmit} className={styles.form}>
        <FormikTextField name='name' formik={formik} label='Название' disabled={submitting} />
        <FormikAutocomplete name='authors' formik={formik} label='Авторы' disabled={submitting} />
        <FormikImageField name='logo' formik={formik} label='Логотип' />
        <FormikTextField
          name='publisher'
          formik={formik}
          label='Издатель пака (необязательно)'
          disabled={submitting}
        />
        <FormikSlider
          name='difficulty'
          label='Сложность'
          formik={formik}
          disabled={submitting}
          step={1}
          min={1}
          max={10}
        />
        <FormikSelect
          name='language'
          formik={formik}
          label='Язык пака'
          options={{
            '': 'Не указано',
            'ru-RU': 'Русский (ru-RU)',
            'en-US': 'Английский (en-US)',
          }}
          disabled={submitting}
        />
        <FormikTextField
          name='comment'
          formik={formik}
          label='Описание (необязательно)'
          disabled={submitting}
        />
        <FormikAutocomplete
          name='tags'
          options={tags}
          formik={formik}
          label='Теги (необязательно)'
          disabled={submitting}
        />
        <FormikAutocomplete
          name='sources'
          formik={formik}
          label='Источники (необязательно)'
          disabled={submitting}
        />
        <FormikTextField
          name='showmanComments'
          formik={formik}
          label='Комментарий для ведущего (необязательно)'
          disabled={submitting}
        />
        <FormikSelect
          name='restriction'
          formik={formik}
          label='Возрастное ограничение'
          options={{
            ...(pack.restriction && { [pack.restriction]: pack.restriction }),
            '': 'Не указано',
            '0+': '0+',
            '6+': '6+',
            '12+': '12+',
            '16+': '16+',
            '18+': '18+',
          }}
          disabled={submitting}
        />
        <Button
          color='primary'
          variant='contained'
          type='submit'
          disabled={!Object.keys(formik.touched).length || submitting}
        >
          Сохранить
        </Button>
      </form>
      <div className={styles.info}>
        <ul>
          <li>
            Версия XML для описания формата: <span>{format.xmlVersion}</span>
          </li>
          <li>
            Кодировка текста в формате: <span>{format.encoding}</span>
          </li>
          <li>
            Версия формата: <span>{pack.version}</span>
          </li>
          <li>
            UUID: <span>{pack.uuid}</span>
          </li>
          <li>
            Дата создания: <span>{pack.date}</span>
          </li>
        </ul>
      </div>
    </div>
  )
}

export default Settings
