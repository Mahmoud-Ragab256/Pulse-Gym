'use client'
import { configureStore, createSlice } from '@reduxjs/toolkit'
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { Provider } from 'react-redux'
import { useState } from 'react'
export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api/', credentials: 'same-origin' }),
  tagTypes: ['Records'],
  endpoints: (b) => ({
    read: b.query<any, string>({
      query: (path) => path,
      providesTags: ['Records'],
    }),
    write: b.mutation<any, { path: string; body?: unknown }>({
      query: ({ path, body }) => ({
        url: path,
        method: 'POST',
        headers:
          body instanceof FormData ? { 'x-pulse-upload': '1' } : undefined,
        body: body || {},
      }),
      invalidatesTags: ['Records'],
    }),
  }),
})
const slice = createSlice({
  name: 'library',
  initialState: { search: '' },
  reducers: {
    search: (s, a) => {
      s.search = a.payload
    },
  },
})
export const { search } = slice.actions
export function Providers({ children }: { children: React.ReactNode }) {
  const [store] = useState(() =>
    configureStore({
      reducer: { api: api.reducer, library: slice.reducer },
      middleware: (g) => g().concat(api.middleware),
    }),
  )
  return <Provider store={store}>{children}</Provider>
}
