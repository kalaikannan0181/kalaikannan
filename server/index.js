import express from 'express'
import cookieParser from 'cookie-parser'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { createClient } from '@supabase/supabase-js'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_FILE = process.env.PORTFOLIO_DATA_FILE || path.join(__dirname, 'data', 'portfolio.json')
const UPLOADS_DIR = process.env.PORTFOLIO_UPLOADS_DIR || path.join(__dirname, 'uploads')
const AUTH_COOKIE = 'portfolio_editor_session'
const MEDIA_BUCKET = 'portfolio-media'
const CONTENT_ID = 'published'
const SESSION_TTL_MS = 1000 * 60 * 60 * 8
const IS_PRODUCTION = process.env.NODE_ENV === 'production' || process.env.VERCEL === '1'
const SUPABASE_URL = process.env.SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
const supabase = SUPABASE_URL && SUPABASE_SERVICE_ROLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
    })
  : null
const failedAttempts = new Map()
const sessions = new Map()

function defaultPortfolioData() {
  return {
    profile: {
      name: 'KALAI KANNAN',
      role: 'INFORMATION TECHNOLOGY STUDENT',
      headline: 'Building Ideas Into Digital Experiences.',
      description: 'I enjoy building digital experiences, exploring modern web technologies, and solving problems through code.',
      location: 'TAMIL NADU, INDIA',
      photo: '',
      photoAlt: 'Portrait placeholder for Kalai Kannan',
    },
    doors: [
      {
        number: '01',
        title: 'WEB DEVELOPMENT',
        description: 'Building responsive and interactive web experiences.',
        items: ['React', 'TypeScript', 'Next.js', 'HTML', 'CSS', 'JavaScript'],
        color: 'sage',
      },
      {
        number: '02',
        title: 'APP DEVELOPMENT',
        description: 'Exploring ways to build useful digital applications.',
        items: ['Application development interests', 'Practical product thinking', 'Learning through projects'],
        color: 'lavender',
      },
      {
        number: '03',
        title: 'PROBLEM SOLVING',
        description: 'Breaking problems into clear, practical solutions.',
        items: ['Java programming', 'Coding practice', 'Logical thinking', 'Technical challenges'],
        color: 'blue',
      },
      {
        number: '04',
        title: 'MY PROJECTS',
        description: 'Turning ideas into projects through experimentation and development.',
        items: ['CareerGPS', 'Mozhilearn · SIH26042', 'Hackathon learning', 'Continuous iteration'],
        color: 'peach',
      },
    ],
    socials: [
      ['LinkedIn', 'https://www.linkedin.com/in/kalai-kannan-0693a0342/'],
      ['GitHub', 'https://github.com/kalaikannan0181'],
      ['LeetCode', 'https://leetcode.com/u/kalaikannan01/'],
    ],
    projects: [
      {
        number: '01',
        title: 'CSC Attendance Management System',
        category: 'WEB APPLICATION · CLIENT PROJECT',
        status: 'Live Project',
        description: 'A web-based attendance management platform developed for a computer education institute to manage student information, monitor daily attendance activities, and generate monthly attendance reports.',
        problem: 'CSC Computer Education needed to move daily student attendance, session approvals, leave management, and monthly reporting from manual administration into one dependable digital workflow.',
        solution: 'MarrowCode delivered a full-stack, database-backed attendance platform that centralizes student records, captures attendance sessions, supports administrative approvals, and produces organized monthly reports.',
        technologies: ['React', 'TypeScript', 'Node.js', 'Express.js', 'PostgreSQL (Neon)', 'REST API', 'Cloudinary'],
        details: ['Student registration number, name, course, and class timing management', 'Digital student attendance recording and tracking', 'Multiple daily attendance sessions with administrator approval', 'Admin dashboard for statistics, present students, and absent students', 'Monthly reports with present, absent, and total attendance details', 'Excel attendance data export', 'Institute holiday and partial-day closure management', 'Cloudinary promotional image management'],
        highlights: ['MarrowCode’s first successfully deployed real-world client project', 'Built around an education institute’s practical operational needs', 'Full-stack development and REST API integration', 'Database-backed attendance administration', 'Deployed as a live business application'],
        client: 'CSC Computer Education',
        developedBy: 'MarrowCode',
        projectType: 'Real-world client project',
        live: 'https://csc-attendance.onrender.com/',
        visual: 'csc',
      },
      {
        number: '02',
        title: 'CareerGPS',
        category: 'EDTECH · CAREER GUIDANCE',
        status: 'Hackathon project · implementation details to be confirmed',
        description: 'A career guidance project designed to help students assess their skills, identify learning gaps, and discover relevant career and internship opportunities.',
        problem: 'Students need a clearer way to understand their current skills and connect learning priorities with possible career opportunities.',
        solution: 'A student-focused guidance concept that brings assessment, readiness, skill gaps, discovery, and progress into one experience.',
        technologies: ['Technology stack to be confirmed'],
        details: ['Student skill assessment', 'Career readiness evaluation', 'Skill-gap identification', 'Career and internship discovery', 'Career guidance'],
        visual: 'career',
      },
      {
        number: '03',
        title: 'Mozhilearn',
        category: 'SMART INDIA HACKATHON · SIH26042',
        status: 'Project status to be confirmed',
        description: 'A Smart India Hackathon project identified by the project code SIH26042.',
        problem: 'The verified problem statement is ready to be added when supplied.',
        solution: 'The proposed solution and technical architecture are ready to be added when verified.',
        technologies: ['Technology stack to be confirmed'],
        details: ['Problem statement pending', 'Features pending verification', 'Screenshots ready to be added', 'Repository link pending'],
        visual: 'mozhi',
      },
    ],
    skills: {
      frontend: [
        { icon: '⚛', label: 'React' },
        { icon: 'TS', label: 'TypeScript' },
        { icon: 'N', label: 'Next.js' },
        { icon: '<>', label: 'HTML' },
        { icon: '#', label: 'CSS' },
        { icon: 'JS', label: 'JavaScript' },
      ],
      programming: [{ icon: 'J', label: 'Java' }],
      quote: 'Technology changes. Curiosity, clear thinking, and the willingness to learn stay essential.',
    },
    achievements: [
      {
        number: '07',
        label: 'VERIFIED MILESTONE · HACKATHON',
        title: 'TOP 7',
        description: 'Recognized among the top 7 in a hackathon.',
        accent: 'sage',
      },
      {
        number: '03',
        label: 'VERIFIED MILESTONE · CLASS XII',
        title: 'TOP 3',
        description: 'Achieved a Top 3 position in Class XII.',
        accent: 'peach',
      },
    ],
  }
}

function ensureStorage() {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true })
  fs.mkdirSync(UPLOADS_DIR, { recursive: true })
  if (!fs.existsSync(DATA_FILE)) {
    fs.writeFileSync(DATA_FILE, JSON.stringify(defaultPortfolioData(), null, 2))
  }
}

async function readStorage() {
  if (supabase) {
    const { data, error } = await supabase
      .from('portfolio_content')
      .select('content')
      .eq('id', CONTENT_ID)
      .maybeSingle()
    if (error) throw new Error(`Portfolio database read failed: ${error.message}`)
    return data?.content ?? defaultPortfolioData()
  }

  if (IS_PRODUCTION) return defaultPortfolioData()

  ensureStorage()
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
}

async function writeStorage(nextData) {
  if (supabase) {
    const { error } = await supabase.rpc('publish_portfolio_content', {
      p_content: nextData,
    })
    if (error) throw new Error(`Portfolio database write failed: ${error.message}`)
    return
  }

  if (IS_PRODUCTION) {
    throw new Error('Supabase is not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.')
  }

  ensureStorage()
  const temporaryFile = `${DATA_FILE}.${crypto.randomUUID()}.tmp`
  try {
    fs.writeFileSync(temporaryFile, JSON.stringify(nextData, null, 2), { flag: 'wx' })
    fs.renameSync(temporaryFile, DATA_FILE)
  } finally {
    if (fs.existsSync(temporaryFile)) fs.unlinkSync(temporaryFile)
  }
}

function buildPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
  return `${salt}:${hash}`
}

function verifyPasswordHash(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false
  const versioned = storedHash.split('$')
  const legacy = storedHash.split(':')
  const iterations = versioned.length === 4 && versioned[0] === 'pbkdf2-sha512'
    ? Number(versioned[1])
    : 100000
  const salt = versioned.length === 4 ? versioned[2] : legacy[0]
  const hash = versioned.length === 4 ? versioned[3] : legacy[1]
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) return false
  if (!/^[a-f0-9]{32,128}$/i.test(salt || '') || !/^[a-f0-9]{128}$/i.test(hash || '')) return false
  const candidate = crypto.pbkdf2Sync(password, salt, iterations, 64, 'sha512').toString('hex')
  const actual = Buffer.from(hash, 'hex')
  const expected = Buffer.from(candidate, 'hex')
  if (actual.length !== expected.length) return false
  return crypto.timingSafeEqual(actual, expected)
}

const configuredSecret = process.env.PORTFOLIO_EDIT_SECRET
const configuredHash = process.env.PORTFOLIO_EDIT_PASSWORD_HASH || (!IS_PRODUCTION && configuredSecret ? buildPasswordHash(configuredSecret) : null)

function getClientAddress(req) {
  return req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
}

function hashValue(value) {
  const key = SUPABASE_SERVICE_ROLE_KEY || 'local-development-hash-key'
  return crypto.createHmac('sha256', key).update(value).digest('hex')
}

async function consumeLoginAttempt(ip) {
  if (supabase) {
    const { data, error } = await supabase.rpc('consume_editor_login_attempt', {
      p_client_hash: hashValue(ip),
    })
    if (error) throw new Error(`Rate-limit check failed: ${error.message}`)
    return data === true
  }

  if (IS_PRODUCTION) {
    throw new Error('Supabase is required for production authentication.')
  }

  const now = Date.now()
  const current = failedAttempts.get(ip)
  if (!current || now - current.firstAttempt > 600000) {
    failedAttempts.set(ip, { count: 1, firstAttempt: now })
    return false
  }
  current.count += 1
  failedAttempts.set(ip, current)
  return current.count > 5
}

async function clearLoginAttempts(ip) {
  if (supabase) {
    const { error } = await supabase
      .from('editor_login_attempts')
      .delete()
      .eq('client_hash', hashValue(ip))
    if (error) throw new Error(`Rate-limit reset failed: ${error.message}`)
    return
  }
  failedAttempts.delete(ip)
}

async function createSession(token, csrfToken, expiresAt) {
  if (supabase) {
    const { error: cleanupError } = await supabase
      .from('editor_sessions')
      .delete()
      .lt('expires_at', new Date().toISOString())
    if (cleanupError) throw new Error(`Expired session cleanup failed: ${cleanupError.message}`)

    const { error } = await supabase.from('editor_sessions').insert({
      token_hash: hashValue(token),
      csrf_token: csrfToken,
      expires_at: new Date(expiresAt).toISOString(),
    })
    if (error) throw new Error(`Session creation failed: ${error.message}`)
    return
  }
  sessions.set(token, { csrfToken, expiresAt })
}

async function getSession(token) {
  if (supabase) {
    const { data, error } = await supabase
      .from('editor_sessions')
      .select('csrf_token, expires_at')
      .eq('token_hash', hashValue(token))
      .gt('expires_at', new Date().toISOString())
      .maybeSingle()
    if (error) throw new Error(`Session lookup failed: ${error.message}`)
    return data
      ? { csrfToken: data.csrf_token, expiresAt: new Date(data.expires_at).getTime() }
      : null
  }

  const session = sessions.get(token)
  if (!session || session.expiresAt <= Date.now()) {
    sessions.delete(token)
    return null
  }
  return session
}

async function deleteSession(token) {
  if (supabase) {
    const { error } = await supabase
      .from('editor_sessions')
      .delete()
      .eq('token_hash', hashValue(token))
    if (error) throw new Error(`Session deletion failed: ${error.message}`)
    return
  }
  sessions.delete(token)
}

function cookieOptions() {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: IS_PRODUCTION,
    path: '/',
    maxAge: SESSION_TTL_MS,
  }
}

function requireSameOrigin(req, res, next) {
  if (!IS_PRODUCTION) return next()

  const origin = req.get('origin')
  const expectedHost = (req.get('x-forwarded-host') || req.get('host') || '').split(',')[0].trim()
  if (!origin || !expectedHost) {
    return res.status(403).json({ ok: false, error: 'Request origin could not be verified.' })
  }

  try {
    const parsedOrigin = new URL(origin)
    if (parsedOrigin.protocol !== 'https:' || parsedOrigin.host !== expectedHost) {
      return res.status(403).json({ ok: false, error: 'Cross-origin requests are not allowed.' })
    }
  } catch {
    return res.status(403).json({ ok: false, error: 'Request origin could not be verified.' })
  }

  return next()
}

async function authRequired(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE]
  const session = token ? await getSession(token) : null

  if (!token || !session) {
    return res.status(401).json({ ok: false, error: 'Unauthorized' })
  }

  req.editorSession = session
  next()
}

function csrfRequired(req, res, next) {
  const supplied = req.get('x-csrf-token')
  const expected = req.editorSession?.csrfToken
  if (!supplied || !expected || supplied.length !== expected.length ||
    !crypto.timingSafeEqual(Buffer.from(supplied), Buffer.from(expected))) {
    return res.status(403).json({ ok: false, error: 'Invalid CSRF token.' })
  }
  return next()
}

const app = express()
app.use(cookieParser())
app.use(express.json({ limit: '8mb' }))
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store')
  next()
})
if (!IS_PRODUCTION) {
  app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: false, index: false }))
}

app.get('/api/health', async (_req, res) => {
  if (IS_PRODUCTION && (!supabase || !configuredHash)) {
    return res.status(503).json({ ok: false, error: 'Server configuration is incomplete.' })
  }

  if (IS_PRODUCTION) {
    const checks = await Promise.all([
      supabase.from('portfolio_content').select('id').limit(1),
      supabase.from('editor_sessions').select('token_hash').limit(1),
      supabase.from('editor_login_attempts').select('client_hash').limit(1),
      supabase.storage.getBucket(MEDIA_BUCKET),
    ])
    if (checks.some((check) => check.error)) {
      return res.status(503).json({ ok: false, error: 'Persistent storage is not ready.' })
    }
  }

  res.json({ ok: true, status: 'ready' })
})

app.get('/api/portfolio', async (_req, res) => {
  res.json(await readStorage())
})

app.post('/api/auth', requireSameOrigin, async (req, res) => {
  const ip = getClientAddress(req)
  if (!configuredHash) {
    return res.status(503).json({ ok: false, error: 'Passphrase hash is not configured on the server.' })
  }

  if (IS_PRODUCTION && !supabase) {
    return res.status(503).json({ ok: false, error: 'Portfolio storage is not configured on the server.' })
  }

  if (await consumeLoginAttempt(ip)) {
    return res.status(429).json({ ok: false, error: 'Too many failed attempts. Please try again later.' })
  }

  const passphrase = typeof req.body?.passphrase === 'string' ? req.body.passphrase.trim() : ''
  if (!passphrase || !verifyPasswordHash(passphrase, configuredHash)) {
    return res.status(401).json({ ok: false, error: 'Incorrect secret passphrase.' })
  }

  await clearLoginAttempts(ip)
  const token = crypto.randomBytes(32).toString('hex')
  const csrfToken = crypto.randomBytes(32).toString('hex')
  const expiresAt = Date.now() + SESSION_TTL_MS
  await createSession(token, csrfToken, expiresAt)

  res.cookie(AUTH_COOKIE, token, cookieOptions())

  return res.json({ ok: true, csrfToken })
})

app.get('/api/auth/session', async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE]
  const session = token ? await getSession(token) : null
  if (!token || !session) {
    return res.json({ authenticated: false })
  }
  return res.json({ authenticated: true, csrfToken: session.csrfToken })
})

app.post('/api/auth/logout', requireSameOrigin, async (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE]
  if (token) await deleteSession(token)
  res.clearCookie(AUTH_COOKIE, { ...cookieOptions(), maxAge: undefined })
  res.json({ ok: true })
})

function isValidPortfolio(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  if (JSON.stringify(value).length > 2_000_000) return false
  const isRecord = (item) => item !== null && typeof item === 'object' && !Array.isArray(item)
  const isText = (item, maxLength = 10000) => typeof item === 'string' && item.length <= maxLength
  const isTextArray = (item, maxItems = 100) =>
    Array.isArray(item) && item.length <= maxItems && item.every((entry) => isText(entry, 2000))
  const isMediaUrl = (item) => isText(item, 2048) && (
    item === '' ||
    item.startsWith('/uploads/') ||
    /^https:\/\//i.test(item)
  )
  const isWebUrl = (item) => isText(item, 2048) && (
    item === '' ||
    /^https?:\/\//i.test(item) ||
    /^mailto:/i.test(item) ||
    /^tel:/i.test(item)
  )

  if (!isRecord(value.profile) || !isRecord(value.skills)) return false
  if (!Object.values(value.profile).every((item) => isText(item))) return false
  if (!isMediaUrl(value.profile.photo)) return false
  if (!Array.isArray(value.projects) || value.projects.length > 100) return false
  if (!Array.isArray(value.achievements) || value.achievements.length > 100) return false
  if (!Array.isArray(value.doors) || value.doors.length > 50) return false
  if (!Array.isArray(value.socials) || value.socials.length > 50) return false
  if (!value.socials.every((item) => Array.isArray(item) && item.length === 2 && isText(item[0], 200) && isWebUrl(item[1]))) return false

  if (!['frontend', 'programming'].every((group) =>
    Array.isArray(value.skills[group]) &&
    value.skills[group].length <= 200 &&
    value.skills[group].every((skill) => isRecord(skill) && isText(skill.icon, 200) && isText(skill.label, 200))
  )) return false
  if (!isText(value.skills.quote)) return false

  if (!value.doors.every((door) =>
    isRecord(door) &&
    ['number', 'title', 'description', 'color'].every((field) => isText(door[field], 1000)) &&
    isTextArray(door.items)
  )) return false

  if (!value.projects.every((project) =>
    isRecord(project) &&
    ['number', 'title', 'category', 'status', 'description', 'problem', 'solution', 'visual']
      .every((field) => isText(project[field])) &&
    isTextArray(project.technologies) &&
    isTextArray(project.details) &&
    (!project.highlights || isTextArray(project.highlights)) &&
    (!project.live || isWebUrl(project.live)) &&
    (!project.image || isMediaUrl(project.image))
  )) return false

  return value.achievements.every((achievement) =>
    isRecord(achievement) &&
    ['number', 'label', 'title', 'description', 'accent'].every((field) => isText(achievement[field])) &&
    (!achievement.image || isMediaUrl(achievement.image))
  )
}

app.post('/api/portfolio', requireSameOrigin, authRequired, csrfRequired, async (req, res) => {
  const nextPortfolio = req.body
  if (!isValidPortfolio(nextPortfolio)) {
    return res.status(400).json({ ok: false, error: 'Invalid portfolio payload.' })
  }

  await writeStorage(nextPortfolio)
  return res.json({ ok: true, message: 'Portfolio updated successfully.' })
})

app.post('/api/uploads', requireSameOrigin, authRequired, csrfRequired, async (req, res) => {
  const { dataUrl } = req.body ?? {}
  if (typeof dataUrl !== 'string') {
    return res.status(400).json({ ok: false, error: 'Choose an image to upload.' })
  }

  const match = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(dataUrl)
  if (!match) {
    return res.status(415).json({ ok: false, error: 'Use a JPEG, PNG, or WebP image.' })
  }

  const [, declaredType, encodedImage] = match
  const image = Buffer.from(encodedImage, 'base64')
  if (image.length === 0 || image.length > 5 * 1024 * 1024) {
    return res.status(413).json({ ok: false, error: 'Image must be smaller than 5 MB.' })
  }

  const signatures = {
    jpeg: image.length >= 3 && image[0] === 0xff && image[1] === 0xd8 && image[2] === 0xff,
    png: image.length >= 8 && image.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    webp: image.length >= 12 && image.toString('ascii', 0, 4) === 'RIFF' && image.toString('ascii', 8, 12) === 'WEBP',
  }

  if (!signatures[declaredType]) {
    return res.status(415).json({ ok: false, error: 'The selected file is not a valid supported image.' })
  }

  const extension = declaredType === 'jpeg' ? 'jpg' : declaredType
  const filename = `${crypto.randomUUID()}.${extension}`

  if (supabase) {
    const { error } = await supabase.storage
      .from(MEDIA_BUCKET)
      .upload(filename, image, { contentType: `image/${declaredType}`, cacheControl: '31536000', upsert: false })
    if (error) throw new Error(`Image upload failed: ${error.message}`)
    const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(filename)
    return res.status(201).json({ ok: true, url: data.publicUrl })
  }

  if (IS_PRODUCTION) {
    return res.status(503).json({ ok: false, error: 'Persistent image storage is not configured on the server.' })
  }

  ensureStorage()
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), image, { flag: 'wx' })

  return res.status(201).json({ ok: true, url: `/uploads/${filename}` })
})

const port = Number(process.env.PORT || 3001)
app.use((error, _req, res, _next) => {
  console.error(error)
  const status = Number.isInteger(error.status) && error.status >= 400 && error.status < 500 ? error.status : 500
  const message = status < 500 ? 'Invalid request.' : 'The server could not complete the request.'
  res.status(status).json({ ok: false, error: message })
})

export default app

if (process.env.VERCEL !== '1' && process.env.NODE_ENV !== 'test') {
  app.listen(port, '0.0.0.0', () => {
    console.log(`Portfolio API ready on http://0.0.0.0:${port}`)
    if (!configuredHash) {
      console.warn('PORTFOLIO_EDIT_PASSWORD_HASH is not set. Editing is disabled until you configure a passphrase hash.')
    }
  })
}
