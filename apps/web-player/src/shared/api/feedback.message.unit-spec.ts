import { afterEach, describe, expect, it, vi } from 'vitest'
import { ApiRequestError } from './errors'
import { getApiErrorMessage, showApiSuccessToast } from './feedback'

const { toastSuccess } = vi.hoisted(() => ({
  toastSuccess: vi.fn(),
}))

vi.mock('@bitrate/ui-react', () => ({
  toast: {
    error: vi.fn(),
    success: toastSuccess,
  },
}))

const FALLBACK = 'Fallback.'

describe('getApiErrorMessage for request errors', () => {
  it('explains a known HTTP status in plain words', () => {
    expect(
      getApiErrorMessage(new ApiRequestError('Not Found', 404), FALLBACK),
    ).toBe('The requested item was not found.')
  })

  it('passes on the message of an unknown HTTP status', () => {
    expect(
      getApiErrorMessage(new ApiRequestError('I am a teapot', 418), FALLBACK),
    ).toBe('I am a teapot')
  })

  it('tells the user the server cannot be reached when fetch fails', () => {
    expect(getApiErrorMessage(new TypeError('Failed to fetch'), FALLBACK)).toBe(
      'Cannot connect to the server. Please check your connection and try again.',
    )
  })
})

describe('getApiErrorMessage for API bodies', () => {
  it('joins a list of validation messages and drops empty ones', () => {
    expect(
      getApiErrorMessage({ message: ['name is required', '', 'bad email'] }),
    ).toBe('name is required, bad email')
  })

  it('falls back to the error field when the message is missing', () => {
    expect(getApiErrorMessage({ message: null, error: 'Forbidden' })).toBe(
      'Forbidden',
    )
    expect(getApiErrorMessage({ error: 'Forbidden' }, FALLBACK)).toBe(
      'Forbidden',
    )
  })

  it.each([
    ['null', null],
    ['an empty object', {}],
    ['an error without a message', new Error('')],
  ])('uses the fallback for %s', (_label, error) => {
    expect(getApiErrorMessage(error, FALLBACK)).toBe(FALLBACK)
  })
})

describe('showApiSuccessToast', () => {
  afterEach(() => {
    toastSuccess.mockClear()
  })

  it('shows the message as a success toast', () => {
    showApiSuccessToast('Saved')

    expect(toastSuccess).toHaveBeenCalledWith('Saved')
  })
})
