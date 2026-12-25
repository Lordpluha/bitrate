import { act } from 'react'
import { createRoot } from 'react-dom/client'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { CreatePlaylistInput } from '@/entities/playlist/api/useCreatePlaylist'
import { ROUTES } from '@/shared/config/routes'
import { useCreatePlaylistForm } from './useCreatePlaylistForm'

type FormState = ReturnType<typeof useCreatePlaylistForm>
type Latest = { current?: FormState }
type CreatedPlaylist = { id: string }
type MutateOptions = { onSuccess?: (playlist: CreatedPlaylist) => void }

const mocks = vi.hoisted(() => ({
  mutate: vi.fn<(input: CreatePlaylistInput, options?: MutateOptions) => void>(),
  navigate: vi.fn<(options: unknown) => Promise<void>>(),
}))

const createMutation = { mutate: mocks.mutate, isPending: false }

vi.mock('@/entities/playlist/api/useCreatePlaylist', () => ({
  useCreatePlaylist: () => createMutation,
}))
vi.mock('@tanstack/react-router', () => ({ useNavigate: () => mocks.navigate }))

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })

let unmount: () => void = () => undefined

afterEach(() => {
  unmount()
  mocks.mutate.mockReset()
  mocks.navigate.mockReset()
})

const Probe = ({ latest }: { latest: Latest }) => {
  latest.current = useCreatePlaylistForm()
  return null
}

const renderForm = async () => {
  const latest: Latest = {}
  const root = createRoot(document.createElement('div'))
  await act(async () => {
    root.render(<Probe latest={latest} />)
  })
  unmount = () => act(() => root.unmount())
  return () => {
    if (!latest.current) throw new Error('useCreatePlaylistForm did not render')
    return latest.current
  }
}

const fillAndSubmit = async (
  read: () => FormState,
  values: { title?: string; description?: string; isPublic?: boolean },
) => {
  await act(async () => {
    if (values.title !== undefined) read().form.setValue('title', values.title)
    if (values.description !== undefined) read().form.setValue('description', values.description)
    if (values.isPublic !== undefined) read().form.setValue('isPublic', values.isPublic)
  })
  await act(() => read().onSubmit())
}

const errorOf = (read: () => FormState, field: 'title' | 'description') =>
  read().form.getFieldState(field).error?.message

describe('useCreatePlaylistForm', () => {
  it('starts empty and public', async () => {
    const read = await renderForm()
    expect(read().form.getValues()).toEqual({ title: '', description: '', isPublic: true })
  })

  it('exposes the create mutation for the pending state', async () => {
    const read = await renderForm()
    expect(read().create).toBe(createMutation)
  })

  it('rejects an empty title with its translation key', async () => {
    const read = await renderForm()
    await act(() => read().onSubmit())
    expect(mocks.mutate).not.toHaveBeenCalled()
    expect(errorOf(read, 'title')).toBe('library.form.titleRequired')
  })

  it('rejects a title of only spaces', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: '    ' })
    expect(mocks.mutate).not.toHaveBeenCalled()
    expect(errorOf(read, 'title')).toBe('library.form.titleRequired')
  })

  it('rejects a title over 100 characters', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: 'a'.repeat(101) })
    expect(mocks.mutate).not.toHaveBeenCalled()
    expect(errorOf(read, 'title')).toBe('library.form.titleTooLong')
  })

  it('accepts a title of exactly 100 characters', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: 'a'.repeat(100) })
    expect(mocks.mutate).toHaveBeenCalledOnce()
  })

  it('rejects a description over 300 characters', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: 'Mix', description: 'd'.repeat(301) })
    expect(mocks.mutate).not.toHaveBeenCalled()
    expect(errorOf(read, 'description')).toBe('library.form.descriptionTooLong')
  })

  it('counts the description length after trimming', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: 'Mix', description: ` ${'d'.repeat(300)} ` })
    expect(mocks.mutate.mock.calls[0]?.[0].description).toBe('d'.repeat(300))
  })

  it('creates the playlist with trimmed values', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, {
      title: '  Night drive  ',
      description: '  late  ',
      isPublic: false,
    })
    expect(mocks.mutate.mock.calls[0]?.[0]).toEqual({
      title: 'Night drive',
      description: 'late',
      isPublic: false,
    })
  })

  it('sends no description when it is left blank', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: 'Mix', description: '   ' })
    const input = mocks.mutate.mock.calls[0]?.[0]
    expect(input).toEqual({ title: 'Mix', description: undefined, isPublic: true })
  })

  it('opens the new playlist once it is created', async () => {
    const read = await renderForm()
    await fillAndSubmit(read, { title: 'Mix' })
    const options = mocks.mutate.mock.calls[0]?.[1]
    options?.onSuccess?.({ id: 'p 1' })
    expect(mocks.navigate).toHaveBeenCalledExactlyOnceWith({ href: ROUTES.playlist('p 1') })
  })
})
