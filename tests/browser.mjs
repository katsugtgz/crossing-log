import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { server } from '../scripts/serve.mjs'
import { mkdir } from 'node:fs/promises'
await mkdir('test-results', { recursive: true })
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
const base = process.env.BASE_URL || 'http://127.0.0.1:' + server.address().port
let browser
try {
  browser = await chromium.launch({ channel: 'chrome', headless: true })
  const page = await browser.newPage({
    viewport: { width: 1440, height: 960 },
    reducedMotion: 'reduce',
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('request', (request) => {
    const url = new URL(request.url())
    if (url.protocol !== 'blob:' && url.origin !== new URL(base).origin)
      errors.push('Unexpected network request ' + url.origin)
  })
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.goto(base)
  await page.waitForSelector('[data-ready="true"]', { timeout: 15000 })
  const get = (sel) => page.locator(sel)
  const counts = async () => get('.metric strong').allTextContents()
  assert.deepEqual(await counts(), ['12', '13', '12'])
  await page.screenshot({ path: 'test-results/desktop.png', fullPage: true })
  assert.equal(await get('#events button').count(), 14)
  assert.match(await get('#engine').innerText(), /WebCodecs/)
  await get('#filter').click()
  assert.equal(await get('#events button').count(), 3)
  await get('#events button').first().click()
  assert.equal(await get('#play').getAttribute('aria-label'), 'Play')
  assert.equal(await get('#now').innerText(), '00:11')
  await get('#alerts').click()
  await get('#speed').selectOption('2')
  await get('[data-scene="3"]').click()
  assert.deepEqual(await counts(), ['4', '3', '4'])
  await page.waitForFunction(
    () => document.querySelector('#now').textContent === '00:08',
    {},
    { timeout: 7000 },
  )
  assert.equal(
    await get('#held').innerText(),
    'Alerts paused. Counting continues. Alerts suppressed in this session · 4',
  )
  assert.equal(await get('#events button').count(), 1)
  assert.equal(await get('#notification').isVisible(), false)
  await get('#alerts').click()
  await get('#restart').click()
  await get('#notification').waitFor({ state: 'visible', timeout: 3000 })
  await get('#play').click()
  await get('#boxes').click()
  assert.equal(await get('#boxes').getAttribute('aria-pressed'), 'false')
  await get('#boxes').click()
  await get('[data-scene="1"]').click()
  assert.deepEqual(await counts(), ['4', '4', '4'])
  assert.equal(await get('#events button').count(), 0)
  await get('[data-scene="2"]').click()
  assert.deepEqual(await counts(), ['4', '6', '4'])
  await get('#play').click()
  await get('#id').click()
  assert.equal(await get('h1').innerText(), 'Monitor konveyor')
  await get('#help').click()
  await get('#close').click()
  await page.setViewportSize({ width: 390, height: 844 })
  await get('#events button').first().click()
  await page.evaluate(() => scrollTo(0, 0))
  await page.screenshot({ path: 'test-results/mobile.png', fullPage: true })
  for (const width of [320, 390, 768, 920, 1024, 1280]) {
    await page.setViewportSize({ width, height: 800 })
    assert.equal(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      true,
      'overflow ' + width,
    )
  }
  console.log('Chrome video, counts, replay, seek, alerts, filters, EN/ID, viewport checks OK')
  assert.deepEqual(errors, [])
  if (process.env.EXTENDED) {
    const slow = await browser.newPage({ reducedMotion: 'reduce' })
    await slow.addInitScript(() => {
      delete window.VideoDecoder
    })
    slow.on('pageerror', (error) => console.error(error))
    await slow.route('**/reference.json', (route) => route.fulfill({ json: [] }))
    await slow.goto(base)
    await slow.waitForSelector('[data-ready="true"]', { timeout: 90000 })
    assert.match(await slow.locator('#engine').innerText(), /HTML Video/)
    assert.deepEqual(await slow.locator('.metric strong').allTextContents(), ['0', '13', '12'])
    assert.equal(await slow.locator('#events button').count(), 14)
    console.log('HTML video fallback and isolation from reference OK')
  }
} finally {
  await browser?.close()
  server.close()
}
