import {
  QueryClient,
  type QueryClientConfig,
  QueryClientProvider,
  type UseMutationOptions,
  type UseMutationResult,
  type UseQueryOptions,
  type UseQueryResult,
  useMutation as useTanStackMutation,
  useQuery as useTanStackQuery,
} from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { PropsWithChildren } from 'react'
import { type Mock, vi } from 'vitest'

type QueryOptions = Omit<UseQueryOptions, 'queryFn' | 'queryKey'>
type MutationInit = Record<string, unknown> | undefined
type MutationOptions = Omit<
  UseMutationOptions<unknown, Error, MutationInit>,
  'mutationFn'
>
type Method = 'delete' | 'get' | 'post' | 'put'

type ApiMock = Record<'DELETE' | 'GET' | 'POST' | 'PUT' | 'upload', Mock>

type ApiClientMock = {
  clientFetchClient: ApiMock
  fetchWithAuthRefresh: Mock
  useMutation: (
    method: Method,
    path: string,
    options: MutationOptions,
  ) => UseMutationResult<unknown, Error, MutationInit>
  useQuery: (
    method: Method,
    path: string,
    init: unknown,
    options: QueryOptions,
  ) => UseQueryResult
}

/** The fetch client, and `fetchWithAuthRefresh` as `upload`. */
export const api: ApiMock = {
  DELETE: vi.fn(),
  GET: vi.fn(),
  POST: vi.fn(),
  PUT: vi.fn(),
  upload: vi.fn(),
}

const send = async (method: Method, path: string, init: unknown) => {
  const call = {
    delete: api.DELETE,
    get: api.GET,
    post: api.POST,
    put: api.PUT,
  }[method]
  const { data, error } = await call(path, init)
  if (error) throw error
  return data
}

/** Stands in for `@shared/api/client`; the openapi-react-query hooks send through `api`. */
export const apiClientMock: ApiClientMock = {
  clientFetchClient: api,
  fetchWithAuthRefresh: api.upload,
  useMutation: (method: Method, path: string, options: MutationOptions) =>
    useTanStackMutation({
      ...options,
      mutationFn: (init: MutationInit) => send(method, path, init),
    }),
  useQuery: (
    method: Method,
    path: string,
    init: unknown,
    options: QueryOptions,
  ) =>
    useTanStackQuery({
      ...options,
      queryFn: () => send(method, path, init),
      queryKey: [method, path, init],
    }),
}

/** A fetch-client result with this status and body. */
export const answer = (status: number, data?: unknown) => ({
  data,
  response: new Response(null, { status }),
})

/** A user as the API returns it, with a private field the client must drop. */
export const userRow = (id: string) => ({
  avatar: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  description: null,
  email: `${id}@example.com`,
  id,
  updatedAt: '2026-01-01T00:00:00.000Z',
  username: `user-${id}`,
})

/** The same user after the public schema. */
export const publicUser = (id: string) => {
  const { email: _email, ...rest } = userRow(id)
  return rest
}

/** A row of a followed-users list. */
export const followedRow = (id: string) => ({
  avatar: null,
  description: null,
  followedAt: '2026-02-01T00:00:00.000Z',
  id,
  username: `user-${id}`,
})

/** One page of a followed-users list. */
export const followedPage = (ids: string[], page: number, total: number) => ({
  data: ids.map(followedRow),
  limit: 100,
  page,
  total,
})

/** A query client that does not retry, unless told otherwise. */
export const createTestClient = (
  defaultOptions: QueryClientConfig['defaultOptions'] = {
    mutations: { retry: false },
    queries: { retry: false },
  },
) => new QueryClient({ defaultOptions })

/** Renders a hook inside the given query client, or a fresh one. */
export const renderWithClient = <TResult,>(
  hook: () => TResult,
  client = createTestClient(),
) => {
  const wrapper = ({ children }: PropsWithChildren) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  )
  return { client, ...renderHook(hook, { wrapper }) }
}
