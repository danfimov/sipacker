import type { Element } from 'xml-js'

export type KnownQuestionType =
  | 'simple'
  | 'stake'
  | 'stakeAll'
  | 'secret'
  | 'secretPublicPrice'
  | 'secretNoQuestion'
  | 'noRisk'
  | 'forAll'
/** SIGame allows custom question types, they are kept as is */
export type QuestionType = KnownQuestionType | (string & {})

/** nominal: price from the round table, minMax: minimum or maximum price of the round */
type QuestionPriceType = 'nominal' | 'fixed' | 'minMax' | 'byPlayer'

/** An empty string is a plain text answer */
export type AnswerType = '' | 'select' | 'number' | 'point' | 'client'

export type FileContentType = 'image' | 'audio' | 'video' | 'html'
/** Events after the marker are played after the answer */
export type ScenarioEventType = 'text' | FileContentType | 'marker'
export type Placement = 'screen' | 'replic' | 'background'

interface ScenarioEventData {
  text?: string
  /** fileURI of a stored file */
  file?: string
}

export interface ScenarioEvent {
  _id?: string
  type: ScenarioEventType
  placement: Placement
  /** Seconds, undefined: the game decides */
  duration?: number
  /** false: the event is played together with the next one */
  waitForFinish: boolean
  data: ScenarioEventData
}

export interface AnswerOption {
  label: string
  content: ScenarioEvent
}

export interface Info {
  authors?: string[]
  sources?: string[]
  comments?: string
  showmanComments?: string
}

export interface Question {
  /** -1: an empty cell of the round table */
  price: number
  type: QuestionType
  scenario: ScenarioEvent[]
  correctAnswers: string[]
  incorrectAnswers?: string[]
  answerType?: AnswerType
  answerOptions?: AnswerOption[]
  /** Allowed error of a number or point answer */
  answerDeviation?: number
  /** Seconds */
  answerDuration?: number
  completionMode?: string
  realtheme?: string
  realprice?: number
  realpriceFrom?: number
  realpriceTo?: number
  realpriceStep?: number
  questionPriceType?: QuestionPriceType
  transferToSelf?: boolean
  info?: Info
  /** Parts of the source XML the editor cannot edit, exported unchanged */
  script?: Element
  extraParams?: Element[]
}

export interface Theme {
  id?: number
  name: string
  questions: Question[]
  info?: Info
}

export interface Round {
  name: string
  /** undefined: a regular round */
  type?: string
  themes: Theme[]
  info?: Info
}

export interface Pack {
  uuid: string
  name: string
  version: number
  creationTime: number
  date?: string
  difficulty: number
  language: string
  rounds: Round[]
  restriction?: string
  publisher?: string
  contactUri?: string
  logo?: string
  tags?: string[]
  authors?: string[]
  sources?: string[]
  comment?: string
  showmanComments?: string
  /** Shared authors and sources that other fields refer to, exported unchanged */
  global?: Element
}

export type FileType = FileContentType

interface StoredFileBase {
  fileURI: string
  type: FileType | 'unknown'
  /** null: size is unknown */
  size: number | null
  fileName: string
  packUUID: string
  addedAt: number
}

/** File whose content is stored in IndexedDB */
export interface LocalFile extends StoredFileBase {
  type: FileType
  blob: Blob
  hash: string
  miniature?: Blob | null
  url?: undefined
}

/** File added by URL */
export interface RemoteFile extends StoredFileBase {
  url: string
  blob?: undefined
  miniature?: undefined
}

export type StoredFile = LocalFile | RemoteFile

export interface UrlFileInfo {
  type: string
  size: number | null
  name: string
}
