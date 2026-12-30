import type { Pack, Question, QuestionType, ScenarioEvent } from 'types'
import { removeUndefined } from 'utils'

/** Model used before the editor switched to version 5 of the format */
interface LegacyEvent {
  _id?: string
  type: string
  duration?: number
  data?: {
    text?: string
    say?: string
    imageField?: string
    audioField?: string
    videoField?: string
  }
}

type LegacyQuestion = Omit<Question, 'scenario'> & {
  scenario?: LegacyEvent[]
  detailsDisclosure?: string
}

export const upgradeQuestionType = (type: string, detailsDisclosure?: string): QuestionType => {
  switch (type) {
    case '':
      return 'simple'

    case 'auction':
      return 'stake'

    case 'sponsored':
      return 'noRisk'

    case 'cat':
      return 'secret'

    case 'bagcat':
      if (detailsDisclosure === 'before') return 'secretPublicPrice'
      return detailsDisclosure === 'never' ? 'secretNoQuestion' : 'secret'

    default:
      return type
  }
}

function upgradeEvent({ _id, type, duration, data = {} }: LegacyEvent): ScenarioEvent {
  const event = {
    _id,
    placement: 'screen',
    duration: duration && duration > 0 ? duration : undefined,
    waitForFinish: duration !== -1,
  } as const
  switch (type) {
    case 'say':
      return { ...event, type: 'text', placement: 'replic', data: { text: data.say } }

    case 'voice':
      return { ...event, type: 'audio', placement: 'background', data: { file: data.audioField } }

    case 'image':
      return { ...event, type, data: { file: data.imageField } }

    case 'video':
      return { ...event, type, data: { file: data.videoField } }

    case 'marker':
      return { ...event, type, duration: undefined, data: {} }

    default:
      return { ...event, type: 'text', data: { text: data.text } }
  }
}

function upgradeQuestion(legacy: LegacyQuestion): Question {
  const { detailsDisclosure, scenario = [], ...question } = legacy
  const isCat = question.type === 'cat'
  return removeUndefined<Question>({
    ...question,
    type: upgradeQuestionType(question.type, detailsDisclosure),
    questionPriceType: isCat ? 'fixed' : question.questionPriceType,
    transferToSelf: isCat ? false : question.transferToSelf,
    scenario: scenario.map(upgradeEvent).map(removeUndefined),
  })
}

/** Converts a pack saved by an older version of the editor */
export function upgradePack(legacy: Pack & { over18?: boolean }): Pack {
  const { over18, ...pack } = legacy
  return removeUndefined<Pack>({
    ...pack,
    version: 5,
    restriction: over18 ? '18+' : pack.restriction,
    rounds: pack.rounds.map(round => ({
      ...round,
      themes: round.themes.map(theme => ({
        ...theme,
        questions: theme.questions.map(question => upgradeQuestion(question as LegacyQuestion)),
      })),
    })),
  })
}
