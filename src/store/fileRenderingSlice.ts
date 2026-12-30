import { createAction, createReducer } from '@reduxjs/toolkit'

type FileRenderingState = Record<string, (() => void) | undefined>
interface FilePayload {
  fileURI: string
}
interface FileCallbackPayload extends FilePayload {
  callback: () => void
}

export const fileRenderingStarted = createAction<FileCallbackPayload>(
  'fileRendering/fileRenderingStarted'
)
export const fileRenderingStopped = createAction<FilePayload>('fileRendering/fileRenderingStopped')
export const fileUnlinked = createAction<FilePayload>('fileRendering/fileUnlinked')
export const setFileUnlinkCallback = createAction<FileCallbackPayload>(
  'fileRendering/setFileUnlinkCallback'
)

// Cannot use Immer here because state contains function values
const fileRenderingReducer = createReducer({} as FileRenderingState, builder => {
  builder
    .addCase(fileRenderingStarted, (state, action) => {
      const { fileURI, callback } = action.payload
      if (state[fileURI]) return state
      return { ...state, [fileURI]: callback }
    })
    .addCase(fileRenderingStopped, (state, action) => {
      const { fileURI } = action.payload
      const newState = { ...state }
      delete newState[fileURI]
      return newState
    })
    .addCase(fileUnlinked, (state, action) => {
      const { fileURI } = action.payload
      if (!Object.keys(state).includes(fileURI)) return state
      const callback = state[fileURI]
      callback && callback()
      const newState = { ...state }
      delete newState[fileURI]
      return newState
    })
    .addCase(setFileUnlinkCallback, (state, action) => {
      const { fileURI, callback } = action.payload
      return { ...state, [fileURI]: callback }
    })
})

export default fileRenderingReducer
