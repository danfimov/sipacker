import Dexie, { type Table } from 'dexie'
import type { Pack, StoredFile } from 'types'

type Database = Dexie & {
  packs: Table<Pack, string>
  files: Table<StoredFile, string>
}

export const init = () => {
  const db = new Dexie('sipacker') as Database
  db.version(1).stores({
    packs: [
      'uuid',
      // also: name, version, over18, date, publisher, difficulty, logo, language, tags, authors, comment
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
  return db
}
