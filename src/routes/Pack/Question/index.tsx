import { useParams } from 'react-router'
import { usePack } from 'store/hooks'
import NotFound404 from 'components/NotFound404'
import QuestionContent from './QuestionContent'

function Question() {
  const params = useParams()
  const pack = usePack()
  const theme = pack.rounds[Number(params.roundIndex) - 1]?.themes[Number(params.themeIndex) - 1]
  if (!theme) return <NotFound404 />
  if (params.questionPrice === 'add') return <QuestionContent />

  const question = theme.questions.find(({ price }) => price === Number(params.questionPrice))
  return question ? <QuestionContent data={question} /> : <NotFound404 />
}

export default Question
