import JSZip from 'jszip'
import { saveLocalPack, loadLocalPack } from 'localStorage/localPacks'
import { upgradeQuestionType } from 'localStorage/upgradePack'
import { isSecret, removeUndefined } from 'utils'
import { format, uuidRegex } from 'consts'
import { v4 as uuidv4 } from 'uuid'
import xmlJS, { type Element } from 'xml-js'
import type {
  AnswerOption,
  AnswerType,
  FileContentType,
  Info,
  Pack,
  Placement,
  Question,
  ScenarioEvent,
} from 'types'
import FileResolver from './fileResolver'
import { parseTimeSpan } from './timeSpan'
import { attribute, child, children, h, text } from './xml'

interface ParseError {
  error: unknown
  file?: string
}

export default async function parse(blob: Blob): Promise<true | ParseError> {
  try {
    const zip = await JSZip.loadAsync(blob)
    const contentXML = zip.files['content.xml']
    if (!contentXML) return { error: 'noContentXML' }
    const content = parseXml(await contentXML.async('string'))

    const packageTag = child(content, 'package')
    if (!packageTag) return { error: 'noContentXML' }
    const version = Number(attribute(packageTag, 'version') ?? format.latestVersion)
    if (version > format.latestVersion) return { error: 'unsupportedVersion' }

    const id = attribute(packageTag, 'id')?.toLowerCase()
    const uuid = id && new RegExp(`^${uuidRegex}$`).test(id) ? id : uuidv4()
    if ((await loadLocalPack(uuid)) !== null) return { error: 'packExist' }

    const files = new FileResolver(zip, uuid)

    // Files are saved one by one, otherwise the same file could be stored twice
    const rounds: Pack['rounds'] = []
    for (const roundTag of children(child(packageTag, 'rounds'), 'round')) {
      const themes: Pack['rounds'][number]['themes'] = []
      for (const themeTag of children(child(roundTag, 'themes'), 'theme')) {
        const questions: Question[] = []
        for (const questionTag of children(child(themeTag, 'questions'), 'question')) {
          // Older versions of this editor could mark the old structure as version 5
          const legacy = version < 5 || child(questionTag, 'scenario')
          questions.push(await (legacy ? parseQuestionV4 : parseQuestionV5)(questionTag, files))
        }
        const name = attribute(themeTag, 'name') ?? ''
        themes.push(removeUndefined({ name, info: parseInfo(themeTag), questions }))
      }
      rounds.push(
        removeUndefined({
          name: attribute(roundTag, 'name') ?? '',
          type: parseRoundType(attribute(roundTag, 'type')),
          info: parseInfo(roundTag),
          themes,
        })
      )
    }

    const info = parseInfo(packageTag)
    const pack = removeUndefined<Pack>({
      uuid,
      name: attribute(packageTag, 'name') ?? '',
      version: format.latestVersion,
      difficulty: Number(attribute(packageTag, 'difficulty')) || 5,
      creationTime: Date.now(),
      restriction: attribute(packageTag, 'restriction'),
      date: attribute(packageTag, 'date'),
      publisher: attribute(packageTag, 'publisher'),
      contactUri: attribute(packageTag, 'contactUri'),
      language: attribute(packageTag, 'language') ?? '',
      logo: await files.connectLogo(attribute(packageTag, 'logo')),
      tags: children(child(packageTag, 'tags'), 'tag').map(text),
      authors: info?.authors ?? [],
      sources: info?.sources,
      comment: info?.comments,
      showmanComments: info?.showmanComments,
      global: child(packageTag, 'global') ?? (await parseGlobalV4(zip)),
      rounds,
    })
    await saveLocalPack(pack)
    return true
  } catch (e) {
    console.error(e)
    return isParseError(e) ? e : { error: e }
  }
}

const isParseError = (e: unknown): e is ParseError =>
  typeof e === 'object' && e !== null && 'error' in e && Boolean(e.error)

const parseXml = (xml: string) => xmlJS.xml2js(xml) as Element

const parseRoundType = (type: string | undefined) => {
  if (type === 'themeList') return 'final'
  return type === 'standart' || type === 'table' ? undefined : type
}

function parseInfo(owner: Element): Info | undefined {
  const tag = child(owner, 'info')
  if (!tag) return undefined
  const list = (name: string, item: string) => {
    const values = children(child(tag, name), item).map(text)
    return values.length ? values : undefined
  }
  return removeUndefined<Info>({
    authors: list('authors', 'author'),
    sources: list('sources', 'source'),
    comments: text(child(tag, 'comments')) || undefined,
    showmanComments: text(child(tag, 'showmanComments')) || undefined,
  })
}

/** Version 4 keeps shared authors and sources in separate files */
async function parseGlobalV4(zip: JSZip): Promise<Element | undefined> {
  const roots: Element[] = []
  for (const [path, name] of [
    ['Texts/authors.xml', 'Authors'],
    ['Texts/sources.xml', 'Sources'],
  ]) {
    const xml = await zip.file(path)?.async('string')
    const root = xml && child(parseXml(xml), name)
    if (root && root.elements?.length) roots.push(h(name, {}, root.elements))
  }
  return roots.length ? h('global', {}, roots) : undefined
}

const parseAnswers = (question: Element) => ({
  correctAnswers: children(child(question, 'right'), 'answer').map(text).filter(Boolean),
  incorrectAnswers: children(child(question, 'wrong'), 'answer').map(text).filter(Boolean),
})

type PriceFields = Pick<
  Question,
  'questionPriceType' | 'realprice' | 'realpriceFrom' | 'realpriceTo' | 'realpriceStep'
>

function parsePrice(minimum: number, maximum: number, step: number): PriceFields {
  if (!minimum && !maximum) return { questionPriceType: 'minMax' }
  if (minimum === maximum) return { questionPriceType: 'fixed', realprice: minimum }
  return {
    questionPriceType: 'byPlayer',
    realpriceFrom: minimum,
    realpriceTo: maximum,
    realpriceStep: step || undefined,
  }
}

const fileTypes = ['image', 'audio', 'video', 'html']
const isFileType = (type: string): type is FileContentType => fileTypes.includes(type)

const marker = (): ScenarioEvent => ({
  type: 'marker',
  placement: 'screen',
  waitForFinish: true,
  data: {},
})

async function parseQuestionV4(question: Element, files: FileResolver): Promise<Question> {
  const typeTag = child(question, 'type')
  const params = new Map(
    children(typeTag, 'param').map(param => [attribute(param, 'name') ?? '', text(param)])
  )
  const legacyType = attribute(typeTag, 'name') ?? 'simple'
  const type = upgradeQuestionType(legacyType, params.get('knows'))

  let secret: Partial<Question> = {}
  if (isSecret(type)) {
    const cost = params.get('cost') ?? ''
    // Price chosen by the player: [from;to]/step, step is optional
    const range = cost.match(/^\[(\d+);(\d+)\](?:\/(\d+))?/)
    const [from, to, step] = range ? range.slice(1).map(Number) : [Number(cost), Number(cost), 0]
    secret = {
      ...parsePrice(from || 0, to || 0, step),
      realtheme: params.get('theme') || undefined,
      transferToSelf: legacyType === 'bagcat' && params.get('self')?.toLowerCase() === 'true',
    }
  }

  const scenario: ScenarioEvent[] = []
  for (const atom of children(child(question, 'scenario'), 'atom')) {
    const atomType = attribute(atom, 'type') ?? 'text'
    const time = Number(attribute(atom, 'time')) || 0
    const type = atomType === 'voice' ? 'audio' : atomType
    if (type === 'marker') {
      scenario.push(marker())
      continue
    }
    const event = {
      placement: { say: 'replic', audio: 'background' }[type] ?? 'screen',
      duration: time > 0 ? time : undefined,
      waitForFinish: time !== -1,
    } as Pick<ScenarioEvent, 'placement' | 'duration' | 'waitForFinish'>
    const value = text(atom)
    if (isFileType(type)) {
      const isRef = value.startsWith('@')
      const file = await files.connect(isRef ? value.slice(1) : value, isRef, type)
      scenario.push(removeUndefined<ScenarioEvent>({ ...event, type, data: { file } }))
    } else {
      // Line breaks were written as \n by this editor
      const data = { text: value.replaceAll('\\n', '\n') }
      scenario.push(removeUndefined<ScenarioEvent>({ ...event, type: 'text', data }))
    }
  }

  const known = ['simple', 'stake', 'noRisk'].includes(type) || isSecret(type)
  return removeUndefined<Question>({
    price: Number(attribute(question, 'price')),
    type,
    scenario,
    ...parseAnswers(question),
    ...secret,
    info: parseInfo(question),
    extraParams:
      !known && params.size
        ? [...params].map(([name, value]) => h('param', { name }, value))
        : undefined,
  })
}

const typeAliases: Record<string, string> = {
  '': 'simple',
  withButton: 'simple',
  forYourself: 'noRisk',
}

const knownParams = [
  'question',
  'answer',
  'answerType',
  'answerOptions',
  'answerDeviation',
  'answerDuration',
  'completionMode',
  'theme',
  'price',
  'selectionMode',
]

async function parseContent(param: Element | undefined, files: FileResolver) {
  const events: ScenarioEvent[] = []
  for (const item of children(param, 'item')) {
    const type = attribute(item, 'type') ?? 'text'
    const event = {
      placement: (attribute(item, 'placement') ??
        (type === 'audio' ? 'background' : 'screen')) as Placement,
      duration: parseTimeSpan(attribute(item, 'duration')),
      waitForFinish: attribute(item, 'waitForFinish')?.toLowerCase() !== 'false',
    }
    const value = text(item)
    if (isFileType(type)) {
      const isRef = attribute(item, 'isRef')?.toLowerCase() === 'true'
      const file = await files.connect(value, isRef, type)
      events.push(removeUndefined<ScenarioEvent>({ ...event, type, data: { file } }))
    } else {
      events.push(removeUndefined<ScenarioEvent>({ ...event, type: 'text', data: { text: value } }))
    }
  }
  return events
}

async function parseQuestionV5(question: Element, files: FileResolver): Promise<Question> {
  const typeName = attribute(question, 'type') ?? ''
  const type = typeAliases[typeName] ?? typeName
  const params = children(child(question, 'params'), 'param')
  const param = (name: string) => params.find(param => attribute(param, 'name') === name)
  const simple = (name: string) => text(param(name)) || undefined
  const number = (name: string) => {
    const value = simple(name)
    return value === undefined || Number.isNaN(Number(value)) ? undefined : Number(value)
  }

  const answer = await parseContent(param('answer'), files)
  const scenario = await parseContent(param('question'), files)

  const answerOptions: AnswerOption[] = []
  for (const option of children(param('answerOptions'), 'param')) {
    const [content] = await parseContent(option, files)
    if (content) answerOptions.push({ label: attribute(option, 'name') ?? '', content })
  }

  let price: PriceFields = { questionPriceType: isSecret(type) ? 'nominal' : undefined }
  const numberSet = child(param('price'), 'numberSet')
  if (numberSet) {
    const value = (name: string) => Number(attribute(numberSet, name)) || 0
    price = parsePrice(value('minimum'), value('maximum'), value('step'))
  }

  const extraParams = params.filter(param => !knownParams.includes(attribute(param, 'name') ?? ''))
  const selectionMode = simple('selectionMode')

  return removeUndefined<Question>({
    price: Number(attribute(question, 'price')),
    type,
    scenario: answer.length ? [...scenario, marker(), ...answer] : scenario,
    ...parseAnswers(question),
    answerType: simple('answerType') as AnswerType | undefined,
    answerOptions: answerOptions.length ? answerOptions : undefined,
    answerDeviation: number('answerDeviation'),
    answerDuration: number('answerDuration'),
    completionMode: simple('completionMode'),
    realtheme: simple('theme'),
    ...price,
    transferToSelf: selectionMode || isSecret(type) ? selectionMode === 'any' : undefined,
    info: parseInfo(question),
    script: child(question, 'script'),
    extraParams: extraParams.length ? extraParams : undefined,
  })
}
