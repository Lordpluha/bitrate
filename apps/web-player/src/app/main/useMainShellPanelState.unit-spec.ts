import { act, renderHook } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { useMainShellPanelState } from './useMainShellPanelState'

const renderPanels = () => renderHook(() => useMainShellPanelState())

describe('useMainShellPanelState', () => {
  it('starts with the library at its default width and both panels open', () => {
    const { result } = renderPanels()

    expect(result.current.isLibraryExpanded).toBe(false)
    expect(result.current.isLibraryCollapsed).toBe(false)
    expect(result.current.isRightSidebarCollapsed).toBe(false)
    expect(result.current.leftSidebarSize).toBe(16)
    expect(result.current.rightSidebarSize).toBe(22.6)
  })

  it('collapses the right sidebar to its rail and expands it back to the default width', () => {
    const { result } = renderPanels()

    act(() => result.current.collapseRightSidebar())
    expect(result.current.isRightSidebarCollapsed).toBe(true)
    expect(result.current.rightSidebarSize).toBe(4)

    act(() => result.current.expandRightSidebar())
    expect(result.current.isRightSidebarCollapsed).toBe(false)
    expect(result.current.rightSidebarSize).toBe(22.6)
  })

  it('expands the library and un-collapses it in the same step', () => {
    const { result } = renderPanels()
    act(() => result.current.toggleLibraryCollapsed())
    act(() => result.current.setLeftSidebarSize(25))

    act(() => result.current.toggleLibraryExpanded())

    expect(result.current.isLibraryExpanded).toBe(true)
    expect(result.current.isLibraryCollapsed).toBe(false)
    expect(result.current.leftSidebarSize).toBe(25)
  })

  it('restores the default library width when leaving the expanded view', () => {
    const { result } = renderPanels()
    act(() => result.current.toggleLibraryExpanded())
    act(() => result.current.setLeftSidebarSize(25))

    act(() => result.current.toggleLibraryExpanded())

    expect(result.current.isLibraryExpanded).toBe(false)
    expect(result.current.isLibraryCollapsed).toBe(false)
    expect(result.current.leftSidebarSize).toBe(16)
  })

  it('leaves the expanded view when the library collapses, keeping its width', () => {
    const { result } = renderPanels()
    act(() => result.current.setLeftSidebarSize(25))
    act(() => result.current.toggleLibraryExpanded())

    act(() => result.current.toggleLibraryCollapsed())

    expect(result.current.isLibraryCollapsed).toBe(true)
    expect(result.current.isLibraryExpanded).toBe(false)
    expect(result.current.leftSidebarSize).toBe(25)
  })

  it('restores the default library width when un-collapsing', () => {
    const { result } = renderPanels()
    act(() => result.current.toggleLibraryCollapsed())
    act(() => result.current.setLeftSidebarSize(25))

    act(() => result.current.toggleLibraryCollapsed())

    expect(result.current.isLibraryCollapsed).toBe(false)
    expect(result.current.isLibraryExpanded).toBe(false)
    expect(result.current.leftSidebarSize).toBe(16)
  })

  it('exposes setters that callers use to drive the panels directly', () => {
    const { result } = renderPanels()

    act(() => {
      result.current.setIsLibraryCollapsed(true)
      result.current.setIsLibraryExpanded(true)
      result.current.setIsRightSidebarCollapsed(true)
      result.current.setRightSidebarSize(28)
    })

    expect(result.current.isLibraryCollapsed).toBe(true)
    expect(result.current.isLibraryExpanded).toBe(true)
    expect(result.current.isRightSidebarCollapsed).toBe(true)
    expect(result.current.rightSidebarSize).toBe(28)
  })
})
