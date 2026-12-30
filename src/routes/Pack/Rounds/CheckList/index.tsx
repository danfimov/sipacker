import styles from './styles.module.scss'
import Typography from '@mui/material/Typography'
import LinearProgress from '@mui/material/LinearProgress'
import { usePack } from 'store/hooks'
import { useLocation, Link } from 'react-router'
import { MdKeyboardArrowRight } from 'react-icons/md'
import cx from 'classnames'
import {
  hasQuestionInEachTheme,
  hasThemeInEachRound,
  has5ThemesInEachRound,
  hasAtLeast25Questions,
  hasQuestionWithAuction,
  hasQuestionWithBagCat,
  hasScenarioInEachQuestion,
} from 'utils'

interface CheckListItem {
  name: string
  link?: string
  /** undefined: a recommendation that cannot be checked automatically */
  done?: boolean
}

function CheckList() {
  const pack = usePack()

  const items: Record<'required' | 'optional', CheckListItem[]> = {
    required: [
      {
        name: 'Добавить авторов пака',
        link: '/pack/%packUUID%/settings/',
        done: Boolean(pack.authors),
      },
      {
        name: 'Установить язык пака',
        link: '/pack/%packUUID%/settings/',
        done: Boolean(pack.language),
      },
      { name: 'Создать раунд', link: '/pack/%packUUID%/', done: Boolean(pack.rounds.length) },
      { name: 'Создать темы во всех раундах', done: hasThemeInEachRound(pack) },
      { name: 'Создать вопросы во всех темах', done: hasQuestionInEachTheme(pack) },
      { name: 'Создать события сценария в каждом вопросе', done: hasScenarioInEachQuestion(pack) },
    ],
    optional: [
      {
        name: 'Добавить иконку пака',
        link: '/pack/%packUUID%/settings/',
        done: Boolean(pack.logo),
      },
      { name: 'Добавить теги пака', link: '/pack/%packUUID%/settings/', done: Boolean(pack.tags) },
      { name: 'Добавить не менее 5 тем в каждом раунде', done: has5ThemesInEachRound(pack) },
      { name: 'Добавить не менее 25 вопросов всего', done: hasAtLeast25Questions(pack) },
      { name: 'Добавить вопрос со ставкой', done: hasQuestionWithAuction(pack) },
      { name: 'Добавить вопрос Кот в мешке', done: hasQuestionWithBagCat(pack) },
      { name: 'Сжать файлы, чтобы размер каждого был менее 1 МБ' },
    ],
  }
  const filterItems = (f: CheckListItem[]) => f.filter(item => item.done !== undefined)
  const reducer = (progress: number, point: CheckListItem) => progress + Number(point.done)
  const progress =
    filterItems(items.required).reduce(reducer, 0) + filterItems(items.optional).reduce(reducer, 0)
  const max = filterItems(items.required).length + filterItems(items.optional).length

  return (
    <div className={styles.container}>
      <Typography variant='h6' className={styles.text}>
        Чеклист:
      </Typography>
      <div className={styles.progress}>
        <LinearProgress
          variant='determinate'
          value={(progress / max) * 100}
          className={styles.progressBar}
        />
        <Typography variant='subtitle1' color='text.secondary'>
          Выполнено: {progress} из {max}
        </Typography>
      </div>
      <ol className={styles.list}>
        <Items starting>{items.required}</Items>
        <div className={styles.caption}>
          <span className={styles.line} />
          <Typography variant='overline' className={styles.text}>
            Можно публиковать пак
          </Typography>
          <span className={styles.line} />
        </div>
        <Items ending>{items.optional}</Items>
      </ol>
    </div>
  )
}

interface ItemsProps {
  children: CheckListItem[]
  starting?: boolean
  ending?: boolean
}

function Items(props: ItemsProps) {
  return props.children.map((item, i) => (
    <Item
      key={i}
      first={props.starting && i === 0}
      last={props.ending && i === props.children.length - 1}
    >
      {item}
    </Item>
  ))
}

interface MarkerProps {
  first?: boolean
  last?: boolean
}

function Item(props: MarkerProps & { children: CheckListItem }) {
  const location = useLocation()
  const path = location.pathname.split('/').filter(String)
  const packUUID = path[1]
  const link = props.children.link && props.children.link.replace('%packUUID%', packUUID)

  return (
    <li className={props.children.done ? styles.done : undefined}>
      <Marker first={props.first} last={props.last} />
      {link ? (
        <Link to={link} className={styles.link}>
          <span>{props.children.name}</span>
          <MdKeyboardArrowRight />
        </Link>
      ) : (
        <span>{props.children.name}</span>
      )}
    </li>
  )
}

function Marker(props: MarkerProps) {
  return (
    <span className={styles.marker}>
      <span className={cx(styles.lineBefore, { [styles.hidden]: props.first })} />
      <span className={styles.bullet} />
      <span className={cx(styles.lineAfter, { [styles.hidden]: props.last })}></span>
    </span>
  )
}

export default CheckList
