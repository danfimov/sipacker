import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { Pack } from 'types'

type PackState = Pack | 'notFound' | null

const packSlice = createSlice({
  name: 'pack',
  initialState: null as PackState,
  reducers: {
    loadPack(_state, action: PayloadAction<PackState>) {
      return action.payload
    },
  },
})

export const { loadPack } = packSlice.actions
export default packSlice.reducer
