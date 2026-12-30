export type QuestionType = 'simple' | 'auction' | 'cat' | 'bagcat' | 'sponsored'
export type QuestionPriceType = 'fixed' | 'minMax' | 'byPlayer'

export type ScenarioEventType = 'text' | 'say' | 'image' | 'voice' | 'video' | 'marker'

/** *Field — это fileURI файла из хранилища */
export interface ScenarioEventData {
  text?: string
  say?: string
  imageField?: string
  audioField?: string
  videoField?: string
}

export interface ScenarioEvent {
  _id?: string
  type: ScenarioEventType
  duration: number
  data: ScenarioEventData
}

export interface Question {
  price: number
  type: QuestionType
  scenario: ScenarioEvent[]
  correctAnswers: string[]
  incorrectAnswers?: string[]
  realtheme?: string
  realprice?: number
  realpriceFrom?: number
  realpriceTo?: number
  realpriceStep?: number
  questionPriceType?: QuestionPriceType
  transferToSelf?: boolean
  detailsDisclosure?: string
}

export interface Theme {
  id?: number
  name: string
  questions: Question[]
}

export interface Round {
  name: string
  themes: Theme[]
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
  over18?: boolean
  publisher?: string
  logo?: string
  tags?: string[]
  authors?: string[]
  comment?: string
}

export type FileType = 'image' | 'audio' | 'video'

interface StoredFileBase {
  fileURI: string
  type: FileType | 'unknown'
  /** null — размер неизвестен */
  size: number | null
  fileName: string
  packUUID: string
  addedAt: number
}

/** Файл, содержимое которого лежит в IndexedDB */
export interface LocalFile extends StoredFileBase {
  type: FileType
  blob: Blob
  hash: string
  miniature?: Blob | null
  url?: undefined
}

/** Файл, добавленный по ссылке */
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
