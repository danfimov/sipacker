import type { FormikErrors, FormikProps } from 'formik'
import type { Question } from 'types'
import { isSecret } from 'utils'

export type QuestionValues = Partial<Question> & Pick<Question, 'price' | 'type'>
export type QuestionFormik = FormikProps<QuestionValues>

/** otherQuestions: the rest of the theme, their prices are already taken */
export const validate = (values: QuestionValues, otherQuestions: Question[]) => {
  const errors: FormikErrors<QuestionValues> = {}
  if (otherQuestions.some(({ price }) => price === values.price)) {
    errors.price = 'Вопрос с такой стоимостью уже существует в этой теме'
  }

  const checkRealPrice = () => {
    checkNumber(
      'realprice',
      'Выберите настоящую стоимость вопроса',
      'Настоящая стоимость вопроса должна быть больше 0'
    )
  }

  const checkNumber = (
    propertyName: 'realprice' | 'realpriceFrom' | 'realpriceTo',
    noValueError = 'Выберите значение',
    zeroError = 'Значение должно быть больше 0'
  ) => {
    // Formik stores an empty number field as ''
    const value: unknown = values[propertyName]
    if (value === undefined || value === '') {
      errors[propertyName] = noValueError
    } else if (value === 0) {
      errors[propertyName] = zeroError
    }
  }

  if (isSecret(values.type)) {
    switch (values.questionPriceType) {
      case undefined:
        errors.questionPriceType = 'Выберите способ определения стоимости вопроса'
        break

      case 'fixed':
        checkRealPrice()
        break

      case 'byPlayer':
        checkNumber('realpriceFrom')
        checkNumber('realpriceTo')
        if (Number(values.realpriceTo) < Number(values.realpriceFrom))
          errors.realpriceTo = 'Значение не может быть меньше начального'
        if (values.realpriceStep === 0) errors.realpriceStep = 'Шаг не может быть равен 0'
        break
    }
  }

  const answerError = getAnswerError(values)
  if (answerError) errors.correctAnswers = answerError

  return errors
}

function getAnswerError({ type, answerType, answerOptions = [], correctAnswers }: QuestionValues) {
  if (type === 'secretNoQuestion' || answerType === 'client') return
  const answer = correctAnswers?.[0]
  switch (answerType) {
    case 'select':
      if (answerOptions.some(({ content: { data } }) => !data.text?.trim() && !data.file))
        return 'Заполните все варианты ответа'
      if (!answerOptions.some(({ label }) => label === answer)) return 'Отметьте правильный вариант'
      return

    case 'number':
      return answer && /^-?\d+$/.test(answer) ? undefined : 'Введите целое число'

    case 'point':
      return answer ? undefined : 'Укажите точку на изображении'

    default:
      return answer ? undefined : 'Добавьте как минимум один правильный ответ'
  }
}
