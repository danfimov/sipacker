import JSZip from 'jszip'
import { format } from 'consts'
import type { Element } from 'xml-js'
import type { Info, Pack, Question, ScenarioEvent } from 'types'
import FileResolver from './fileResolver'
import { formatTimeSpan } from './timeSpan'
import { h, toXml } from './xml'
import {
  emptyPrice,
  hasQuestionInEachTheme,
  hasThemeInEachRound,
  hasScenarioInEachQuestion,
  isSecret,
  questionTypes,
} from 'utils'
export { default as parse } from './parser'

const bom = '\uFEFF'
const namespace = 'https://github.com/VladimirKhil/SI/blob/master/assets/siq_5.xsd'

const packErrors = {
  noAuthor: 'Добавьте как минимум одного автора в настройках пака',
  noLanguage: 'Установите язык вопросов в настройках пака',
  noRounds: 'Добавьте как минимум один раунд',
  noTheme: 'Добавьте как минимум одну тему в каждом раунде',
  noQuestion: 'Добавьте как минимум один вопрос в каждой теме в каждом раунде',
  noScenario:
    'Добавьте как минимум одно событие в каждом сценарии каждого вопроса в каждом теме каждого раунда',
}
export async function check(pack: Pack) {
  const errors: string[] = []
  if (!pack.authors) errors.push(packErrors.noAuthor)
  if (!pack.language) errors.push(packErrors.noLanguage)
  if (!pack.rounds.length) errors.push(packErrors.noRounds)
  else if (!hasThemeInEachRound(pack)) errors.push(packErrors.noTheme)
  else if (!hasQuestionInEachTheme(pack)) errors.push(packErrors.noQuestion)
  else if (!hasScenarioInEachQuestion(pack)) errors.push(packErrors.noScenario)

  return errors
}

function infoElement(info: Info = {}): Element[] {
  const { authors, sources, comments, showmanComments } = info
  const elements = [
    ...(authors?.length
      ? [
          h(
            'authors',
            {},
            authors.map(author => h('author', {}, author))
          ),
        ]
      : []),
    ...(sources?.length
      ? [
          h(
            'sources',
            {},
            sources.map(source => h('source', {}, source))
          ),
        ]
      : []),
    ...(comments ? [h('comments', {}, comments)] : []),
    ...(showmanComments ? [h('showmanComments', {}, showmanComments)] : []),
  ]
  return elements.length ? [h('info', {}, elements)] : []
}

async function contentItems(events: ScenarioEvent[], files: FileResolver, place: string) {
  const items: Element[] = []
  for (const { type, placement, duration, waitForFinish, data } of events) {
    const attributes = {
      type: type === 'text' ? undefined : type,
      // The game plays audio in the background by default, so its placement is always explicit
      placement: placement === 'screen' && type !== 'audio' ? undefined : placement,
      duration: duration ? formatTimeSpan(duration) : undefined,
      waitForFinish: waitForFinish ? undefined : 'False',
    }
    if (type === 'text' || type === 'marker') {
      items.push(h('item', attributes, data.text ?? ''))
      continue
    }
    const file = await files.resolve(data.file, type, place)
    if (!file) {
      files.warnings.push(`Не выбран файл: ${place}. Событие не попало в пак`)
      continue
    }
    items.push(h('item', { ...attributes, isRef: file.isRef ? 'True' : undefined }, file.value))
  }
  return items
}

const priceRange = (question: Question) => {
  const { questionPriceType, realprice = 0, realpriceFrom, realpriceTo, realpriceStep } = question
  switch (questionPriceType) {
    case 'fixed':
      return [realprice, realprice, 0]

    case 'minMax':
      return [0, 0, 0]

    case 'byPlayer':
      return [realpriceFrom || 0, realpriceTo || 0, realpriceStep || 0]
  }
}

async function questionParams(question: Question, files: FileResolver, place: string) {
  const simple = (name: string, value: string | number | undefined) =>
    value === undefined || value === '' ? [] : [h('param', { name }, String(value))]
  const params: Element[] = []

  if (isSecret(question.type) || !(question.type in questionTypes)) {
    params.push(...simple('theme', question.realtheme))
    const range = priceRange(question)
    if (range) {
      const [minimum, maximum, step] = range
      const numberSet = h('numberSet', { minimum, maximum, step })
      params.push(h('param', { name: 'price', type: 'numberSet' }, [numberSet]))
    }
    if (question.transferToSelf !== undefined)
      params.push(...simple('selectionMode', question.transferToSelf ? 'any' : 'exceptCurrent'))
  }

  const markerIndex = question.scenario.findIndex(({ type }) => type === 'marker')
  const isContent = ({ type }: ScenarioEvent) => type !== 'marker'
  const questionEvents =
    markerIndex === -1 ? question.scenario : question.scenario.slice(0, markerIndex)
  const answerEvents = markerIndex === -1 ? [] : question.scenario.slice(markerIndex + 1)

  const content = await contentItems(questionEvents, files, place)
  if (content.length) params.push(h('param', { name: 'question', type: 'content' }, content))
  const answer = await contentItems(answerEvents.filter(isContent), files, place)
  if (answer.length) params.push(h('param', { name: 'answer', type: 'content' }, answer))

  const { answerType, answerOptions = [], answerDeviation, answerDuration } = question
  params.push(...simple('answerType', answerType))
  if (answerType === 'select') {
    const options: Element[] = []
    for (const { label, content } of answerOptions) {
      const items = await contentItems([content], files, `вариант ответа ${label}, ${place}`)
      options.push(h('param', { name: label, type: 'content' }, items))
    }
    params.push(h('param', { name: 'answerOptions', type: 'group' }, options))
  }
  if (answerType === 'number' || answerType === 'point')
    params.push(...simple('answerDeviation', answerDeviation))
  params.push(...simple('answerDuration', answerDuration || undefined))
  if (question.type === 'forAll' || !(question.type in questionTypes))
    params.push(...simple('completionMode', question.completionMode))
  params.push(...(question.extraParams ?? []))
  return params
}

async function questionElement(question: Question, files: FileResolver, place: string) {
  const { price, type, info, script, incorrectAnswers = [] } = question
  const answers = (list: string[]) => list.map(answer => h('answer', {}, answer))
  const right = question.correctAnswers.length ? question.correctAnswers : ['']
  const params = price === emptyPrice ? [] : await questionParams(question, files, place)
  return h('question', { price, type: type === 'simple' ? undefined : type }, [
    ...infoElement(info),
    ...(script ? [script] : []),
    ...(params.length ? [h('params', {}, params)] : []),
    h('right', {}, answers(right)),
    ...(incorrectAnswers.length ? [h('wrong', {}, answers(incorrectAnswers))] : []),
  ])
}

export async function generate(pack: Pack) {
  const zip = new JSZip()
  const files = new FileResolver(zip, pack.uuid)

  const rounds: Element[] = []
  for (const round of pack.rounds) {
    const themes: Element[] = []
    for (const theme of round.themes) {
      const questions: Element[] = []
      for (const question of theme.questions) {
        const place = `вопрос за ${question.price} в теме «${theme.name}» в раунде «${round.name}»`
        questions.push(await questionElement(question, files, place))
      }
      themes.push(
        h('theme', { name: theme.name }, [
          ...infoElement(theme.info),
          h('questions', {}, questions),
        ])
      )
    }
    rounds.push(
      h('round', { name: round.name, type: round.type }, [
        ...infoElement(round.info),
        h('themes', {}, themes),
      ])
    )
  }

  const logo = await files.resolve(pack.logo, 'image', 'логотип пака')
  const tags = pack.tags ?? []
  const packageTag = h(
    'package',
    {
      xmlns: namespace,
      name: pack.name,
      version: format.latestVersion,
      id: pack.uuid,
      restriction: pack.restriction,
      date: pack.date,
      publisher: pack.publisher,
      contactUri: pack.contactUri,
      difficulty: pack.difficulty,
      logo: logo && (logo.isRef ? `@${logo.value}` : logo.value),
      language: pack.language,
      generator: 'sipacker',
    },
    [
      ...(tags.length
        ? [
            h(
              'tags',
              {},
              tags.map(tag => h('tag', {}, tag))
            ),
          ]
        : []),
      ...(pack.global ? [pack.global] : []),
      ...infoElement({
        authors: pack.authors,
        sources: pack.sources,
        comments: pack.comment,
        showmanComments: pack.showmanComments,
      }),
      h('rounds', {}, rounds),
    ]
  )

  const declaration = `<?xml version="${format.xmlVersion}" encoding="${format.encoding}"?>`
  zip.file('content.xml', bom + declaration + toXml(packageTag))

  const result = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' })
  return { result, warnings: files.warnings }
}
