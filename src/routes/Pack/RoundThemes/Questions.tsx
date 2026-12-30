import React from 'react'
import type { QuestionType, Theme } from 'types'
import styles from './styles.module.scss'
import TableContainer from '@mui/material/TableContainer'
import Table from '@mui/material/Table'
import TableBody from '@mui/material/TableBody'
import TableHead from '@mui/material/TableHead'
import TableRow from '@mui/material/TableRow'
import TableCell from '@mui/material/TableCell'
import { MdImage, MdDone, MdMusicNote, MdVideocam, MdAdd, MdDelete } from 'react-icons/md'
import { useNavigate, useParams } from 'react-router'
import { questionTypes } from 'utils'
import Typography from '@mui/material/Typography'
import DeleteConfirmationDialog, {
  type DeleteConfirmationDialogHandle,
} from 'components/ConfirmationDialog/DeleteConfirmationDialog'
import { ContextMenuActions } from 'components/ContextMenu'

interface Props {
  themeIndex: number
  theme: Theme
}

function ItemContent(props: Props) {
  const navigate = useNavigate()
  const params = useParams()
  const confirmationDialogRef = React.useRef<DeleteConfirmationDialogHandle>(null)
  const contextMenuActions = React.useContext(ContextMenuActions)

  const sortedQuestions = [...props.theme.questions].sort((a, b) => a.price - b.price)

  const questionType = (type: QuestionType) => questionTypes[type] || type

  const questionURL = `/pack/${params.packUUID}/rounds/${params.roundIndex}/themes/${props.themeIndex + 1}/questions`
  const handleOpenQuestion = (price: number) => () => navigate(`${questionURL}/${price}`)
  const row = { sx: { '&:last-child td, &:last-child th': { border: 0 } } }
  const cell1 = { component: 'th', scope: 'row' } as const

  const handleDeleteQuestion = (questionPrice: number) => {
    const round = Number(params.roundIndex) - 1
    const themeIndex = props.themeIndex
    confirmationDialogRef.current?.confirmDeleteQuestion(round, themeIndex, questionPrice)
  }

  const handleOpenMenu = (price: number) => (e: React.MouseEvent<HTMLElement>) => {
    contextMenuActions.open(e, [
      { name: 'Удалить', icon: <MdDelete />, action: () => handleDeleteQuestion(price) },
    ])
  }

  return (
    <>
      <TableContainer>
        <Table sx={{ minWidth: 650 }}>
          <TableHead>
            <TableRow>
              <TableCell>Цена</TableCell>
              <Cell wp={10}>Текст</Cell>
              <Cell wp={9}>Ответы</Cell>
              <Cell wp={4}>Вид вопроса</Cell>
              <Cell wp={1}>
                <MdImage />
              </Cell>
              <Cell wp={1}>
                <MdMusicNote />
              </Cell>
              <Cell wp={1}>
                <MdVideocam />
              </Cell>
            </TableRow>
          </TableHead>
          <TableBody>
            {sortedQuestions.length ? (
              sortedQuestions.map((question, i) => (
                <TableRow
                  key={i}
                  hover
                  onClick={handleOpenQuestion(question.price)}
                  className={styles.tableRow}
                  onContextMenu={handleOpenMenu(question.price)}
                  {...row}
                >
                  <TableCell {...cell1}>{question.price}</TableCell>
                  <Cell wp={10}>
                    {question.scenario
                      ?.filter(({ type }) => type === 'text')
                      .map(({ data }) => data.text)
                      .join(', ')}
                  </Cell>
                  <Cell wp={10}>
                    {question.correctAnswers?.map((answer, i, a) => (
                      <span key={i}>
                        {answer}
                        {i !== a.length - 1 && ', '}
                      </span>
                    ))}
                    {Boolean(question.incorrectAnswers?.length) && ', '}
                    {question.incorrectAnswers?.map((answer, i, a) => (
                      <React.Fragment key={i}>
                        <span className={styles.strikethrough}>{answer}</span>
                        {i !== a.length - 1 && ', '}
                      </React.Fragment>
                    ))}
                  </Cell>
                  <Cell wp={3}>{questionType(question.type)}</Cell>
                  <Cell wp={1}>
                    {question.scenario?.some(({ type }) => type === 'image') && <MdDone />}
                  </Cell>
                  <Cell wp={1}>
                    {question.scenario?.some(({ type }) => type === 'voice') && <MdDone />}
                  </Cell>
                  <Cell wp={1}>
                    {question.scenario?.some(({ type }) => type === 'video') && <MdDone />}
                  </Cell>
                </TableRow>
              ))
            ) : (
              <TableRow {...row}>
                <TableCell {...cell1} colSpan={7}>
                  <Typography color='text.secondary' variant='caption'>
                    Еще нет вопросов
                  </Typography>
                </TableCell>
              </TableRow>
            )}
            <TableRow
              hover
              onClick={() => navigate(`${questionURL}/add`)}
              className={styles.addQuestionRow}
              {...row}
            >
              <TableCell colSpan={7} align='center' className={styles.addQuestionCell}>
                <MdAdd className={styles.addQuestionIcon} />
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
      <DeleteConfirmationDialog ref={confirmationDialogRef} />
    </>
  )
}

function Cell(props: React.PropsWithChildren<{ wp: number }>) {
  return (
    <TableCell align='right' style={{ width: (props.wp / 26) * 100 + '%' }}>
      {props.children}
    </TableCell>
  )
}

export default ItemContent
