import styles from './styles.module.scss'
import Accordion from '@mui/material/Accordion'
import AccordionSummary from '@mui/material/AccordionSummary'
import AccordionDetails from '@mui/material/AccordionDetails'
import { MdExpandMore } from 'react-icons/md'
import { FormikTextField, FormikSelect, FormikCheckbox } from 'components/FormikField'
import InfoFields from 'components/InfoFields'
import type { Info, ScenarioEvent } from 'types'
import { isSecret, questionTypes } from 'utils'
import {
  questionPriceHint,
  questionTypesHint,
  realPriceHint,
  realPriceStepperHint,
  realPriceTypeHint,
  realThemeHint,
} from './hints'
import type { QuestionFormik } from './validation'
import AnswerFields from './AnswerFields'
import WithHint from './WithHint'

interface Props {
  formik: QuestionFormik
  submitting: boolean
  scenario: ScenarioEvent[]
}

export default function FormFields({ formik, submitting, scenario }: Props) {
  const { values } = formik
  const fieldProps = {
    formik,
    disabled: submitting,
  }

  const numberFieldProps = {
    ...fieldProps,
    type: 'number',
    slotProps: { htmlInput: { min: 0, max: 2147483647 } },
  }

  const handleChangeInfo = (info: Info) => {
    formik.setFieldValue('info', info)
    formik.setTouched({ ...formik.touched, info: {} } as typeof formik.touched)
  }

  return (
    <>
      <div className={styles.topRow}>
        {values.type !== 'secretNoQuestion' && (
          <AnswerFields formik={formik} submitting={submitting} scenario={scenario} />
        )}
        <div className={styles.rightSection}>
          <WithHint hint={questionPriceHint}>
            <FormikTextField name='price' label='Стоимость' {...numberFieldProps} />
          </WithHint>
          <WithHint hint={questionTypesHint}>
            <FormikSelect
              name='type'
              label='Тип вопроса'
              options={{ [values.type]: values.type, ...questionTypes }}
              {...fieldProps}
            />
          </WithHint>
        </div>
      </div>

      {isSecret(values.type) && (
        <>
          <WithHint hint={realThemeHint}>
            <FormikTextField name='realtheme' label='Настоящая тема вопроса' {...fieldProps} />
          </WithHint>
          <WithHint hint={realPriceTypeHint}>
            <FormikSelect
              name='questionPriceType'
              label='Как определяется стоимость вопроса'
              options={{
                nominal: 'Как в таблице раунда',
                fixed: 'Фиксирована вами',
                minMax: 'Выбором игрока из минимума и максимума стоимостей вопросов в раунде',
                byPlayer: 'Игроком в фиксированном вами интервале и шагом',
              }}
              {...fieldProps}
            />
          </WithHint>
          {values.questionPriceType === 'fixed' && (
            <WithHint hint={realPriceHint}>
              <FormikTextField
                name='realprice'
                label='Настоящая стоимость вопроса'
                {...numberFieldProps}
              />
            </WithHint>
          )}
          {values.questionPriceType === 'byPlayer' && (
            <WithHint hint={realPriceStepperHint}>
              <div className={styles.grouped}>
                <FormikTextField name='realpriceFrom' label='От' {...numberFieldProps} />
                <FormikTextField name='realpriceTo' label='До' {...numberFieldProps} />
                <FormikTextField name='realpriceStep' label='Шаг' {...numberFieldProps} />
              </div>
            </WithHint>
          )}
          <FormikCheckbox name='transferToSelf' label='Можно отдать вопрос себе' {...fieldProps} />
        </>
      )}

      <Accordion>
        <AccordionSummary expandIcon={<MdExpandMore />}>
          Комментарии, авторы и источники
        </AccordionSummary>
        <AccordionDetails>
          <InfoFields owner='question' value={values.info} onChange={handleChangeInfo} />
        </AccordionDetails>
      </Accordion>
    </>
  )
}
