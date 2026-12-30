import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

export type MenuPosition = [x: number, y: number]

interface MenuState {
  position: MenuPosition | null
}

const menuSlice = createSlice({
  name: 'menu',
  initialState: null as MenuState | null,
  reducers: {
    setPosition(state, action: PayloadAction<MenuPosition | null>) {
      return { ...state, position: action.payload }
    },
  },
})

export const { setPosition } = menuSlice.actions
export default menuSlice.reducer
