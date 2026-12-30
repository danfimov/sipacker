import Dexie, { type Table } from 'dexie'
import type { Pack, StoredFile } from 'types'
import { upgradePack } from './upgradePack'

type Database = Dexie & {
  packs: Table<Pack, string>
  files: Table<StoredFile, string>
}

export const init = () => {
  const db = new Dexie('sipacker') as Database
  db.version(1).stores({
    packs: [
      'uuid',
      // also: name, version, restriction, date, publisher, difficulty, logo, language, tags, authors, comment
    ].join(', '),
    files: [
      'fileURI',
      'type',
      'hash',
      'packUUID',
      'addedAt',
      // also: filename, blob
    ].join(', '),
  })
  db.version(2).stores({
    packs: ['uuid'].join(', '),
    files: [
      'fileURI',
      'type',
      'hash',
      'packUUID',
      'addedAt',
      '[packUUID+hash]',
      '[packUUID+url]',
    ].join(', '),
  })
  // Packs switched to the model of version 5 of the .siq format
  db.version(3)
    .stores({})
    .upgrade(transaction =>
      transaction
        .table('packs')
        .toCollection()
        .modify((pack, ref) => {
          ref.value = upgradePack(pack)
        })
    )
  return db
}
