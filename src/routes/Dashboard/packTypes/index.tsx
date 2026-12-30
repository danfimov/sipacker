import React from 'react'
import styles from '../styles.module.scss'
import { BsPlus } from 'react-icons/bs'
import Skeleton from '@mui/material/Skeleton'

import { getFile } from 'localStorage/fileStorage'
export { default as Upload } from './Upload'
export { default as ImportByURL } from './ImportByURL'
export { default as Pack } from './Pack'
import { useAppDispatch } from 'store/hooks'
import {
  fileRenderingStarted,
  fileRenderingStopped,
  setFileUnlinkCallback,
} from 'store/fileRenderingSlice'
import unknownFileType from 'assets/unknownFileType.svg'

export function Create() {
  return (
    <div className={[styles.packBase, styles.newPack].join(' ')}>
      <span>
        <BsPlus /> Создать новый пак
      </span>
    </div>
  )
}

export function Loading(props: { name?: string }) {
  return (
    <div className={[styles.packBase, styles.loading].join(' ')}>
      <Skeleton variant='rectangular' width='100%' height='100%' className={styles.skeleton} />
      {props.name && <span>Загрузка «{props.name}»</span>}
    </div>
  )
}

function PackImage(props: { src?: string }) {
  const [src, setSrc] = React.useState<string>()
  const dispatch = useAppDispatch()

  React.useEffect(() => {
    if (!src || !props.src) return
    dispatch(setFileUnlinkCallback({ fileURI: props.src, callback: () => setSrc(undefined) }))
  }, [src, dispatch, props.src])

  React.useEffect(() => {
    let cleanup = () => {}
    const fileURI = props.src
    if (fileURI) {
      ;(async () => {
        const file = await getFile(fileURI)
        if (file === null) return setSrc(undefined)

        if (!file.blob) {
          setSrc(file.type === 'unknown' ? unknownFileType : file.url)
        } else {
          const src = URL.createObjectURL(file.blob)
          setSrc(src)
        }
        dispatch(fileRenderingStarted({ fileURI, callback: () => setSrc(undefined) }))

        cleanup = () => {
          src?.startsWith('blob:') && URL.revokeObjectURL(src)
          dispatch(fileRenderingStopped({ fileURI }))
        }
      })()
    } else {
      setSrc(undefined)
    }
    return () => cleanup()
  }, [props.src, dispatch, src])

  return (
    <div className={styles.pictureContainer}>
      {src ? (
        <img src={src} alt='' className={styles.thumbnail} />
      ) : (
        <div className={styles.thumbnail} />
      )}
    </div>
  )
}

export default PackImage
