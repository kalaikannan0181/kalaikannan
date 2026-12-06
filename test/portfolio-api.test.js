import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { after, before, test } from 'node:test'

const tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'portfolio-api-test-'))
process.env.NODE_ENV = 'test'
const testPassphrase = 'test-only-passphrase-1234'
const testSalt = crypto.randomBytes(16).toString('hex')
const testHash = crypto.pbkdf2Sync(testPassphrase, testSalt, 310000, 64, 'sha512').toString('hex')
process.env.PORTFOLIO_EDIT_PASSWORD_HASH = `pbkdf2-sha512$310000$${testSalt}$${testHash}`
process.env.PORTFOLIO_DATA_FILE = path.join(tempDir, 'portfolio.json')
process.env.PORTFOLIO_UPLOADS_DIR = path.join(tempDir, 'uploads')

const { default: app } = await import('../server/index.js')
const server = createServer(app)
let baseUrl

before(async () => {
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve))
  const address = server.address()
  baseUrl = `http://127.0.0.1:${address.port}`
})

after(async () => {
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
  fs.rmSync(tempDir, { recursive: true, force: true })
})

test('editor writes require a valid session and CSRF token', async () => {
  const unauthorized = await fetch(`${baseUrl}/api/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  })
  assert.equal(unauthorized.status, 401)

  const login = await fetch(`${baseUrl}/api/auth`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ passphrase: testPassphrase }),
  })
  assert.equal(login.status, 200)
  const { csrfToken } = await login.json()
  assert.equal(typeof csrfToken, 'string')
  const cookie = login.headers.get('set-cookie').split(';')[0]

  const portfolioResponse = await fetch(`${baseUrl}/api/portfolio`)
  const portfolio = await portfolioResponse.json()
  const missingCsrf = await fetch(`${baseUrl}/api/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie },
    body: JSON.stringify(portfolio),
  })
  assert.equal(missingCsrf.status, 403)

  const invalidLink = await fetch(`${baseUrl}/api/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({ ...portfolio, socials: [['Unsafe', 'javascript:alert(1)']] }),
  })
  assert.equal(invalidLink.status, 400)

  const saved = await fetch(`${baseUrl}/api/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(portfolio),
  })
  assert.equal(saved.status, 200)

  const badImage = await fetch(`${baseUrl}/api/uploads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({ dataUrl: 'data:image/svg+xml;base64,PHN2Zz4=' }),
  })
  assert.equal(badImage.status, 415)

  const image = await fetch(`${baseUrl}/api/uploads`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify({
      dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/p+QAAAAASUVORK5CYII=',
    }),
  })
  assert.equal(image.status, 201)
  const imageResult = await image.json()
  const servedImage = await fetch(`${baseUrl}${imageResult.url}`)
  assert.equal(servedImage.status, 200)
  assert.match(servedImage.headers.get('content-type'), /^image\/png/)

  const logout = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookie },
  })
  assert.equal(logout.status, 200)

  const expiredWrite = await fetch(`${baseUrl}/api/portfolio`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Cookie: cookie, 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(portfolio),
  })
  assert.equal(expiredWrite.status, 401)
})
