import { createSlice, type PayloadAction } from '@reduxjs/toolkit'

interface UploadingPack {
  id: number
  name: string
}

interface DashboardState {
  uploading: UploadingPack[]
}

const dashboardSlice = createSlice({
  name: 'dashboard',
  initialState: null as DashboardState | null,
  reducers: {
    setUploading(state, action: PayloadAction<UploadingPack[]>) {
      return { ...state, uploading: action.payload }
    },
  },
})

export const { setUploading } = dashboardSlice.actions
export default dashboardSlice.reducer
