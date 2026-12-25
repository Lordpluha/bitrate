import { act, createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import type { MessageKey, MessageParams } from './types'
import { useLanguageStore } from './useLanguageStore'
import { useT } from './useT'

type Translator = (key: MessageKey, params?: MessageParams) => string

const rendered: Translator[] = []

const Probe = () => {
  rendered.push(useT())
  return null
}

let root: Root | undefined

const latest = (): Translator => {
  const t = rendered.at(-1)
  if (!t) throw new Error('useT did not render')
  return t
}

const renderT = (): Translator => {
  root = createRoot(document.createElement('div'))
  act(() => root?.render(createElement(Probe)))
  return latest()
}

beforeEach(() => {
  Reflect.set(globalThis, 'IS_REACT_ACT_ENVIRONMENT', true)
  useLanguageStore.setState({ language: 'en' })
})

afterEach(() => {
  act(() => root?.unmount())
  root = undefined
  rendered.length = 0
})

describe('useT', () => {
  it('translates into English and fills placeholders', () => {
    const t = renderT()

    expect(t('common.retry')).toBe('Try again')
    expect(t('social.activity.listened', { name: 'Ann' })).toBe('Ann listened to')
  })

  it('translates into the language chosen before the screen opens', () => {
    useLanguageStore.setState({ language: 'uk' })
    expect(renderT()('common.retry')).toBe('Спробувати ще раз')

    act(() => root?.unmount())
    useLanguageStore.setState({ language: 'pl' })
    expect(renderT()('common.retry')).toBe('Spróbuj ponownie')
  })

  it('hands out a new translator when the language changes', () => {
    const english = renderT()

    act(() => useLanguageStore.setState({ language: 'uk' }))

    expect(latest()).not.toBe(english)
    expect(latest()('common.retry')).toBe('Спробувати ще раз')
  })
})
