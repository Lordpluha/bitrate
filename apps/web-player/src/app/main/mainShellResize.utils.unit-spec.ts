import { describe, expect, it } from 'vitest'
import {
  clamp,
  getLeftSidebarMaxSize,
  getMainShellGridTemplate,
  getRightSidebarMaxSize,
} from './mainShellResize.utils'

describe('clamp', () => {
  it('keeps a value inside the range', () => {
    expect(clamp(15, 10, 30)).toBe(15)
  })

  it('raises a value below the minimum and lowers one above the maximum', () => {
    expect(clamp(5, 10, 30)).toBe(10)
    expect(clamp(45, 10, 30)).toBe(30)
  })
})

describe('getLeftSidebarMaxSize', () => {
  it('caps the library at its drag maximum when there is room', () => {
    expect(getLeftSidebarMaxSize(20)).toBe(30)
  })

  it('leaves the main content its minimum beside a wide right sidebar', () => {
    /* 100 - 50 - 24 */
    expect(getLeftSidebarMaxSize(50)).toBe(26)
  })
})

describe('getRightSidebarMaxSize', () => {
  it('caps the right sidebar at its maximum when there is room', () => {
    expect(getRightSidebarMaxSize(false, 16)).toBe(30)
  })

  it('leaves the library and the main content their space', () => {
    /* 100 - (50 + 24) */
    expect(getRightSidebarMaxSize(false, 50)).toBe(26)
  })

  it('only reserves the library minimum when the library is expanded', () => {
    expect(getRightSidebarMaxSize(true, 80)).toBe(30)
  })
})

describe('getMainShellGridTemplate', () => {
  const params = {
    hasRightSidebar: false,
    isLibraryCollapsed: false,
    isLibraryExpanded: false,
    leftSidebarSize: 16,
    rightSidebarSize: 22,
  }

  it('sizes the library by percent beside the main content', () => {
    expect(getMainShellGridTemplate(params)).toBe('16% 8px minmax(0, 1fr)')
  })

  it('adds the right sidebar column when there is one', () => {
    expect(getMainShellGridTemplate({ ...params, hasRightSidebar: true })).toBe(
      '16% 8px minmax(0, 1fr) 8px 22%',
    )
  })

  it('narrows a collapsed library to its icon rail', () => {
    expect(
      getMainShellGridTemplate({
        ...params,
        hasRightSidebar: true,
        isLibraryCollapsed: true,
      }),
    ).toBe('88px 8px minmax(0, 1fr) 8px 22%')
  })

  it('gives an expanded library the whole width', () => {
    expect(
      getMainShellGridTemplate({ ...params, isLibraryExpanded: true }),
    ).toBe('minmax(0, 1fr) 8px 0')
  })

  it('prefers the collapsed library over the expanded one', () => {
    expect(
      getMainShellGridTemplate({
        ...params,
        isLibraryCollapsed: true,
        isLibraryExpanded: true,
      }),
    ).toBe('88px 8px minmax(0, 1fr)')
  })
})
