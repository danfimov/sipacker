import type JSZip from 'jszip'
import type { FileType, UrlFileInfo } from 'types'
import { getFile } from '../fileStorage'
import { nanoid } from 'nanoid'
import { getUrlFileInfo } from 'components/FileStorage/Upload/AddForm'
import { saveFile, saveFileAsURL } from 'localStorage/fileStorage'
import signatures from './signatures.json'
import { extensionsMimeTypes, swapObject } from 'utils'

// resolve = pack -> zip (downloading)
// connect = zip -> pack (uploading)

export default class FileResolver {
  readonly warnings: string[] = []
  private readonly zip: JSZip
  private readonly packUUID: string
  private readonly resolvedFiles: Record<string, string> = {}
  private readonly resolvedURLs: Record<string, string> = {}
  private readonly folders: Record<string, JSZip> = {}

  constructor(zip: JSZip, packUUID: string) {
    this.zip = zip
    this.packUUID = packUUID
  }

  private getDir(folder: string) {
    // folder() возвращает null, только если передать RegExp
    this.folders[folder] ??= this.zip.folder(folder)!
    return this.folders[folder]
  }

  async resolve(fileURI: string | undefined, error: string) {
    if (!fileURI) return
    const folders: Record<FileType, string> = { image: 'Images', audio: 'Audio', video: 'Video' }

    const file = await getFile(fileURI)
    if (!file) throw `Файл не найден: Проверьте поле ${error}`

    if (!file.blob) {
      if (file.url.startsWith('https://'))
        this.warnings.push(
          `Файл «${file.fileName}» по адресу ${file.url} будет недоступен в SIGame последних версий, потому что игра не поддерживает протокол https. Поменяйте протокол на http или проголосуйте за поддержку https в официальной группе SIGame ВКонтакте. В веб-версии SIGame файлы с протоколом https отображаются корректно.`
        )
      return file.url
    }

    if (this.resolvedFiles[fileURI]) return this.resolvedFiles[fileURI]

    if (file.blob.size > 1024 * 1024)
      this.warnings.push(`Размер файла «${file.fileName}» превышает 1 МБ`)

    let id = nanoid()
    while (Object.values(this.resolvedFiles).includes(id)) id = nanoid()

    this.resolvedFiles[fileURI] = id
    const folder = this.getDir(folders[file.type])
    const extension = swapObject(extensionsMimeTypes)[file.blob.type]
    folder.file(`${id}.${extension}`, file.blob)

    return `@${id}.${extension}`
  }

  async connect(fileID: string | undefined) {
    if (!fileID) return

    if (fileID.startsWith('@')) {
      fileID = fileID.substring(1)

      const images = this.zip.folder('Images')
      const audio = this.zip.folder('Audio')
      const video = this.zip.folder('Video')

      const findFile = (fileID: string) => {
        for (let folder of [images, audio, video]) {
          const file = folder?.file(fileID) ?? folder?.file(encodeURIComponent(fileID))
          if (file) {
            return file
          }
        }
      }

      const zipEntry = findFile(fileID)
      if (!zipEntry) throw { error: 'File not found', file: fileID }
      const content = await zipEntry.async('blob')

      const mimeType = await getMimeType(content, fileID.split('.').at(-1) ?? '')
      const file = Object.assign(new Blob([content], { type: mimeType }), { filename: fileID })

      const fileURI = await saveFile(file, this.packUUID)
      return fileURI
    } else {
      try {
        if (this.resolvedURLs[fileID]) return this.resolvedURLs[fileID]

        let urlFile: UrlFileInfo
        try {
          urlFile = await getUrlFileInfo(fileID)
        } catch (e) {
          // URL is not fetchable (http, cors, unsupported mime, etc.) — store as unknown
          urlFile = {
            type: 'unknown',
            size: null,
            name: fileID.split('/').slice(-1)[0] || 'Без названия',
          }
        }

        const fileURI = await saveFileAsURL(fileID, urlFile, this.packUUID)
        this.resolvedURLs[fileID] = fileURI
        return fileURI
      } catch (e) {
        throw { error: e }
      }
    }
  }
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
          bytes.push(byte.toString(16))
        })

        resolve(bytes.join('').toUpperCase())
      }
    }

    fileReader.readAsArrayBuffer(blob.slice(start, start + length))
  })
}
