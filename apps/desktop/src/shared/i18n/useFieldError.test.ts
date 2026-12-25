import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import type { FieldError } from 'react-hook-form'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { useFieldError } from './useFieldError'
import { useLanguageStore } from './useLanguageStore'

type FieldErrorText = (error: FieldError | undefined) => string | undefined

const latest: { text?: FieldErrorText } = {}

const Probe = () => {
  latest.text = useFieldError()
  return null
}

let root: Root | undefined

/** Renders the hook and returns the translator it hands out. */
const renderFieldError = (): FieldErrorText => {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
  if (!latest.text) throw new Error('useFieldError did not render')
  return latest.text
}

const fieldError = (message?: string): FieldError => ({ type: 'custom', message })

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  useLanguageStore.setState({ language: 'en' })
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  latest.text = undefined
})

describe('useFieldError', () => {
  it('shows nothing for a field without an error', () => {
    expect(renderFieldError()(undefined)).toBeUndefined()
  })

  it('shows nothing for an error without a message', () => {
    const text = renderFieldError()
    expect(text(fieldError())).toBeUndefined()
    expect(text(fieldError(''))).toBeUndefined()
  })

  it('translates a message key into the interface language', () => {
    expect(renderFieldError()(fieldError('common.retry'))).toBe('Try again')
    act(() => useLanguageStore.setState({ language: 'uk' }))
    expect(latest.text?.(fieldError('common.retry'))).toBe('Спробувати ще раз')
  })

  it('shows any other message as it is', () => {
    expect(renderFieldError()(fieldError('Too short'))).toBe('Too short')
  })
})
