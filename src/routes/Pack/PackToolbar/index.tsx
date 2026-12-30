import React from 'react'
import { useLocation, useNavigate, Link } from 'react-router'
import styles from './styles.module.scss'
import { usePack } from 'store/hooks'
import IconButton from '@mui/material/IconButton'
import { MdSettings, MdDelete, MdFileDownload } from 'react-icons/md'
import { saveLocalPack } from 'localStorage/localPacks'
import DeleteConfirmationDialog, {
  type DeleteConfirmationDialogHandle,
} from 'components/ConfirmationDialog/DeleteConfirmationDialog'
import SavingDialog, { type SavingDialogHandle } from './SavingDialog'
import pathRegexps from '../pathRegexps.json'
const { root, rounds, questionNoAdd } = pathRegexps
import { uuidRegex } from 'consts'

type ToolbarButton = [action: string | (() => void), icon: React.ReactElement, className?: string]

function PackToolbar() {
  const pack = usePack()
  const confirmationDialogRef = React.useRef<DeleteConfirmationDialogHandle>(null)
  const savingDialogRef = React.useRef<SavingDialogHandle>(null)
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const handleSave = () => savingDialogRef.current?.save(pack)
  const handleDeletePack = () => {
    confirmationDialogRef.current?.confirmPackDeletion(pack.uuid)
  }

  const handleDeleteRound = async () => {
    if (!(await confirmationDialogRef.current?.confirmRoundDeletion())) return
    const roundIndex = parseInt(pathname.split(`/pack/${pack.uuid}/rounds/`, 2)[1])
    const updatedPack = { ...pack, rounds: pack.rounds.filter((_, i) => i !== roundIndex - 1) }
    await saveLocalPack(updatedPack)
    navigate(`/pack/${updatedPack.uuid}`)
  }

  const handleDeleteQuestion = async () => {
    const match = pathname.match(
      new RegExp(`/pack/${uuidRegex}/rounds/(\\d+)/themes/(\\d+)/questions/(\\d+)`)
    )
    if (!match) return
    const [round, theme, questionPrice] = match.slice(1).map(Number)
    await confirmationDialogRef.current?.confirmDeleteQuestion(round - 1, theme - 1, questionPrice)
    navigate(`/pack/${pack.uuid}/rounds/${round}`)
  }

  const buttons: Record<string, ToolbarButton[]> = {
    [root]: [
      [handleSave, <MdFileDownload key='download' />],
      [`/pack/${pack.uuid}/settings`, <MdSettings key='settings' />],
      [handleDeletePack, <MdDelete key='delete' />, styles.delete],
    ],
    [rounds]: [[handleDeleteRound, <MdDelete key='delete' />, styles.delete]],
    [questionNoAdd]: [[handleDeleteQuestion, <MdDelete key='delete' />, styles.delete]],
  }

  const path = pathname.split(`/pack/${pack.uuid}`, 2)[1]
  // eslint-disable-next-line react-hooks/refs
  const pageToolbar = Object.entries(buttons).find(([regex]) =>
    new RegExp(`^${regex}/?$`).test(path)
  )

  return (
    <>
      <div className={styles.buttons}>
        {pageToolbar &&
          pageToolbar[1].map(([action, icon, styles], i) => (
            <React.Fragment key={i}>
              {typeof action === 'string' ? (
                <Link to={action} className={styles}>
                  <IconButton>{icon}</IconButton>
                </Link>
              ) : (
                <IconButton className={styles} onClick={action}>
                  {icon}
                </IconButton>
              )}
            </React.Fragment>
          ))}
      </div>
      <DeleteConfirmationDialog ref={confirmationDialogRef} />
      <SavingDialog ref={savingDialogRef} />
    </>
  )
}

export default PackToolbar
