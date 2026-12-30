import clone from 'just-clone'
import { filesize as filesizeToText } from 'filesize'
import generatePeaks from 'waveformer'
import type { AnyObject, ObjectSchema } from 'yup'
import type { Pack, Question } from 'types'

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

export const questionTypes: Record<Question['type'], string> = {
  simple: 'Обычный',
  auction: 'Со ставкой (Аукцион)',
  cat: 'С секретом',
  bagcat: 'Кот в мешке',
  sponsored: 'Без риска',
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

export const hasQuestionWithAuction = (pack: Pack) =>
  Boolean(
    pack.rounds.some(round =>
      round.themes.some(theme => theme.questions.some(question => question.type === 'auction'))
    )
  )

export const hasQuestionWithBagCat = (pack: Pack) =>
  Boolean(
    pack.rounds.some(round =>
      round.themes.some(theme => theme.questions.some(question => question.type === 'bagcat'))
    )
  )

export const hasScenarioInEachQuestion = (pack: Pack) =>
  Boolean(
    pack.rounds.length &&
    pack.rounds.every(round =>
      round.themes.every(theme => theme.questions.every(question => question.scenario?.length))
    )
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
  mp3: 'audio/mpeg',
  ogg: 'audio/ogg',
  wav: 'audio/wav',
  mp4: 'video/mp4',
}

export const swapObject = (obj: Record<string, string>): Record<string, string> =>
  Object.fromEntries(Object.entries(obj).map(([a, b]) => [b, a]))

const fileTypeNames: Record<string, string> = {
  'image/png': 'Изображение PNG',
  'image/jpeg': 'Изображение JPEG',
  'image/gif': 'Анимация GIF',
  'audio/mpeg': 'Аудио-файл mpeg',
  'audio/wav': 'Аудио-файл wav',
  'audio/ogg': 'Аудио-файл ogg',
  'video/mp4': 'Видео-файл mpeg',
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
