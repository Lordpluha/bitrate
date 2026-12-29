import { describe, expect, it } from 'vitest'
import { createCanvases } from './canvases'
import { engineContext, inScene, specCanvas } from './canvases.fixture'

describe('createCanvases skips spectra it cannot show', () => {
  it('does not paint outside the active scene', () => {
    const idle = specCanvas({ bars: '7' })
    const loose = specCanvas({ bars: '7' })
    const { drawSpecs } = createCanvases(
      engineContext(inScene({ child: idle.c, active: false }), loose.c),
    )

    expect(() => drawSpecs(0)).not.toThrow()
    expect(idle.ctx.clears).toEqual([])
    expect(loose.ctx.clears).toEqual([])
  })

  it.each([
    { width: 0, height: 40 },
    { width: 100, height: 0 },
  ])('does not paint a $width×$height canvas', ({ width, height }) => {
    const { c, ctx } = specCanvas({ bars: '7', width, height })
    createCanvases(engineContext(inScene({ child: c }))).drawSpecs(0)

    expect(ctx.clears).toEqual([])
    expect(ctx.bars).toEqual([])
  })

  it('ignores canvases without the spec class or a 2D context', () => {
    const plain = specCanvas({ bars: '7' })
    plain.c.className = ''
    const broken = specCanvas({ bars: '7', noContext: true })
    const painted = specCanvas({ bars: '7' })
    const fake = document.createElement('div')
    fake.className = 'spec'
    const { drawSpecs } = createCanvases(
      engineContext(
        inScene({ child: plain.c }),
        inScene({ child: broken.c }),
        inScene({ child: fake }),
        inScene({ child: painted.c }),
      ),
    )

    expect(() => drawSpecs(0)).not.toThrow()
    expect(plain.ctx.clears).toEqual([])
    expect(painted.ctx.bars).toHaveLength(7)
  })
})

describe('createCanvases audio bands', () => {
  const bandsNode = () => {
    const bands = document.createElement('div')
    bands.id = 'bands'
    return bands
  }

  it('fills an empty #bands with 18 bands', () => {
    const bands = bandsNode()
    createCanvases(engineContext(bands))

    expect(bands.children).toHaveLength(18)
    expect([...bands.children].every((el) => el.tagName === 'I')).toBe(true)
  })

  it('keeps bands that are already rendered', () => {
    const bands = bandsNode()
    bands.appendChild(document.createElement('b'))
    createCanvases(engineContext(bands))

    expect(bands.children).toHaveLength(1)
  })

  it('works without a #bands node', () => {
    expect(() => createCanvases(engineContext())).not.toThrow()
  })
})
