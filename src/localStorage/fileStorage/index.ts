import { init } from '../indexeddb'
import { loadLocalPacks } from 'localStorage/localPacks'
export { allowedFileTypes, saveFile, saveFileAsURL } from './saveFile'

export async function getFile(fileURI: string) {
  const db = init()
  let file = await db.files.get(fileURI)
  return file ?? null
}

export async function getAllURIsFromPack(packUUID: string) {
  const db = init()
  return await db.files.where({ packUUID }).primaryKeys()
}

async function getPacksIDs() {
  const db = init()
  const packIDs = await db.files.toArray()
  return packIDs.map(({ packUUID }) => packUUID)
}

export async function getDeletedPacks() {
  const existingPacks = (await loadLocalPacks()).map(({ uuid }) => uuid)
  const allPacks = await getPacksIDs()
  return allPacks.filter(pack => !existingPacks.includes(pack))
}

export async function deleteFile(fileURI: string) {
  const db = init()
  await db.files.where('fileURI').equals(fileURI).delete()
}

const size = 20
export async function getRecent(filters: string[], offset = 0) {
  const db = init()
  if (filters.includes('null')) {
    filters.splice(filters.indexOf('null'), 1)
    const deletedPacks = await getDeletedPacks()
    filters.push(...deletedPacks)
  }
  const files = await db.files
    .where('packUUID')
    .anyOf(filters)
    .offset(offset)
    .limit(size)
    .reverse()
    .sortBy('addedAt')
  return files
}

export async function deleteFilesOfPack(packUUID: string) {
  const db = init()
  const files = await db.files.where({ packUUID }).primaryKeys()
  await db.files.bulkDelete(files)
}
