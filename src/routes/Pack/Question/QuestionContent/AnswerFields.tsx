import styles from './styles.module.scss'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import FormHelperText from '@mui/material/FormHelperText'
import Radio from '@mui/material/Radio'
import TextField from '@mui/material/TextField'
import MenuItem from '@mui/material/MenuItem'
import { MdAdd, MdDelete } from 'react-icons/md'
import { FormikAutocomplete, FormikSelect, FormikTextField } from 'components/FormikField'
import FileField from 'components/FileField'
import type { AnswerOption, AnswerType, ScenarioEvent } from 'types'
import { answerTypeHint } from './hints'
import PointAnswer from './PointAnswer'
import WithHint from './WithHint'
import type { QuestionFormik, QuestionValues } from './validation'

const answerTypes: Record<AnswerType, string> = {
  '': 'Текст',
  select: 'Выбор из вариантов',
  number: 'Число',
  point: 'Точка на изображении',
  client: 'Определяет HTML-страница',
}

const optionLabel = (index: number) => String.fromCharCode('A'.charCodeAt(0) + index)

const newOption = (index: number): AnswerOption => ({
  label: optionLabel(index),
  content: { type: 'text', placement: 'screen', waitForFinish: true, data: { text: '' } },
})

interface Props {
  formik: QuestionFormik
  submitting: boolean
  scenario: ScenarioEvent[]
}

export default function AnswerFields({ formik, submitting, scenario }: Props) {
  const { values } = formik
  const fieldProps = { formik, disabled: submitting }
  const answer = values.correctAnswers?.[0] ?? ''
  const error = formik.errors.correctAnswers as string | undefined

  const update = (patch: Partial<QuestionValues>) => {
    formik.setValues({ ...values, ...patch })
    formik.setTouched({ ...formik.touched, answerType: true })
  }

  const handleChangeType = (answerType: AnswerType) =>
    update({
      answerType: answerType || undefined,
      // Answers of different types have different formats
      correctAnswers: [],
      answerDeviation: undefined,
      answerOptions: answerType === 'select' ? [newOption(0), newOption(1)] : undefined,
    })

  const setAnswer = (value: string) => update({ correctAnswers: value ? [value] : [] })

  return (
    <div className={styles.answersSection}>
      <WithHint hint={answerTypeHint}>
        <TextField
          select
          label='Тип ответа'
          slotProps={{ select: { displayEmpty: true }, inputLabel: { shrink: true } }}
          value={values.answerType ?? ''}
          onChange={e => handleChangeType(e.target.value as AnswerType)}
          disabled={submitting}
        >
          {Object.entries({
            ...(values.answerType && { [values.answerType]: values.answerType }),
            ...answerTypes,
          }).map(([id, label]) => (
            <MenuItem key={id} value={id}>
              {label}
            </MenuItem>
          ))}
        </TextField>
      </WithHint>

      {values.answerType === 'select' ? (
        <AnswerOptions
          options={values.answerOptions ?? []}
          answer={answer}
          error={error}
          onChange={(answerOptions, answer) =>
            update({ answerOptions, correctAnswers: answer ? [answer] : [] })
          }
        />
      ) : values.answerType === 'number' ? (
        <div className={styles.grouped}>
          <TextField
            label='Правильный ответ'
            type='number'
            fullWidth
            value={answer}
            onChange={e => setAnswer(e.target.value)}
            error={Boolean(error)}
            helperText={error}
            disabled={submitting}
          />
          <FormikTextField
            name='answerDeviation'
            label='Допустимое отклонение'
            type='number'
            fullWidth
            slotProps={{ htmlInput: { min: 0, step: 1 } }}
            {...fieldProps}
          />
        </div>
      ) : values.answerType === 'point' ? (
        <PointAnswer
          scenario={scenario}
          answer={answer}
          deviation={values.answerDeviation}
          error={error}
          onChange={setAnswer}
          onChangeDeviation={answerDeviation => update({ answerDeviation })}
        />
      ) : values.answerType === 'client' ? null : (
        <>
          <FormikAutocomplete name='correctAnswers' label='Правильные ответы' {...fieldProps} />
          <FormikAutocomplete
            name='incorrectAnswers'
            label='Неправильные ответы (необязательно)'
            {...fieldProps}
          />
        </>
      )}

      <FormikTextField
        name='answerDuration'
        label='Время на ответ, сек (необязательно)'
        type='number'
        slotProps={{ htmlInput: { min: 1, step: 1 } }}
        {...fieldProps}
      />
      {values.type === 'forAll' && (
        <FormikSelect
          name='completionMode'
          label='Когда заканчивается приём ответов'
          options={{
            '': 'Когда ответят все или выйдет время',
            firstCorrect: 'После первого верного ответа',
          }}
          {...fieldProps}
        />
      )}
    </div>
  )
}

interface AnswerOptionsProps {
  options: AnswerOption[]
  answer: string
  error?: string
  onChange: (options: AnswerOption[], answer: string) => void
}

function AnswerOptions({ options, answer, error, onChange }: AnswerOptionsProps) {
  const setContent = (index: number, content: ScenarioEvent) =>
    onChange(
      options.map((option, i) => (i === index ? { ...option, content } : option)),
      answer
    )

  const handleDelete = (index: number) => {
    const correct = options.findIndex(({ label }) => label === answer)
    const rest = options
      .filter((_, i) => i !== index)
      .map((option, i) => ({ ...option, label: optionLabel(i) }))
    const newCorrect = correct > index ? correct - 1 : correct === index ? -1 : correct
    onChange(rest, rest[newCorrect]?.label ?? '')
  }

  return (
    <div className={styles.options}>
      {options.map(({ label, content }, i) => (
        <div key={i} className={styles.option}>
          <Radio
            checked={label === answer}
            onChange={() => onChange(options, label)}
            slotProps={{ input: { 'aria-label': `Правильный вариант ${label}` } }}
          />
          <TextField
            select
            size='small'
            value={content.type}
            onChange={e =>
              setContent(i, {
                ...content,
                type: e.target.value as ScenarioEvent['type'],
                data: {},
              })
            }
            slotProps={{ htmlInput: { 'aria-label': `Вид варианта ${label}` } }}
          >
            <MenuItem value='text'>Текст</MenuItem>
            <MenuItem value='image'>Изображение</MenuItem>
            {content.type !== 'text' && content.type !== 'image' && (
              <MenuItem value={content.type}>{content.type}</MenuItem>
            )}
          </TextField>
          <div className={styles.optionContent}>
            {content.type === 'text' || content.type === 'marker' ? (
              <TextField
                size='small'
                fullWidth
                label={`Вариант ${label}`}
                value={content.data.text ?? ''}
                onChange={e => setContent(i, { ...content, data: { text: e.target.value } })}
              />
            ) : (
              <FileField
                type={content.type}
                value={content.data.file}
                onChange={file => setContent(i, { ...content, data: { file } })}
              />
            )}
          </div>
          <IconButton
            aria-label={`Удалить вариант ${label}`}
            disabled={options.length <= 2}
            onClick={() => handleDelete(i)}
          >
            <MdDelete />
          </IconButton>
        </div>
      ))}
      {error && <FormHelperText error>{error}</FormHelperText>}
      <Button
        startIcon={<MdAdd />}
        disabled={options.length >= 26}
        onClick={() => onChange([...options, newOption(options.length)], answer)}
      >
        Добавить вариант
      </Button>
    </div>
  )
}
