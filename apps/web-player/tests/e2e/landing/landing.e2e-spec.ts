import { expect, type Page, test } from '@playwright/test'

/** Scene regions in order, by their accessible names (English copy). */
const SCENES = [
  { id: 'hero', name: 'Your music, already where you are' },
  { id: 'loop', name: 'Play, save, return' },
  { id: 'devices', name: 'Same queue, new scene' },
  { id: 'library', name: 'A library with a memory' },
  { id: 'social', name: 'Beyond the play button' },
  { id: 'rules', name: 'Your player, your rules' },
  { id: 'team', name: 'About our team' },
  { id: 'partners', name: 'Our partners' },
  { id: 'faq', name: 'Before you press play' },
  { id: 'cta', name: 'Pick up where the last track left off' },
] as const

/** The intro plays once per session; tests start with it already seen. */
const skipIntro = async (page: Page) => {
  await page.addInitScript(() => {
    sessionStorage.setItem('bitrate-landing-intro', '1')
  })
}
/**
 * Leaves the 3D scene out. CI draws it on the processor, which holds back a page change for seconds.
 */
const withoutWebGL = async (page: Page) => {
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    Object.defineProperty(HTMLCanvasElement.prototype, 'getContext', {
      value(this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
        if (type === 'webgl' || type === 'webgl2') return null
        return Reflect.apply(original, this, [type, ...rest])
      },
    })
  })
}
const activeScene = (page: Page) => page.locator('.landing .scene.is-active')
/** The engine is mounted once the dots reflect its state and the page is locked to scenes. */
const engineReady = (page: Page) =>
  expect(page.locator('html')).toHaveClass(/(^|\s)landing-lock(\s|$)/)

test.describe('landing page', () => {
  test('renders the ten scenes and none of the old landing', async ({
    page,
  }) => {
    await page.goto('/')
    for (const { name } of SCENES)
      await expect(
        page.getByRole('region', { name, exact: true, includeHidden: true }),
      ).toBeAttached()
    await expect(page.locator('.landing .scene')).toHaveCount(SCENES.length)
    await expect(
      page.getByText('Discover a World of Music with Bitrate'),
    ).toHaveCount(0)
    await expect(
      page.getByText(/Premium Individual|Premium Duo|Premium Family/),
    ).toHaveCount(0)
  })

  test('a localised URL keeps its language over the saved one', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      localStorage.setItem('bitrate-settings', '{"language":"en"}')
    })
    await withoutWebGL(page)
    await skipIntro(page)
    await page.goto('/pl')
    await expect(page.locator('html')).toHaveAttribute('lang', 'pl')
    await expect(
      page.locator('#hero').getByRole('heading', { level: 1 }),
    ).toContainText('Twoja muzyka')

    await page.getByRole('button', { name: /^PL,/ }).click()
    await page.getByRole('menuitemradio', { name: /Українська/ }).click()
    await expect(page).toHaveURL(/\/uk(#.*)?$/)
    await expect(page.locator('html')).toHaveAttribute('lang', 'uk')
  })

  test('changing the scene does not cancel a language switch on its way', async ({
    page,
  }) => {
    let answer = () => {}
    const held = new Promise<void>((resolve) => {
      answer = resolve
    })
    await page.route(/\/uk\?_rsc=/, async (route) => {
      await held
      await route.continue()
    })
    await page.setViewportSize(SCENE_WINDOW)
    await withoutWebGL(page)
    await skipIntro(page)
    await page.goto('/pl')
    await engineReady(page)

    await page.getByRole('button', { name: /^PL,/ }).click()
    await page.getByRole('menuitemradio', { name: /Українська/ }).click()
    await expect(page.getByRole('menuitemradio')).toHaveCount(0)
    await page.locator('[data-scene-dot]').nth(1).click()
    await expect(page).toHaveURL(/#loop$/)
    answer()

    await expect(page).toHaveURL(/\/uk(#.*)?$/)
  })

  test('a guest is offered an account, never sent into the player', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.locator('.landing a[href^="/main"]')).toHaveCount(0)
    const hero = page.getByRole('region', { name: SCENES[0].name })
    await expect(
      hero.getByRole('link', { name: /Start listening free/ }),
    ).toHaveAttribute('href', '/auth/registration')
    await expect(hero.getByRole('link', { name: 'Log in' })).toHaveAttribute(
      'href',
      '/auth/login',
    )
    const start = page.getByRole('region', {
      name: 'Pick up where the last track left off',
      includeHidden: true,
    })
    await expect(
      start.getByRole('link', { name: 'Log in', includeHidden: true }),
    ).toHaveAttribute('href', '/auth/login')
  })

  test('a signed-in visitor sees no account calls to action', async ({
    page,
    context,
    baseURL,
  }) => {
    await context.addCookies([
      {
        name: 'user_access_token',
        value: 'e2e',
        url: baseURL ?? 'http://localhost:3001',
      },
    ])
    await page.goto('/')
    await expect(
      page.getByRole('link', { name: 'Open web player' }).first(),
    ).toHaveAttribute('href', '/main')
    await expect(
      page.getByRole('link', { name: 'Create account', includeHidden: true }),
    ).toHaveCount(0)
    await expect(
      page.getByRole('link', { name: 'Log in', includeHidden: true }),
    ).toHaveCount(0)
  })
})

test.describe('landing without JavaScript', () => {
  test.use({ javaScriptEnabled: false })

  test('server HTML already holds the hero heading and its links', async ({
    page,
  }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText(
      'Your music',
    )
    await expect(
      page.getByRole('link', { name: /Start listening free/ }).first(),
    ).toHaveAttribute('href', '/auth/registration')
  })
})

/** A window tall enough for one scene per screen (short laptops scroll; see the tall test). */
const SCENE_WINDOW = { width: 1440, height: 900 } as const

test.describe('landing navigation on desktop', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop gestures')
  test.use({ viewport: SCENE_WINDOW })

  test('keys, dots and wheel move between scenes and the hash follows', async ({
    page,
  }) => {
    await skipIntro(page)
    await page.goto('/')
    await engineReady(page)
    await expect(activeScene(page)).toHaveId('hero')

    await page.keyboard.press('ArrowDown')
    await expect(activeScene(page)).toHaveId('loop')
    await expect(page).toHaveURL(/#loop$/)

    /* input during a scene change is dropped by design, so retry until the transition settles */
    await expect(async () => {
      await page.getByRole('button', { name: 'Go to Library' }).click()
      await expect(activeScene(page)).toHaveId('library', { timeout: 1500 })
    }).toPass({ timeout: 8000 })
    await expect(page).toHaveURL(/#library$/)

    await expect(page.locator('.landing')).not.toHaveClass(
      /(^|\s)is-static(\s|$)/,
    )
    await page.mouse.move(400, 400)
    await expect(async () => {
      await page.mouse.wheel(0, 240)
      await expect(activeScene(page)).toHaveId('social', { timeout: 1500 })
    }).toPass({ timeout: 8000 })

    await expect(async () => {
      await page.keyboard.press('End')
      await expect(activeScene(page)).toHaveId('cta', { timeout: 1500 })
    }).toPass({ timeout: 8000 })
  })

  test('a guest goes through every scene without being sent to log in', async ({
    page,
  }) => {
    // Ten animated scene transitions plus a cold route compile can exceed the default 30s.
    test.setTimeout(60_000)
    await skipIntro(page)
    await page.goto('/')
    await engineReady(page)
    for (const { id } of SCENES.slice(1)) {
      // Input is ignored while a scene transition is running; retry when it settles.
      await expect(async () => {
        await page.keyboard.press('ArrowDown')
        await expect(activeScene(page)).toHaveId(id, { timeout: 1500 })
      }).toPass({ timeout: 8000 })
      expect(new URL(page.url()).pathname).toBe('/')
    }
  })

  test('a deep link opens its scene', async ({ page }) => {
    await skipIntro(page)
    await page.goto('/#library')
    await engineReady(page)
    await expect(activeScene(page)).toHaveId('library')
  })
})

/** Dispatches a vertical touch swipe starting on `selector` (GSAP Observer listens on window). */
const swipe = async ({
  page,
  selector,
  dy,
}: {
  page: Page
  selector: string
  dy: number
}) => {
  await page.evaluate(
    ({ selector, dy }) => {
      const el = document.querySelector(selector)
      if (!el) throw new Error(`missing ${selector}`)
      const r = el.getBoundingClientRect()
      const x = r.left + r.width / 2
      const y0 = r.top + r.height / 2
      const touch = (y: number) =>
        new Touch({ identifier: 1, target: el, clientX: x, clientY: y })
      const fire = (type: string, y: number) => {
        const t = touch(y)
        el.dispatchEvent(
          new TouchEvent(type, {
            bubbles: true,
            cancelable: true,
            touches: type === 'touchend' ? [] : [t],
            changedTouches: [t],
          }),
        )
      }
      fire('touchstart', y0)
      for (let k = 1; k <= 6; k++) fire('touchmove', y0 + (dy * k) / 6)
      fire('touchend', y0 + dy)
    },
    { selector, dy },
  )
}

test.describe('landing on touch screens', () => {
  test.skip(({ isMobile }) => !isMobile, 'touch gestures')

  test('a vertical swipe changes scenes; a swipe in a physics field does not', async ({
    page,
  }) => {
    await skipIntro(page)
    await page.goto('/')
    await engineReady(page)
    await swipe({ page, selector: '#hero .board', dy: -220 })
    await expect(activeScene(page)).toHaveId('loop')

    await page.goto('/#partners')
    // Start the physics-field check on a fresh deep link, outside the previous swipe's lock.
    await page.reload()
    await engineReady(page)
    await expect(activeScene(page)).toHaveId('partners')
    await swipe({ page, selector: '#partnerZone', dy: -220 })
    await page.waitForTimeout(1200)
    await expect(activeScene(page)).toHaveId('partners')
  })
})

test.describe('landing without WebGL', () => {
  test.use({ viewport: SCENE_WINDOW })

  test('the 2D fallbacks render and nothing throws', async ({ page }) => {
    const errors: string[] = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await withoutWebGL(page)
    await skipIntro(page)
    await page.goto('/#partners')
    await engineReady(page)
    await expect(page.locator('#partnerZone .ball.tech').first()).toBeAttached()
    expect(
      errors.filter((e) => !/health\/ready|Failed to load resource/.test(e)),
    ).toEqual([])
  })
})

test.describe('landing on a short laptop', () => {
  test.skip(({ isMobile }) => isMobile, 'desktop layout')
  test.use({ viewport: { width: 1280, height: 720 } })

  test('scrolls through scenes fitted to the width, and the hash follows', async ({
    page,
  }) => {
    await skipIntro(page)
    await page.goto('/')
    await expect(page.locator('.landing')).toHaveClass(/(^|\s)is-tall(\s|$)/)
    await expect(page.locator('html')).not.toHaveClass(
      /(^|\s)landing-lock(\s|$)/,
    )
    /* fitted to the width, so a scene is taller than the window */
    const sceneHeight = await page
      .locator('#hero')
      .evaluate((el) => el.getBoundingClientRect().height)
    expect(sceneHeight).toBeGreaterThan(720)
    await expect(async () => {
      await page.keyboard.press('ArrowDown')
      await expect(page).toHaveURL(/#loop$/, { timeout: 1500 })
    }).toPass({ timeout: 8000 })
    await page.mouse.move(640, 400)
    await expect(async () => {
      await page.mouse.wheel(0, 900)
      await expect(page).toHaveURL(/#devices$/, { timeout: 1500 })
    }).toPass({ timeout: 8000 })
  })
})

test.describe('landing with reduced motion', () => {
  test.use({ reducedMotion: 'reduce' })

  test('shows every scene on one static, scrollable page', async ({ page }) => {
    await page.goto('/')
    await expect(page.locator('.landing')).toHaveClass(/(^|\s)is-static(\s|$)/)
    await expect(page.locator('html')).not.toHaveClass(
      /(^|\s)landing-lock(\s|$)/,
    )
    await expect(page.locator('.landing .scene.is-active')).toHaveCount(
      SCENES.length,
    )
    await expect(page.locator('.landing .intro')).toBeHidden()
    const scrollable = await page.evaluate(
      () =>
        document.scrollingElement !== null &&
        document.scrollingElement.scrollHeight > window.innerHeight * 2,
    )
    expect(scrollable).toBe(true)
  })
})
