import { init } from './indexeddb'
import type { Pack } from 'types'

export async function loadLocalPack(packUUID: string) {
  const db = init()
  let pack = await db.packs.get(packUUID)
  return pack ?? null
}

export async function loadLocalPacks() {
  const db = init()
  const packs = await db.packs.toArray()
  return packs
}

export async function saveLocalPack(pack: Pack) {
  const db = init()
  await db.packs.put(pack)
}

export async function deleteLocalPack(packUUID: string) {
  const db = init()
  await db.packs.delete(packUUID)
}
