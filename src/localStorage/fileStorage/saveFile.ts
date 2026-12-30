import hashFile from './hashFile'
import { nanoid } from 'nanoid'
import { init } from '../indexeddb'
import drawTransparentPattern from 'checkerboardjs'
import type { FileType, LocalFile, RemoteFile, UrlFileInfo } from 'types'

export const mimeTypes: Record<FileType, string[]> = {
  image: ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif'],
  audio: ['audio/mpeg', 'audio/wav', 'audio/ogg'],
  video: ['video/mp4'],
  html: ['text/html'],
}
export const allowedFileTypes = Object.values(mimeTypes).flat()

/** Storage file type for a mime type */
function getFileType(mimeType: string) {
  return (Object.keys(mimeTypes) as FileType[]).find(type => mimeTypes[type].includes(mimeType))
}

/** File from the browser or a Blob from a pack archive with filename assigned */
type NamedBlob = Blob & { filename?: string; name?: string }

export async function saveFile(blob: NamedBlob, packUUID: string) {
  const type = getFileType(blob.type)
  if (!type) {
    throw 'File mime-type is not supported'
  }
  const fileName = blob.filename ?? blob.name ?? 'Без названия'

  const db = init()
  const hash = await hashFile(blob)

  let results = await db.files.where({ packUUID, hash }).toArray()
  if (results.length) return results[0].fileURI

  const fileURI = nanoid()
  const fileObject: LocalFile = {
    fileURI,
    type,
    blob,
    size: blob.size,
    fileName,
    hash,
    packUUID,
    addedAt: Date.now(),
  }

  switch (type) {
    case 'image':
      fileObject.miniature = await generateMiniature(blob)
      break
  }

  await db.files.put(fileObject)
  return fileURI
}

export async function saveFileAsURL(url: string, file: UrlFileInfo, packUUID: string) {
  const db = init()

  let results = await db.files.where({ packUUID, url }).toArray()
  if (results.length) return results[0].fileURI

  const type = getFileType(file.type) ?? 'unknown'

  const fileURI = nanoid()
  const fileObject: RemoteFile = {
    fileURI,
    type,
    url,
    size: file.size,
    fileName: file.name,
    packUUID,
    addedAt: Date.now(),
  }

  await db.files.put(fileObject)
  return fileURI
}

const maxSize = 100
async function generateMiniature(blob: Blob) {
  const img = document.createElement('img')
  const src = URL.createObjectURL(blob)
  img.src = src
  await new Promise(resolve => (img.onload = resolve))
  const { width, height } = img
  const size = Math.min(width, height, maxSize)
  let newWidth = size,
    newHeight = size
  if (width > height) newHeight = (newWidth * height) / width
  else newWidth = (newHeight * width) / height

  const canvas = document.createElement('canvas')
  canvas.width = newWidth
  canvas.height = newHeight
  drawTransparentPattern(canvas)
  const ctx = canvas.getContext('2d')!
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height)
  const miniature = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve))
  URL.revokeObjectURL(src)
  return miniature
}
