import { afterEach, describe, expect, it } from 'vitest'
import { applyTheme } from './applyTheme'

const root = document.documentElement

afterEach(() => {
  root.className = ''
  root.style.colorScheme = ''
})

describe('applyTheme', () => {
  it('marks the document with the light theme and a light colour scheme', () => {
    applyTheme('light')

    expect(root.classList.contains('light')).toBe(true)
    expect(root.style.colorScheme).toBe('light')
  })

  it('uses a dark colour scheme for the dark and dim themes', () => {
    applyTheme('dark')
    expect(root.classList.contains('dark')).toBe(true)
    expect(root.style.colorScheme).toBe('dark')

    applyTheme('dim')
    expect(root.classList.contains('dim')).toBe(true)
    expect(root.style.colorScheme).toBe('dark')
  })

  it('replaces the previous theme but keeps unrelated classes', () => {
    root.classList.add('app-ready')
    applyTheme('dark')

    applyTheme('light')

    expect(root.classList.contains('dark')).toBe(false)
    expect(root.classList.contains('light')).toBe(true)
    expect(root.classList.contains('app-ready')).toBe(true)
  })
})
