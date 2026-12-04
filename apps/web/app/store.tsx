'use client'
import { configureStore, createSlice } from '@reduxjs/toolkit'
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react'
import { Provider } from 'react-redux'
import { useState } from 'react'
const tags = [
  'Account',
  'Memberships',
  'Bookings',
  'Classes',
  'Exercises',
  'Workouts',
  'Attendance',
  'Reports',
  'Plans',
  'Trainers',
  'Settings',
  'Media',
] as const
type Tag = (typeof tags)[number]
function dependencies(path: string): Tag[] {
  const [area, kind] = path.split('?')[0].split('/')
  if (area === 'auth') return ['Account']
  if (area === 'mine')
    return [
      'Account',
      'Memberships',
      'Bookings',
      'Workouts',
      'Exercises',
      'Attendance',
    ]
  if (area === 'staff' || area === 'reports')
    return ['Reports', 'Memberships', 'Attendance', 'Bookings']
  if (area === 'manage') return dependencies(kind === 'upload' ? 'media' : kind)
  const lookup: Record<string, Tag> = {
    card: 'Memberships',
    plans: 'Plans',
    trainers: 'Trainers',
    classes: 'Classes',
    exercises: 'Exercises',
    settings: 'Settings',
    media: 'Media',
  }
  return [lookup[area] || 'Reports']
}
function changes(path: string): Tag[] {
  const [area, kind] = path.split('/')
  if (area === 'auth') return kind === 'logout' ? [] : ['Account']
  if (['book', 'unbook'].includes(area))
    return ['Bookings', 'Classes', 'Reports']
  if (['workout', 'archive', 'complete'].includes(area)) return ['Workouts']
  if (area === 'favorite') return ['Exercises']
  if (
    area === 'manage' &&
    [
      'plans',
      'classes',
      'trainers',
      'exercises',
      'settings',
      'upload',
    ].includes(kind)
  )
    return [...dependencies(path), 'Reports']
  return ['Memberships', 'Attendance', 'Reports']
}
export const api = createApi({
  baseQuery: fetchBaseQuery({ baseUrl: '/api/', credentials: 'same-origin' }),
  tagTypes: tags,
  refetchOnMountOrArgChange: true,
  endpoints: (b) => ({
    read: b.query<any, string>({
      query: (path) => path,
      providesTags: (_, __, path) => dependencies(path),
    }),
    write: b.mutation<any, { path: string; body?: unknown }>({
      query: ({ path, body }) => ({
        url: path,
        method: 'POST',
        headers:
          body instanceof FormData ? { 'x-pulse-upload': '1' } : undefined,
        body: body || {},
      }),
      invalidatesTags: (_, err, { path }) => (err ? [] : changes(path)),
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
