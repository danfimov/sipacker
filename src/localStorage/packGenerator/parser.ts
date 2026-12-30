import JSZip from 'jszip'
import { saveLocalPack, loadLocalPack } from 'localStorage/localPacks'
import { removeUndefined } from 'utils'
import xmlJS, { type Element } from 'xml-js'
import type { Pack, Question, QuestionPriceType, QuestionType, ScenarioEvent } from 'types'
import FileResolver from './fileResolver'

export interface ParseError {
  error: unknown
  file?: string
}

export default async function parse(blob: Blob): Promise<true | ParseError> {
  try {
    const zip = await JSZip.loadAsync(blob)
    const contentXML = zip.files['content.xml']
    if (!contentXML) {
      return { error: 'noContentXML' }
    }
    const packContent = await contentXML.async('string')
    const content = xmlJS.xml2js(packContent) as Element

    const n = (object: Element | undefined, property: string) => {
      if (!object?.elements) {
        return undefined
      }
      return object.elements.find(e => e.name === property)
    }

    const mapText = (array: Element | undefined) => {
      if (!array?.elements) {
        return []
      }
      return array.elements.map(getText).filter(text => text !== undefined)
    }

    const packageTag = n(content, 'package')
    if (!packageTag?.attributes) return { error: 'noContentXML' }
    const { id, name, version, difficulty, restriction, date, publisher, logo, language } =
      packageTag.attributes as Record<string, string | undefined>
    if (!id) return { error: 'noContentXML' }

    if ((await loadLocalPack(id)) !== null) return { error: 'packExist' }

    const files = new FileResolver(zip, id)

    const infoTag = n(packageTag, 'info')
    const rounds = await Promise.all(
      (n(packageTag, 'rounds')?.elements ?? []).map(async round => ({
        name: getAttribute(round, 'name') ?? '',
        themes: await Promise.all(
          (n(round, 'themes')?.elements ?? []).map(async theme => ({
            name: getAttribute(theme, 'name') ?? '',
            questions: await Promise.all(
              (n(theme, 'questions')?.elements ?? []).map(async (question): Promise<Question> => {
                const type = (getAttribute(n(question, 'type'), 'name') ?? 'simple') as QuestionType

                const typeParam = (name: string) => {
                  const type = n(question, 'type')
                  const param = type?.elements?.find(param => getAttribute(param, 'name') === name)
                  return param && getText(param)
                }

                let questionPriceType: QuestionPriceType | undefined
                let priceRange: RegExpMatchArray | null = null
                if (type === 'bagcat') {
                  const cost = typeParam('cost') ?? ''
                  // Price chosen by the player: [from;to]/step, step is optional
                  priceRange = cost.match(/^\[(\d+);(\d+)\](?:\/(\d+))?/)
                  if (priceRange) questionPriceType = 'byPlayer'
                  else questionPriceType = Number(cost) > 0 ? 'fixed' : 'minMax'
                }

                return {
                  correctAnswers: mapText(n(question, 'right')),
                  detailsDisclosure: type === 'bagcat' ? typeParam('knows') : undefined,
                  incorrectAnswers: mapText(n(question, 'wrong')),
                  price: Number(getAttribute(question, 'price')),
                  questionPriceType,
                  realprice:
                    type === 'cat' || (type === 'bagcat' && questionPriceType === 'fixed')
                      ? Number(typeParam('cost')) || 100
                      : undefined,
                  realpriceFrom: priceRange ? Number(priceRange[1]) : undefined,
                  realpriceStep: priceRange?.[3] ? Number(priceRange[3]) : undefined,
                  realpriceTo: priceRange ? Number(priceRange[2]) : undefined,
                  realtheme: ['bagcat', 'cat'].includes(type) ? typeParam('theme') : undefined,
                  scenario: await Promise.all(
                    (n(question, 'scenario')?.elements ?? []).map(
                      async (atom): Promise<ScenarioEvent> => {
                        const type = (getAttribute(atom, 'type') ?? 'text') as ScenarioEvent['type']
                        return {
                          type,
                          duration: Number(getAttribute(atom, 'time')) || 3,
                          data: await (async () => {
                            const atomType = type
                            const atomContent = getText(atom)
                            switch (atomType) {
                              case 'text':
                                return { text: atomContent }

                              case 'say':
                                return { say: atomContent }

                              case 'image':
                                return { imageField: await files.connect(atomContent) }

                              case 'voice':
                                return { audioField: await files.connect(atomContent) }

                              case 'video':
                                return { videoField: await files.connect(atomContent) }

                              default:
                                return {}
                            }
                          })(),
                        }
                      }
                    )
                  ),
                  transferToSelf:
                    type === 'bagcat' ? typeParam('self')?.toLowerCase() === 'true' : undefined,
                  type,
                }
              })
            ),
          }))
        ),
      }))
    )

    const authors = mapText(n(infoTag, 'authors'))
    const tags = mapText(n(packageTag, 'tags'))

    const pack = removeUndefined<Pack>({
      uuid: id,
      name: name ?? '',
      version: Number(version),
      difficulty: Number(difficulty),
      creationTime: Date.now(),
      over18: restriction === '18+',
      date,
      authors,
      publisher,
      tags,
      logo: await files.connect(logo),
      language: language || '',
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

const getAttribute = (element: Element | undefined, name: string) => {
  const value = element?.attributes?.[name]
  return value === undefined ? undefined : String(value)
}

const getText = (element: Element) => {
  const text = element.elements?.[0]?.text
  return text === undefined ? undefined : String(text)
}
