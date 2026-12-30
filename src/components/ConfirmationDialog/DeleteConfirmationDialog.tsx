import React from 'react'
import ConfirmationDialog, { type ConfirmationDialogHandle } from 'components/ConfirmationDialog'
import { deleteFilesOfPack, getAllURIsFromPack } from 'localStorage/fileStorage'
import { deleteLocalPack, saveLocalPack } from 'localStorage/localPacks'
import { useNavigate } from 'react-router'
import { useAppDispatch, useAppSelector } from 'store/hooks'
import { loadPack } from 'store/packSlice'
import { fileUnlinked } from 'store/fileRenderingSlice'

export interface DeleteConfirmationDialogHandle {
  confirmPackDeletion(packUUID: string): Promise<boolean>
  confirmRoundDeletion(): Promise<boolean>
  confirmThemeDeletion(): Promise<boolean>
  confirmDeleteQuestion(round: number, themeIndex: number, questionPrice: number): Promise<boolean>
}

const DeleteConfirmationDialog = React.forwardRef<DeleteConfirmationDialogHandle>((_props, ref) => {
  const confirmationDialogRef = React.useRef<ConfirmationDialogHandle>(null)
  const navigate = useNavigate()
  const dispatch = useAppDispatch()
  const pack = useAppSelector(state => state.pack)

  React.useImperativeHandle(ref, () => ({
    async confirmPackDeletion(packUUID) {
      const { confirmed, checked } = await confirmationDialogRef.current!.open(
        'Вы уверены, что хотите удалить пак? Он будет удален безвозвратно.',
        'Удалить',
        'Удалить все связанные медиафайлы'
      )
      const deleteFiles = checked
      if (confirmed) {
        if (deleteFiles) {
          const fileURIs = await getAllURIsFromPack(packUUID)
          fileURIs.forEach(fileURI => dispatch(fileUnlinked({ fileURI })))
          await deleteFilesOfPack(packUUID)
        }
        await deleteLocalPack(packUUID)
        navigate('/')
      }
      return confirmed
    },

    async confirmRoundDeletion() {
      const { confirmed } = await confirmationDialogRef.current!.open(
        'Вы уверены, что хотите удалить раунд? Все вопросы и темы также будут удалены безвозвратно.',
        'Удалить'
      )
      return confirmed
    },

    async confirmThemeDeletion() {
      const { confirmed } = await confirmationDialogRef.current!.open(
        'Вы уверены, что хотите удалить тему? Все вопросы также будут удалены безвозвратно.',
        'Удалить'
      )
      return confirmed
    },

    async confirmDeleteQuestion(round, themeIndex, questionPrice) {
      const { confirmed } = await confirmationDialogRef.current!.open(
        'Вы уверены, что хотите удалить вопрос безвозвратно?',
        'Удалить'
      )
      if (!confirmed || !pack || pack === 'notFound') return false

      const rounds = pack.rounds.map((r, ri) => {
        if (ri !== round) return r
        return {
          ...r,
          themes: r.themes.map((t, ti) => {
            if (ti !== themeIndex) return t
            return {
              ...t,
              questions: t.questions
                .filter(q => q.price !== questionPrice)
                .sort((a, b) => a.price - b.price),
            }
          }),
        }
      })
      const currentPack = { ...pack, rounds }
      await saveLocalPack(currentPack)
      dispatch(loadPack(currentPack))
      return true
    },
  }))

  return <ConfirmationDialog ref={confirmationDialogRef} />
})

DeleteConfirmationDialog.displayName = 'DeleteConfirmationDialog'
export default DeleteConfirmationDialog
