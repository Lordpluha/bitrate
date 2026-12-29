import { expect, type Page, test } from '@playwright/test'

/** Answers the support API: every question gets the same streamed reply. */
async function answerSupportApi(page: Page) {
  await page.route('**/api/v1/support/**', async (route) => {
    if (route.request().url().endsWith('/messages')) {
      await route.fulfill({
        contentType: 'text/event-stream',
        body: 'event: text-delta\ndata: {"text":"Open settings."}\n\nevent: done\ndata: {"outcome":"answered"}\n\n',
      })
      return
    }
    await route.fulfill({
      json: { conversation: { id: 'c1', state: 'bot', messages: [] }, token: 'guest-token' },
    })
  })
}

const panel = (page: Page) => page.getByPlaceholder('Ask a question')

test('answers a question asked from the round button', async ({ page }) => {
  await answerSupportApi(page)
  await page.goto('/')
  await page.getByRole('button', { name: 'Open support chat' }).click()
  await panel(page).fill('Where is my avatar?')
  await panel(page).press('Enter')

  await expect(page.getByText('Open settings.')).toBeVisible()
})

test('opens next to the round button when the page asks, and closes', async ({ page }) => {
  await answerSupportApi(page)
  await page.goto('/')
  const button = page.getByRole('button', { name: 'Open support chat' })
  await expect(button).toBeVisible()
  await page.getByRole('button', { name: 'Contact support' }).click()

  await expect(panel(page)).toBeVisible()
  const viewport = page.viewportSize()
  const field = await panel(page).boundingBox()
  expect(field?.x).toBeGreaterThan((viewport?.width ?? 0) / 2)
  expect(field?.y).toBeGreaterThan((viewport?.height ?? 0) / 3)

  await page.getByRole('button', { name: 'Close support chat' }).click()
  await expect(panel(page)).toBeHidden()
})

test('stays above the page chrome', async ({ page }) => {
  await page.goto('/')
  // Playwright refuses to click an element that another one covers.
  await page.getByRole('button', { name: 'Open support chat' }).click({ timeout: 3000 })
  await panel(page).click({ timeout: 3000 })
  await page.getByRole('button', { name: 'Close support chat' }).click({ timeout: 3000 })
  await expect(panel(page)).toBeHidden()
})

test('leaves the styles of the page alone and brings its own', async ({ page }) => {
  await page.goto('/')
  const chatButton = page.getByRole('button', { name: 'Open support chat' })
  await chatButton.click()
  await expect(panel(page)).toBeVisible()

  await expect(page.getByTestId('host-text')).toHaveCSS('display', 'inline')
  await expect(page.getByTestId('host-text')).toHaveCSS('padding', '3px')
  await expect(page.getByTestId('host-button')).toHaveCSS('border-top-color', 'rgb(1, 2, 3)')
  await expect(chatButton).toHaveCSS('position', 'fixed')
  await expect(page.getByRole('dialog')).toHaveCSS('display', 'flex')
  await expect(page.getByRole('dialog')).not.toHaveCSS('background-color', 'rgba(0, 0, 0, 0)')
})

test('leaves the page working when the chat cannot be loaded', async ({ page }) => {
  await page.route('**/mfecp/manifest.json', (route) => route.abort())
  await page.goto('/')

  await expect(page.getByText('Chat unavailable')).toBeVisible()
  await expect(page.getByTestId('host-button')).toBeEnabled()
})
