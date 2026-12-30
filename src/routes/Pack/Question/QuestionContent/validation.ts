import type { FormikErrors, FormikProps } from 'formik'
import type { Question } from 'types'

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

  switch (values.type) {
    case 'cat':
      checkRealPrice()
      break

    case 'bagcat':
      if (!values.questionPriceType) {
        errors.questionPriceType = 'Выберите способ определения стоимость вопроса'
      } else {
        switch (values.questionPriceType) {
          case 'fixed':
            checkRealPrice()
            break

          case 'byPlayer':
            checkNumber('realpriceFrom')
            checkNumber('realpriceTo')
            if (values.realpriceStep === 0) errors.realpriceStep = 'Шаг не может быть равен 0'
            break
        }
      }
      if (!values.detailsDisclosure)
        errors.detailsDisclosure = 'Выберите момент, когда узнается стоимость вопроса'
      break
  }

  return errors
}
