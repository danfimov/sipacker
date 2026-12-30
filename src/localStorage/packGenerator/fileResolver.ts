import type JSZip from 'jszip'
import type { FileContentType, UrlFileInfo } from 'types'
import { getFile } from '../fileStorage'
import { nanoid } from 'nanoid'
import { getUrlFileInfo } from 'components/FileStorage/Upload/AddForm'
import { saveFile, saveFileAsURL } from 'localStorage/fileStorage'
import signatures from './signatures.json'
import { extensionsMimeTypes } from 'utils'

// resolve = pack -> zip (downloading)
// connect = zip -> pack (uploading)

const folders: Record<FileContentType, string> = {
  image: 'Images',
  audio: 'Audio',
  video: 'Video',
  html: 'Html',
}

/** Sizes in MB above which SIGame considers a file too large */
const sizeLimits: Record<FileContentType, number> = { image: 1, audio: 5, video: 10, html: 10 }

/** isRef: value is a name of a file inside the pack, otherwise it is a URL */
interface FileReference {
  value: string
  isRef: boolean
}

/** Names inside the archive may be URI-encoded */
const decode = (name: string) => {
  try {
    return decodeURIComponent(name)
  } catch (e) {
    return name
  }
}

export default class FileResolver {
  readonly warnings: string[] = []
  private readonly zip: JSZip
  private readonly packUUID: string
  private readonly resolvedFiles = new Map<string, FileReference>()
  private readonly connectedFiles = new Map<string, string>()

  constructor(zip: JSZip, packUUID: string) {
    this.zip = zip
    this.packUUID = packUUID
  }

  async resolve(
    fileURI: string | undefined,
    type: FileContentType,
    place: string
  ): Promise<FileReference | undefined> {
    if (!fileURI) return
    const key = `${type}/${fileURI}`
    const resolved = this.resolvedFiles.get(key)
    if (resolved) return resolved

    const file = await getFile(fileURI)
    if (!file) throw `Файл не найден: ${place}`

    if (!file.blob) {
      if (file.url.startsWith('https://'))
        this.warnings.push(
          `Файл «${file.fileName}» по адресу ${file.url} будет недоступен в SIGame последних версий, потому что игра не поддерживает протокол https. Поменяйте протокол на http или проголосуйте за поддержку https в официальной группе SIGame ВКонтакте. В веб-версии SIGame файлы с протоколом https отображаются корректно.`
        )
      return { value: file.url, isRef: false }
    }

    const limit = sizeLimits[type]
    if (file.blob.size > limit * 1024 * 1024)
      this.warnings.push(`Размер файла «${file.fileName}» превышает ${limit} МБ`)

    const name = `${nanoid()}.${getExtension(file.fileName, file.blob.type)}`
    this.zip.file(`${folders[type]}/${name}`, file.blob)
    const reference = { value: name, isRef: true }
    this.resolvedFiles.set(key, reference)
    return reference
  }

  async connectLogo(logo: string | undefined) {
    if (!logo) return
    const isRef = logo.startsWith('@')
    return this.connect(isRef ? logo.slice(1) : logo, isRef, 'image')
  }

  async connect(value: string, isRef: boolean, type: FileContentType) {
    if (!value) return
    const key = isRef ? `${type}/${value}` : value
    const fileURI =
      this.connectedFiles.get(key) ??
      (await (isRef ? this.connectFile(value, type) : this.connectURL(value)))
    this.connectedFiles.set(key, fileURI)
    return fileURI
  }

  private async connectFile(name: string, type: FileContentType) {
    const paths = [folders[type], ...Object.values(folders)].map(dir => `${dir}/${name}`)
    const entries = Object.values(this.zip.files)
    const zipEntry = paths
      .map(path =>
        entries.find(entry => entry.name === path || decode(entry.name) === decode(path))
      )
      .find(entry => entry !== undefined)
    if (!zipEntry) throw { error: 'File not found', file: name }
    const content = await zipEntry.async('blob')

    const mimeType = await getMimeType(content, name.split('.').at(-1)?.toLowerCase() ?? '')
    const file = Object.assign(new Blob([content], { type: mimeType }), { filename: name })
    try {
      return await saveFile(file, this.packUUID)
    } catch (e) {
      throw { error: e, file: name }
    }
  }

  private async connectURL(url: string) {
    try {
      let urlFile: UrlFileInfo
      try {
        urlFile = await getUrlFileInfo(url)
      } catch (e) {
        // URL is not fetchable (http, cors, unsupported mime, etc.) — store as unknown
        urlFile = {
          type: 'unknown',
          size: null,
          name: url.split('/').slice(-1)[0] || 'Без названия',
        }
      }
      return await saveFileAsURL(url, urlFile, this.packUUID)
    } catch (e) {
      throw { error: e }
    }
  }
}

/** Keeps the original extension if it matches the content */
function getExtension(fileName: string, mimeType: string) {
  const extension = fileName.split('.').at(-1)?.toLowerCase() ?? ''
  if (extensionsMimeTypes[extension] === mimeType) return extension
  return Object.entries(extensionsMimeTypes).find(([, mime]) => mime === mimeType)?.[0] ?? extension
}

async function getMimeType(blob: Blob, extension: string): Promise<string | undefined> {
  for (let { signs, mime } of signatures) {
    for (let signature of signs) {
      const [offset, bytes] = signature.split(',')

      const fileBytes = await getBytes(blob, Number(offset), bytes.length / 2)
      if (fileBytes === bytes) return mime
    }
  }
  return extensionsMimeTypes[extension]
}

function getBytes(blob: Blob, start: number, length: number) {
  return new Promise<string>(resolve => {
    let fileReader = new FileReader()

    fileReader.onloadend = () => {
      if (fileReader.readyState === FileReader.DONE) {
        const uint = new Uint8Array(fileReader.result as ArrayBuffer)
        const bytes: string[] = []

        uint.forEach(byte => {
          // DO NOT use .map because it won't work with 16 hex
          bytes.push(byte.toString(16).padStart(2, '0'))
        })

        resolve(bytes.join('').toUpperCase())
      }
    }

    fileReader.readAsArrayBuffer(blob.slice(start, start + length))
  })
}
