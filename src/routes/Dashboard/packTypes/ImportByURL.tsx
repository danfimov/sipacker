import type { RefObject } from 'react'
import type { PackUploaderHandle } from '../PackUploader'
import styles from '../styles.module.scss'
import { IoMdCloudDownload } from 'react-icons/io'

export default function ImportByURL(props: { packUploaderRef: RefObject<PackUploaderHandle> }) {
  return (
    <div
      className={[styles.packBase, styles.newPack, styles.upload].join(' ')}
      onClick={() => props.packUploaderRef.current?.open()}
      onKeyDown={e => e.key === 'Enter' && props.packUploaderRef.current?.open()}
      role='button'
      tabIndex={0}
    >
      <span>
        <IoMdCloudDownload /> Импортировать пак по URL
      </span>
    </div>
  )
}
