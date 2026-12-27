import { describe, expect, it } from 'vitest'
import { splitSections } from './split-sections.js'

describe('splitSections', () => {
  it('drops sections without paragraphs, including an empty intro', () => {
    expect(splitSections('## Empty\n\n## Full\n\nText.\n\nMore.')).toEqual([
      { heading: 'Full', paragraphs: ['Text.', 'More.'] },
    ])
  })

  it('keeps the text before the first heading as a section without a heading', () => {
    expect(splitSections('Intro.\n\n## Next\n\nBody.')).toEqual([
      { paragraphs: ['Intro.'] },
      { heading: 'Next', paragraphs: ['Body.'] },
    ])
  })

  it('returns nothing for a blank body', () => {
    expect(splitSections('\n\n')).toEqual([])
  })
})
