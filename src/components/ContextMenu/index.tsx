import React from 'react'
import ReactDOM from 'react-dom'
import { useAppDispatch, useAppSelector } from 'store/hooks'
import Menu from '@mui/material/Menu'
import MenuItem from '@mui/material/MenuItem'
import ListItemIcon from '@mui/material/ListItemIcon'
import ListItemText from '@mui/material/ListItemText'
import { setPosition, type MenuPosition } from 'store/menuSlice'

interface ContextMenuItem {
  name: string
  icon: React.ReactNode
  action: () => void
}

type OpenEvent = React.MouseEvent<HTMLElement> | React.KeyboardEvent<HTMLElement>

interface ContextMenuApi {
  open(e: OpenEvent, items: ContextMenuItem[]): boolean
}

/** У события клавиатуры нет координат, поэтому меню открывается у самого элемента */
const getMenuPosition = (e: OpenEvent): MenuPosition => {
  if ('clientX' in e) return [e.clientX, e.clientY]
  const { left, top } = e.currentTarget.getBoundingClientRect()
  return [left, top]
}

export const ContextMenuActions = React.createContext<ContextMenuApi>({ open: () => false })

function ContextMenu(props: React.PropsWithChildren) {
  const [items, setItems] = React.useState<ContextMenuItem[]>()
  const dispatch = useAppDispatch()
  const menu = useAppSelector(state => state.menu)

  const contextMenu: ContextMenuApi = {
    open(e, items) {
      if (menu?.position) return true
      else e.preventDefault()
      setItems(items)
      dispatch(setPosition(getMenuPosition(e)))
      return false
    },
  }

  const close = () => {
    dispatch(setPosition(null))
  }

  const handleSelect = (action: () => void) => (e: React.MouseEvent) => {
    e.stopPropagation()
    action()
    close()
  }

  return (
    <>
      <ContextMenuActions.Provider value={contextMenu}>
        {props.children}
      </ContextMenuActions.Provider>
      {ReactDOM.createPortal(
        <Menu
          open={!!menu?.position}
          anchorReference='anchorPosition'
          anchorPosition={
            menu?.position ? { top: menu.position[1], left: menu.position[0] } : undefined
          }
          onClose={close}
        >
          {items?.map((item, i) => (
            <MenuItem onClick={handleSelect(item.action)} key={i}>
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText>{item.name}</ListItemText>
            </MenuItem>
          ))}
        </Menu>,
        document.body
      )}
    </>
  )
}

ContextMenu.displayName = 'ContextMenu'
export default ContextMenu
