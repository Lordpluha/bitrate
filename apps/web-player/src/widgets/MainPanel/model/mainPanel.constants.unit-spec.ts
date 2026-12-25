import { describe, expect, it } from 'vitest'
import { homeTabs } from './mainPanel.constants'

describe('homeTabs', () => {
  it('lists the All tab before the Music tab', () => {
    expect(homeTabs).toEqual([
      { id: 'all', label: 'All' },
      { id: 'music', label: 'Music' },
    ])
  })
})
