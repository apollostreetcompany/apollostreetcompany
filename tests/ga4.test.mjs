import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import vm from 'node:vm'

const rawTs = readFileSync(new URL('../src/lib/ga4.ts', import.meta.url), 'utf8')
const stripped =
  stripTypeScriptTypes(rawTs)
    .replace(/import\s+\{[^}]+\}\s+from\s+'\.\/analytics'/, '')
    .replace('export function initializeGa4', 'function initializeGa4') + '\ninitializeGa4;'

function run({ allowed = true, webdriver = false } = {}) {
  const scripts = []
  const stops = []
  const win = { location: new URL('https://www.apollostreetcompany.com/') }
  const doc = { createElement: () => ({}), head: { appendChild: (s) => scripts.push(s) } }
  const fn = vm.runInNewContext(stripped, {
    window: win,
    document: doc,
    navigator: { webdriver },
    isAnalyticsPermitted: () => allowed,
    onAnalyticsStop: (cb) => stops.push(cb),
  })
  const first = fn()
  const second = fn()
  return { first, second, scripts, stops, win }
}

test('apollostreetcompany GA4 stays off when denied or webdriver (no Clarity)', () => {
  for (const opts of [{ allowed: false }, { webdriver: true }]) {
    const res = run(opts)
    assert.equal(res.first, false)
    assert.equal(res.scripts.length, 0)
    assert.equal(res.win.dataLayer, undefined)
    assert.equal(res.win['ga-disable-G-FDE9P268SZ'], true)
  }
  assert.doesNotMatch(rawTs, /clarity\.ms/)
})

test('apollostreetcompany GA4 loads once when permitted and disables on stop callback', () => {
  const res = run()
  assert.equal(res.first, true)
  assert.equal(res.second, true)
  assert.equal(res.scripts.length, 1)
  assert.equal(res.scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-FDE9P268SZ')
  assert.equal(res.stops.length, 1)
  res.stops[0]()
  assert.equal(res.win['ga-disable-G-FDE9P268SZ'], true)
})
