import React from 'react'
import type { FileType, StoredFile } from 'types'
import styles from './styles.module.scss'
import { getRecent } from 'localStorage/fileStorage'
import File from './File'
import Typography from '@mui/material/Typography'
import { useBottomScrollListener } from '../../hooks/useBottomScrollListener'
import mergeRefs from 'react-merge-refs'

export interface ListHandle {
  reset(): void
}

interface Props {
  /** UUID пака → название */
  packs: Record<string, string | undefined>
  handleSelect: (fileURI: string) => void
  acceptableType?: FileType
}

interface PackGroup {
  packName?: string
  files: StoredFile[]
}

const List = React.forwardRef<ListHandle, Props>((props, ref) => {
  const fetchedFilesRef = React.useRef<StoredFile[]>([])
  const [mappedFiles, setMappedFiles] = React.useState<PackGroup[]>([])
  const [offset, setOffset] = React.useState(0)
  const scrollRef = useBottomScrollListener<HTMLDivElement>(() => setOffset(offset + 20), {
    offset: 100,
  })
  const contentRef = React.useRef<HTMLDivElement>(null)

  React.useImperativeHandle(ref, () => ({
    reset() {
      fetchedFilesRef.current = []
      setMappedFiles([])
      if (contentRef.current) contentRef.current.scrollTop = 0
      setOffset(0)
    },
  }))

  const mapFiles = async (offset: number) => {
    offset = Math.max(offset, 0)
    const newFiles = await getRecent(Object.keys(props.packs), offset)
    const newFetchedFiles = fetchedFilesRef.current.concat(newFiles)
    fetchedFilesRef.current = newFetchedFiles

    const newMappedFiles: PackGroup[] = []
    let packSwitchUUID: string | undefined
    for (let file of newFetchedFiles) {
      if (packSwitchUUID !== file.packUUID) {
        packSwitchUUID = file.packUUID
        newMappedFiles.push({
          packName: props.packs[packSwitchUUID],
          files: [file],
        })
      } else {
        newMappedFiles[newMappedFiles.length - 1].files.push(file)
      }
    }

    setMappedFiles(newMappedFiles)
  }

  React.useEffect(() => setOffset(-1), [props.packs])
  React.useEffect(() => {
    mapFiles(offset)
  }, [offset]) // eslint-disable-line react-hooks/exhaustive-deps

  const handleRemove = () => {
    fetchedFilesRef.current = []
    setMappedFiles([])
    setOffset(-1)
  }

  return (
    <div className={styles.list}>
      <div className={styles.content} ref={mergeRefs([contentRef, scrollRef])}>
        {mappedFiles.length ? (
          mappedFiles.map((packGroup, i) => (
            <div key={i}>
              <div className={styles.packDivider}>
                {packGroup.packName ? (
                  <>
                    Пак <b>{packGroup.packName}</b>
                  </>
                ) : (
                  <>Удаленный пак</>
                )}
              </div>
              <div className={styles.grid}>
                {packGroup.files.map((file, j) => (
                  <File
                    file={file}
                    key={`${i}_${j}`}
                    handleSelect={props.handleSelect}
                    onRemove={handleRemove}
                    disabled={file.type !== 'unknown' && file.type !== props.acceptableType}
                  />
                ))}
              </div>
            </div>
          ))
        ) : (
          <div className={styles.noFilesYet}>
            <Typography className={styles.hint}>Файлы не найдены</Typography>
            <Typography className={styles.hint}>Попробуйте изменить фильтры</Typography>
            <Typography className={styles.hint}>Загрузите файлы во вкладке Загрузка</Typography>
          </div>
        )}
      </div>
    </div>
  )
})

List.displayName = 'List'

export default List
