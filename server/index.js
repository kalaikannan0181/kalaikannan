import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'

dotenv.config()

const __filename = fileURLToPath(import.meta.url)
const __dirname = path.dirname(__filename)
const DATA_FILE = path.join(__dirname, 'data', 'portfolio.json')
const UPLOADS_DIR = path.join(__dirname, 'uploads')
const AUTH_COOKIE = 'portfolio_editor_session'
const SESSION_TTL_MS = 1000 * 60 * 60 * 8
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

function readStorage() {
  ensureStorage()
  try {
    return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'))
  } catch {
    return defaultPortfolioData()
  }
}

function writeStorage(nextData) {
  ensureStorage()
  fs.writeFileSync(DATA_FILE, JSON.stringify(nextData, null, 2))
}

function buildPasswordHash(password) {
  const salt = crypto.randomBytes(16).toString('hex')
  const hash = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
  return `${salt}:${hash}`
}

function verifyPasswordHash(password, storedHash) {
  if (!storedHash || typeof storedHash !== 'string') return false
  const [salt, hash] = storedHash.split(':')
  if (!salt || !hash) return false
  const candidate = crypto.pbkdf2Sync(password, salt, 100000, 64, 'sha512').toString('hex')
  const actual = Buffer.from(hash, 'hex')
  const expected = Buffer.from(candidate, 'hex')
  if (actual.length !== expected.length) return false
  return crypto.timingSafeEqual(actual, expected)
}

const configuredSecret = process.env.PORTFOLIO_EDIT_SECRET
const configuredHash = configuredSecret ? buildPasswordHash(configuredSecret) : null

function getClientAddress(req) {
  return req.headers['x-forwarded-for']?.toString().split(',')[0]?.trim() || req.socket?.remoteAddress || 'unknown'
}

function isRateLimited(ip) {
  const now = Date.now()
  const current = failedAttempts.get(ip)
  if (!current) return false
  if (now - current.firstAttempt > 600000) {
    failedAttempts.delete(ip)
    return false
  }
  if (current.count >= 5) {
    return true
  }
  return false
}

function recordFailedAttempt(ip) {
  const now = Date.now()
  const current = failedAttempts.get(ip)
  if (!current || now - current.firstAttempt > 600000) {
    failedAttempts.set(ip, { count: 1, firstAttempt: now })
    return
  }
  current.count += 1
  failedAttempts.set(ip, current)
}

function clearFailedAttempt(ip) {
  failedAttempts.delete(ip)
}

function authRequired(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE]
  const session = token ? sessions.get(token) : undefined

  if (!token || !session || session.expiresAt <= Date.now()) {
    sessions.delete(token)
    return res.status(401).json({ ok: false, error: 'Unauthorized' })
  }

  next()
}

const app = express()
app.use(cors({ origin: true, credentials: true }))
app.use(cookieParser(process.env.PORTFOLIO_SESSION_SECRET || 'portfolio-session-secret'))
app.use(express.json({ limit: '10mb' }))
app.use('/uploads', express.static(UPLOADS_DIR, { fallthrough: false, index: false }))

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, status: 'ready' })
})

app.get('/api/portfolio', (_req, res) => {
  res.json(readStorage())
})

app.post('/api/auth', (req, res) => {
  const ip = getClientAddress(req)
  if (!configuredHash) {
    return res.status(503).json({ ok: false, error: 'Server secret is not configured. Set PORTFOLIO_EDIT_SECRET in your environment.' })
  }

  if (isRateLimited(ip)) {
    return res.status(429).json({ ok: false, error: 'Too many failed attempts. Please try again later.' })
  }

  const passphrase = typeof req.body?.passphrase === 'string' ? req.body.passphrase.trim() : ''
  if (!passphrase || !verifyPasswordHash(passphrase, configuredHash)) {
    recordFailedAttempt(ip)
    return res.status(401).json({ ok: false, error: 'Incorrect secret passphrase.' })
  }

  clearFailedAttempt(ip)
  const token = crypto.randomBytes(32).toString('hex')
  sessions.set(token, { expiresAt: Date.now() + SESSION_TTL_MS })

  res.cookie(AUTH_COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: false,
    maxAge: SESSION_TTL_MS,
  })

  return res.json({ ok: true, message: 'Authenticated' })
})

app.get('/api/auth/session', (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE]
  const session = token ? sessions.get(token) : undefined
  if (!token || !session || session.expiresAt <= Date.now()) {
    if (token) sessions.delete(token)
    return res.json({ authenticated: false })
  }
  return res.json({ authenticated: true })
})

app.post('/api/auth/logout', (req, res) => {
  const token = req.cookies?.[AUTH_COOKIE]
  if (token) sessions.delete(token)
  res.clearCookie(AUTH_COOKIE, { httpOnly: true, sameSite: 'lax', secure: false })
  res.json({ ok: true })
})

app.post('/api/portfolio', authRequired, (req, res) => {
  const nextPortfolio = req.body
  if (!nextPortfolio || typeof nextPortfolio !== 'object') {
    return res.status(400).json({ ok: false, error: 'Invalid portfolio payload.' })
  }

  writeStorage(nextPortfolio)
  return res.json({ ok: true, message: 'Portfolio updated successfully.' })
})

app.post('/api/uploads', authRequired, (req, res) => {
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

  ensureStorage()
  const extension = declaredType === 'jpeg' ? 'jpg' : declaredType
  const filename = `${crypto.randomUUID()}.${extension}`
  fs.writeFileSync(path.join(UPLOADS_DIR, filename), image, { flag: 'wx' })

  return res.status(201).json({ ok: true, url: `/uploads/${filename}` })
})

const port = Number(process.env.PORT || 3001)
app.listen(port, '0.0.0.0', () => {
  console.log(`Portfolio API ready on http://0.0.0.0:${port}`)
  if (!configuredHash) {
    console.warn('PORTFOLIO_EDIT_SECRET is not set. Editing is disabled until you configure a secure private passphrase.')
  }
})
