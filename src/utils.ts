import clone from 'just-clone'
import { filesize as filesizeToText } from 'filesize'
import generatePeaks from 'waveformer'
import type { AnyObject, ObjectSchema } from 'yup'
import type { KnownQuestionType, Pack, Question, QuestionType } from 'types'

export const removeUndefined = <T extends object>(object: T) =>
  Object.fromEntries(Object.entries(object).filter(([, val]) => val !== undefined)) as T

export const formatDate = (dateTime: Date) =>
  new Intl.DateTimeFormat('ru-RU', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  }).format(dateTime)

export const questionTypes: Record<KnownQuestionType, string> = {
  simple: 'Обычный',
  stake: 'Со ставкой (аукцион)',
  stakeAll: 'Со ставкой для всех',
  secret: 'С секретом (кот в мешке)',
  secretPublicPrice: 'С секретом, цена известна заранее',
  secretNoQuestion: 'С секретом, без вопроса',
  noRisk: 'Без риска',
  forAll: 'Для всех',
}

export const questionTypeName = (type: QuestionType) =>
  (questionTypes as Record<string, string>)[type] ?? type

export const isSecret = (type: QuestionType) =>
  ['secret', 'secretPublicPrice', 'secretNoQuestion'].includes(type)

/** Price of an empty cell of the round table */
export const emptyPrice = -1

/** Sorts by price, empty cells keep their positions */
export const sortQuestions = (questions: Question[]) => {
  const sorted = questions
    .filter(({ price }) => price !== emptyPrice)
    .sort((a, b) => a.price - b.price)
  return questions.map(question => (question.price === emptyPrice ? question : sorted.shift()!))
}

export const initValues = <T extends object>(
  schema: ObjectSchema<AnyObject>,
  object: T | undefined
): T => {
  const initialValues: AnyObject = object ? clone(object) : {}
  const fields = Object.keys(schema.fields)
  const defaultValues: AnyObject = {
    number: 0,
    string: '',
    boolean: false,
  }
  fields.forEach(
    key =>
      (initialValues[key] = object
        ? initialValues[key]
        : defaultValues[schema.describe().fields[key].type])
  )
  return initialValues as T
}

export const hasQuestionInEachTheme = (pack: Pack) =>
  Boolean(
    pack.rounds.length &&
    pack.rounds.every(round => round.themes.every(theme => theme.questions.length))
  )

export const hasThemeInEachRound = (pack: Pack) =>
  Boolean(pack.rounds.length && pack.rounds.every(round => round.themes.length))

export const has5ThemesInEachRound = (pack: Pack) =>
  Boolean(pack.rounds.length && pack.rounds.every(round => round.themes.length >= 5))

export const hasAtLeast25Questions = (pack: Pack) =>
  Boolean(
    pack.rounds.reduce(
      (prev, round) =>
        prev + round.themes.reduce((prev, theme) => prev + theme.questions.length, 0),
      0
    ) >= 25
  )

const hasQuestion = (pack: Pack, predicate: (question: Question) => boolean) =>
  pack.rounds.some(round => round.themes.some(theme => theme.questions.some(predicate)))

export const hasQuestionWithStake = (pack: Pack) =>
  hasQuestion(pack, ({ type }) => type === 'stake' || type === 'stakeAll')

export const hasSecretQuestion = (pack: Pack) => hasQuestion(pack, ({ type }) => isSecret(type))

export const hasScenarioInEachQuestion = (pack: Pack) =>
  pack.rounds.length > 0 &&
  !hasQuestion(
    pack,
    ({ price, type, scenario, script }) =>
      price !== emptyPrice && type !== 'secretNoQuestion' && !script && !scenario.length
  )

const symbols = {
  B: 'Б',
  kB: 'кБ',
  MB: 'МБ',
  GB: 'ГБ',
  TB: 'ТБ',
  PB: 'ПБ',
  EB: 'ЭБ',
  ZB: 'ЗБ',
  YB: 'ЙБ',
}
export const filesize = (size: number | null) =>
  size === null ? 'Неизвестно' : filesizeToText(size, { symbols })

export const extensionsMimeTypes: Record<string, string> = {
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  jpe: 'image/jpeg',
  gif: 'image/gif',
  webp: 'image/webp',
  avif: 'image/avif',
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  opus: 'audio/ogg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
  html: 'text/html',
  htm: 'text/html',
}

const fileTypeNames: Record<string, string> = {
  'image/png': 'Изображение PNG',
  'image/jpeg': 'Изображение JPEG',
  'image/gif': 'Анимация GIF',
  'image/webp': 'Изображение WebP',
  'image/avif': 'Изображение AVIF',
  'audio/mpeg': 'Аудио-файл mpeg',
  'audio/wav': 'Аудио-файл wav',
  'audio/ogg': 'Аудио-файл ogg',
  'video/mp4': 'Видео-файл mpeg',
  'text/html': 'HTML-страница',
}

export const getType = (mimeType = '') => fileTypeNames[mimeType] ?? 'Неизвестный формат'

export const generateWaveform = (width: number, height: number, srcUrl: string) => {
  return new Promise<Blob | null>(resolve => {
    const virtualCanvas = document.createElement('canvas')
    const context = virtualCanvas.getContext('2d')!
    virtualCanvas.width = width
    virtualCanvas.height = height

    generatePeaks(width, srcUrl).then(peaks => {
      const gradient = context.createLinearGradient(0, 0, width, height)
      gradient.addColorStop(0, '#5b60f8')
      gradient.addColorStop(1, '#2e33c3')
      context.strokeStyle = gradient

      for (let x = 0; x < width; x++) {
        context.beginPath()
        const center = height / 2
        const halfPeak = (peaks[x] * height) / 2
        context.moveTo(x, center - halfPeak)
        context.lineTo(x, center + halfPeak)
        context.stroke()
      }

      virtualCanvas.toBlob(resolve)
    })
  })
}

export const blockedByCors = async (url: string) => {
  try {
    await fetch(url, { method: 'HEAD', redirect: 'manual' })
  } catch (e) {
    return false
  }
  return true
}

export const reorder = <T>(list: T[], startIndex: number, endIndex: number) => {
  const result = Array.from(list)
  const [removed] = result.splice(startIndex, 1)
  result.splice(endIndex, 0, removed)
  return result
}
