import { useEffect, useRef, useState } from 'react'

import { achievements, doors, navItems, profile, projects, skills, socials, storyMilestones } from './portfolioData'

const PORTFOLIO_STORAGE_KEY = 'kalai-portfolio-content-v1'
const API_BASE = '/api'

type DoorData = {
  number: string
  title: string
  description: string
  items: string[]
  color: string
}

type SkillItem = {
  icon: string
  label: string
}

type SkillSet = {
  frontend: SkillItem[]
  programming: SkillItem[]
  quote: string
}

type Achievement = {
  number: string
  label: string
  title: string
  description: string
  accent: string
  image?: string
}

type Project = {
  number: string
  title: string
  category: string
  status: string
  description: string
  problem: string
  solution: string
  technologies: string[]
  details: string[]
  highlights?: string[]
  client?: string
  developedBy?: string
  projectType?: string
  live?: string
  visual: string
  image?: string
}

type PortfolioProfile = {
  name: string
  role: string
  headline: string
  description: string
  location: string
  photo: string
  photoAlt: string
}

type PortfolioData = {
  profile: PortfolioProfile
  doors: DoorData[]
  socials: [string, string][]
  projects: Project[]
  skills: SkillSet
  achievements: Achievement[]
}

const defaultPortfolio: PortfolioData = {
  profile,
  doors,
  socials,
  projects,
  skills,
  achievements,
}

function normalizePortfolio(input: Partial<PortfolioData> | null | undefined): PortfolioData {
  const safeProfile = input?.profile ?? defaultPortfolio.profile
  const safeSkills = input?.skills ?? defaultPortfolio.skills

  return {
    profile: { ...defaultPortfolio.profile, ...safeProfile },
    doors: Array.isArray(input?.doors) ? input.doors : defaultPortfolio.doors,
    socials: Array.isArray(input?.socials) ? input.socials : defaultPortfolio.socials,
    projects: Array.isArray(input?.projects) ? input.projects : defaultPortfolio.projects,
    skills: {
      frontend: Array.isArray(safeSkills.frontend) ? safeSkills.frontend : defaultPortfolio.skills.frontend,
      programming: Array.isArray(safeSkills.programming) ? safeSkills.programming : defaultPortfolio.skills.programming,
      quote: typeof safeSkills.quote === 'string' ? safeSkills.quote : defaultPortfolio.skills.quote,
    },
    achievements: Array.isArray(input?.achievements) ? input.achievements : defaultPortfolio.achievements,
  }
}

function loadPortfolio() {
  if (typeof window === 'undefined') return defaultPortfolio

  try {
    const saved = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY)
    if (!saved) return defaultPortfolio
    return normalizePortfolio(JSON.parse(saved) as Partial<PortfolioData>)
  } catch {
    return defaultPortfolio
  }
}

async function fetchPortfolioFromServer(): Promise<PortfolioData> {
  try {
    const response = await fetch(`${API_BASE}/portfolio`, { credentials: 'include' })
    if (!response.ok) return loadPortfolio()
    return normalizePortfolio((await response.json()) as Partial<PortfolioData>)
  } catch {
    return loadPortfolio()
  }
}

async function savePortfolioToServer(nextPortfolio: PortfolioData, csrfToken: string) {
  const response = await fetch(`${API_BASE}/portfolio`, {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
    body: JSON.stringify(nextPortfolio),
  })

  if (!response.ok) {
    const payload = (await response.json().catch(() => null)) as { error?: string } | null
    throw new Error(payload?.error || 'Unable to save portfolio changes.')
  }

  if (typeof window !== 'undefined') {
    window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(nextPortfolio))
  }

  return true
}

function Arrow({ diagonal = false }: { diagonal?: boolean }) {
  return <span aria-hidden="true">{diagonal ? '↗' : '→'}</span>
}

function MagneticLink({
  children,
  href,
  className,
  external = false,
}: {
  children: React.ReactNode
  href: string
  className: string
  external?: boolean
}) {
  const [offset, setOffset] = useState({ x: 0, y: 0 })
  const move = (event: React.PointerEvent<HTMLAnchorElement>) => {
    if (event.pointerType === 'touch') return
    const bounds = event.currentTarget.getBoundingClientRect()
    setOffset({
      x: (event.clientX - bounds.left - bounds.width / 2) * 0.12,
      y: (event.clientY - bounds.top - bounds.height / 2) * 0.16,
    })
  }
  return (
    <a
      href={href}
      className={`${className} magnetic-link`}
      style={{ '--magnetic-x': `${offset.x}px`, '--magnetic-y': `${offset.y}px` } as React.CSSProperties}
      onPointerMove={move}
      onPointerLeave={() => setOffset({ x: 0, y: 0 })}
      target={external ? '_blank' : undefined}
      rel={external ? 'noreferrer' : undefined}
    >
      {children}
    </a>
  )
}

function Reveal({
  children,
  className = '',
  delay = 0,
}: {
  children: React.ReactNode
  className?: string
  delay?: number
}) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const element = ref.current
    if (!element) return
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          element.classList.add('is-visible')
          observer.unobserve(element)
        }
      },
      { threshold: 0.12 },
    )
    observer.observe(element)
    return () => observer.disconnect()
  }, [])
  return (
    <div ref={ref} className={`reveal ${className}`} style={{ '--delay': `${delay}ms` } as React.CSSProperties}>
      {children}
    </div>
  )
}

function LocalTime() {
  const [time, setTime] = useState('')
  useEffect(() => {
    const update = () =>
      setTime(
        new Intl.DateTimeFormat(undefined, {
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        }).format(new Date()),
      )
    update()
    const timer = window.setInterval(update, 1000)
    return () => window.clearInterval(timer)
  }, [])
  return <span aria-label={`Your local time is ${time}`}>{time || '—:—:—'}</span>
}

function Navbar({ onSecretAccess }: { onSecretAccess: () => void }) {
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState('home')
  const [progress, setProgress] = useState(0)
  const longPressTimer = useRef<number | null>(null)

  useEffect(() => {
    const onScroll = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight
      setProgress(max > 0 ? window.scrollY / max : 0)
    }
    const observer = new IntersectionObserver(
      (entries) => {
        const current = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]
        if (current) setActive(current.target.id)
      },
      { rootMargin: '-20% 0px -68%', threshold: [0.05, 0.2] },
    )
    navItems.forEach(([, id]) => {
      const section = document.getElementById(id)
      if (section) observer.observe(section)
    })
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      window.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    return () => {
      if (longPressTimer.current) {
        window.clearTimeout(longPressTimer.current)
      }
    }
  }, [])

  const handleLogoPressStart = () => {
    if (longPressTimer.current) window.clearTimeout(longPressTimer.current)
    longPressTimer.current = window.setTimeout(() => {
      onSecretAccess()
    }, 5000)
  }

  const handleLogoPressEnd = () => {
    if (longPressTimer.current) {
      window.clearTimeout(longPressTimer.current)
      longPressTimer.current = null
    }
  }

  return (
    <>
      <div className="scroll-progress" style={{ transform: `scaleX(${progress})` }} />
      <header className="reference-header">
        <a
          href="#home"
          className="reference-wordmark"
          aria-label="Kalai Kannan, home"
          onClick={() => setOpen(false)}
          onPointerDown={handleLogoPressStart}
          onPointerUp={handleLogoPressEnd}
          onPointerLeave={handleLogoPressEnd}
        >
          KALAI KANNAN<span>®</span>
        </a>
        <button
          type="button"
          className="reference-menu"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="reference-navigation"
          onClick={() => setOpen(!open)}
        >
          <span /><span />
        </button>
        <nav id="reference-navigation" className={open ? 'reference-nav is-open' : 'reference-nav'} aria-label="Primary navigation">
          {navItems.map(([label, id]) => (
            <a key={id} href={`#${id}`} className={active === id ? 'active' : ''} onClick={() => setOpen(false)}>
              {label}
            </a>
          ))}
        </nav>
        <div className="local-time"><small>LOCAL TIME</small><LocalTime /></div>
      </header>
      <div className="info-strip">
        <span><i /> OPEN TO LEARNING & OPPORTUNITIES</span>
        <span>TAMIL NADU, INDIA</span>
        <a href="#doors">SCROLL TO EXPLORE ↓</a>
      </div>
    </>
  )
}

function PortraitPlaceholder({ profileData }: { profileData: PortfolioProfile }) {
  return (
    <div className="editorial-portrait" aria-label={profileData.photoAlt}>
      {profileData.photo ? <img src={profileData.photo} alt={profileData.photoAlt} className="profile-photo" /> : <>
        <div className="portrait-grid" />
        <div className="portrait-arch"><span>KK</span></div>
        <div className="portrait-shadow" />
        <div className="portrait-code" aria-hidden="true"><small>BUILDING_IDEAS.TSX</small><span><b>01</b> const idea = explore();</span><span><b>02</b> return build(idea);</span></div>
        <div className="portrait-shape shape-ring" />
        <div className="portrait-shape shape-cube"><i /><i /><i /></div>
        <span className="portrait-note note-one">IT STUDENT</span>
        <span className="portrait-note note-two">TAMIL NADU · INDIA</span>
        <span className="portrait-caption">PORTRAIT PLACEHOLDER<br />READY FOR YOUR PHOTO</span>
      </>}
    </div>
  )
}

function Hero({ profileData }: { profileData: PortfolioProfile }) {
  return (
    <section id="home" className="reference-hero section-shell">
      <div className="reference-hero-copy">
        <p className="eyebrow hero-item item-one">HELLO, I'M</p>
        <h1 className="reference-name">
          <span className="hero-item item-two">{profileData.name.split(' ')[0]}</span>
          <span className="hero-item item-three">{profileData.name.split(' ')[1] ?? 'KANNAN'}.</span>
        </h1>
        <div className="hero-title-row hero-item item-four">
          <span>{profileData.role}</span>
          <i />
        </div>
        <h2 className="reference-headline hero-item item-five">{profileData.headline.split('Digital Experiences.')[0]}<br /><em>Digital Experiences.</em></h2>
        <p className="reference-description hero-item item-six">{profileData.description}</p>
        <p className="learning-line hero-item item-six">LEARNING. BUILDING. IMPROVING.</p>
        <div className="hero-actions hero-item item-seven">
          <MagneticLink href="#projects" className="button button-primary">EXPLORE MY WORK <Arrow diagonal /></MagneticLink>
          <MagneticLink href="#contact" className="button button-secondary">LET'S CONNECT</MagneticLink>
        </div>
      </div>
      <div className="hero-item item-four"><PortraitPlaceholder profileData={profileData} /></div>
      <a href="#doors" className="hero-scroll-indicator"><span>KEEP SCROLLING</span><i /></a>
    </section>
  )
}

function PortfolioCustomizeNote() {
  return (
    <section className="section-shell">
      <div className="content-editor-note">
        <p className="eyebrow">PORTFOLIO CONTENT</p>
        <h3>Update your skills, projects, achievements, and photo anytime.</h3>
        <p>All editable content lives in <code>src/portfolioData.ts</code> so you can add, remove, or update entries quickly.</p>
      </div>
    </section>
  )
}

function DoorExperience({ doors }: { doors: DoorData[] }) {
  const [selected, setSelected] = useState(0)
  const [open, setOpen] = useState(false)
  const current = doors[selected]

  const selectDoor = (index: number) => {
    setOpen(false)
    window.setTimeout(() => {
      setSelected(index)
      setOpen(true)
    }, 180)
  }

  return (
    <section id="doors" className="doors-section section-pad">
      <div className="section-shell">
        <Reveal className="doors-heading">
          <p className="eyebrow">01 · WHAT I EXPLORE</p>
          <h2>MAGIC HAPPENS<br />BEHIND THE <em>DOORS.</em></h2>
        </Reveal>
        <div className="door-tabs" role="tablist" aria-label="Development interests">
          {doors.map((door, index) => (
            <button
              type="button"
              role="tab"
              aria-selected={selected === index}
              key={door.title}
              className={`mini-door ${door.color} ${selected === index ? 'selected' : ''}`}
              onClick={() => selectDoor(index)}
            >
              <span>{door.number}</span>
              <i />
              <strong>{door.title}</strong>
            </button>
          ))}
        </div>
        <Reveal className="door-stage">
          <button
            type="button"
            className={`arched-door-shell ${current.color} ${open ? 'is-open' : ''}`}
            onClick={() => setOpen(!open)}
            aria-expanded={open}
            aria-controls="door-content"
            aria-label={`${open ? 'Close' : 'Open'} ${current.title} door`}
          >
            <span className="door-frame">
              <span className="door-panel">
                <span className="door-number">{current.number}</span>
                <span className="door-label">{current.title}</span>
                <i className="door-handle" />
                <i className="door-keyhole" />
              </span>
            </span>
          </button>
          <div id="door-content" className={`door-content ${open ? 'is-revealed' : ''}`} role="tabpanel">
            <span className="door-count">{current.number} / 04</span>
            <p className="eyebrow">BEHIND THIS DOOR</p>
            <h3>{current.title}</h3>
            <p>{current.description}</p>
            <ul>{current.items.map((item) => <li key={item}><span>+</span>{item}</li>)}</ul>
            <button type="button" className="door-toggle" onClick={() => setOpen(!open)}>{open ? 'CLOSE THE DOOR' : 'OPEN THE DOOR'} <Arrow /></button>
          </div>
        </Reveal>
      </div>
    </section>
  )
}

function BrowserMockup() {
  return (
    <div className="web-browser" aria-label="Conceptual responsive website preview">
      <div className="browser-top"><i /><i /><i /><span>creative-development.dev</span></div>
      <div className="web-screen">
        <aside><strong>KK.</strong><span>01</span><span>02</span><span>03</span></aside>
        <main><small>THOUGHTFUL DEVELOPMENT</small><h4>Ideas become<br /><em>useful experiences.</em></h4><div className="web-blocks"><span /><span /><span /></div></main>
      </div>
    </div>
  )
}

function WebDevelopment() {
  return (
    <section id="web-development" className="development-section section-pad">
      <div className="section-shell development-grid">
        <Reveal className="development-copy">
          <p className="eyebrow">02 · DEVELOPMENT PRACTICE</p>
          <h2>WEB<br /><em>DEVELOPMENT.</em></h2>
          <p>Creating useful digital experiences with clean structure, thoughtful interfaces, and modern web technologies.</p>
          <div className="tech-list">{['React', 'TypeScript', 'Next.js', 'HTML', 'CSS', 'JavaScript'].map((item, index) => <span key={item}><small>{String(index + 1).padStart(2, '0')}</small>{item}</span>)}</div>
        </Reveal>
        <Reveal className="development-visual" delay={120}><BrowserMockup /></Reveal>
      </div>
    </section>
  )
}

function AppDevelopment() {
  return (
    <section id="app-development" className="app-section section-pad">
      <div className="section-shell app-grid">
        <Reveal className="app-visual">
          <div className="app-orbit"><span>EXPLORE</span><i /><i /></div>
          <div className="phone phone-back"><span>IDEA</span><div /><div /></div>
          <div className="phone phone-front"><small>LEARNING MODE</small><strong>Useful apps begin<br />with real problems.</strong><i /><button type="button">KEEP EXPLORING →</button></div>
        </Reveal>
        <Reveal className="development-copy" delay={100}>
          <p className="eyebrow">03 · HONESTLY EXPLORING</p>
          <h2>APP<br /><em>DEVELOPMENT.</em></h2>
          <p>Exploring the process of turning ideas into practical applications that solve real problems.</p>
          <div className="exploration-note"><span>LEARNING FOCUS</span><p>No unverified mobile technology or completed application is claimed here. This space grows with verified hands-on work.</p></div>
        </Reveal>
      </div>
    </section>
  )
}

function Skills({ skills }: { skills: SkillSet }) {
  return (
    <section id="skills" className="door-skills section-pad">
      <div className="section-shell">
        <Reveal className="skills-editorial-heading"><p className="eyebrow">04 · TECHNICAL SKILLS</p><h2>TOOLS FOR<br />TURNING <em>IDEAS</em><br />INTO REALITY.</h2></Reveal>
        <div className="skills-editorial-grid">
          <Reveal className="skill-group-card skill-large"><span>01</span><small>FRONTEND</small><div className="icon-skill-list">{skills.frontend.map(({ icon, label }) => <strong key={label}><i>{icon}</i>{label}</strong>)}</div></Reveal>
          <Reveal className="skill-group-card" delay={80}><span>02</span><small>PROGRAMMING</small><div className="icon-skill-list">{skills.programming.map(({ icon, label }) => <strong key={label}><i>{icon}</i>{label}</strong>)}</div><p>Learning through coding practice and technical challenges.</p></Reveal>
          <Reveal className="skill-quote" delay={140}><i>“</i><p>{skills.quote}</p></Reveal>
        </div>
      </div>
    </section>
  )
}

function ProjectVisual({ type, image, title }: { type: Project['visual']; image?: string; title?: string }) {
  if (image) {
    return <img className="project-uploaded-image" src={image} alt={title ? `${title} project preview` : 'Project preview'} />
  }

  if (type === 'csc') {
    return (
      <div className="case-browser csc-browser">
        <div className="browser-top"><i /><i /><i /><span>csc-attendance.onrender.com</span></div>
        <div className="csc-preview">
          <aside><b>CSC</b><span className="selected">Dashboard</span><span>Students</span><span>Attendance</span><span>Reports</span><small>CLIENT DELIVERY</small></aside>
          <main>
            <div className="csc-preview-head"><div><small>ATTENDANCE MANAGEMENT</small><h4>Good morning, Admin.</h4></div><span>LIVE SYSTEM</span></div>
            <div className="csc-metrics"><div><small>PRESENT TODAY</small><strong>✓</strong><span>Live attendance</span></div><div><small>STUDENT RECORDS</small><strong>↗</strong><span>Managed centrally</span></div><div><small>MONTHLY REPORT</small><strong>↓</strong><span>Excel export</span></div></div>
            <div className="csc-table"><div><span>STUDENT</span><span>SESSION</span><span>STATUS</span></div><div><b>Register Number</b><span>Login — Logout</span><i>Present</i></div><div><b>Attendance Record</b><span>Additional Session</span><i>Approved</i></div></div>
          </main>
        </div>
      </div>
    )
  }
  if (type === 'career') {
    return (
      <div className="case-browser">
        <div className="browser-top"><i /><i /><i /><span>CareerGPS / concept preview</span></div>
        <div className="career-preview"><aside><b>CareerGPS</b><span>Overview</span><span>Skills</span><span>Paths</span></aside><main><small>YOUR NEXT STEP</small><h4>Build a career path<br />around your strengths.</h4><div className="career-widgets"><div><span>READINESS</span><strong>Explore</strong></div><div><span>SKILL GAPS</span><i /><i /><i /></div></div></main></div>
      </div>
    )
  }
  return (
    <div className="mozhi-preview">
      <span className="sih-mark">SIH<br />26042</span>
      <div className="mozhi-card one"><small>SMART INDIA HACKATHON</small><strong>MOZHI<br />LEARN</strong><span>PROJECT DETAILS<br />READY TO UPDATE</span></div>
      <div className="mozhi-card two"><i /><i /><i /><small>SCREENSHOT<br />PLACEHOLDER</small></div>
    </div>
  )
}

function ProjectModal({ project, close }: { project: Project; close: () => void }) {
  const closeButton = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    closeButton.current?.focus()
    const onKey = (event: KeyboardEvent) => event.key === 'Escape' && close()
    document.body.classList.add('modal-open')
    window.addEventListener('keydown', onKey)
    return () => {
      document.body.classList.remove('modal-open')
      window.removeEventListener('keydown', onKey)
    }
  }, [close])
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && close()}>
      <article className="project-modal" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button ref={closeButton} type="button" className="modal-close" aria-label="Close project details" onClick={close}>×</button>
        {project.client && <span className="client-project-label">CLIENT PROJECT</span>}
        <p className="eyebrow">{project.category}</p>
        <div className="modal-title-row"><span>{project.number}</span><h2 id="modal-title">{project.title}</h2></div>
        <p className="modal-summary">{project.description}</p>
        <div className="modal-project-preview"><ProjectVisual type={project.visual} image={project.image} title={project.title} /></div>
        <div className="modal-grid"><div><span className="detail-label">THE PROBLEM</span><p>{project.problem}</p></div><div><span className="detail-label">THE APPROACH</span><p>{project.solution}</p></div></div>
        {project.client && <div className="modal-client"><span className="detail-label">CLIENT</span><p>{project.client}</p></div>}
        <div className="modal-features"><span className="detail-label">VERIFIED DETAILS</span><ul>{project.details.map((detail) => <li key={detail}>{detail}</li>)}</ul></div>
        <div className="modal-features"><span className="detail-label">TECHNOLOGIES</span><ul>{project.technologies.map((technology) => <li key={technology}>{technology}</li>)}</ul></div>
        {project.highlights && <div className="modal-highlights"><span className="detail-label">DEVELOPMENT HIGHLIGHTS</span>{project.highlights.map((highlight, index) => <div key={highlight}><span>{String(index + 1).padStart(2, '0')}</span><p>{highlight}</p></div>)}</div>}
        <p className="modal-note">{project.status}.{!project.live && ' Live and repository buttons will appear only when valid links are supplied.'}</p>
        {project.live && <a className="button button-primary modal-action" href={project.live} target="_blank" rel="noreferrer">VIEW LIVE PROJECT <Arrow diagonal /></a>}
      </article>
    </div>
  )
}

function ClientProjectDetails({ project }: { project: Project }) {
  return (
    <Reveal className="client-case-study">
      <div id="csc-project-details" className="client-case-anchor" />
      <div className="client-case-heading">
        <div>
          <span className="client-project-label">MARROWCODE CLIENT DELIVERY</span>
          <p className="eyebrow">DEDICATED PROJECT DETAILS</p>
          <h3>{project.title}</h3>
        </div>
        <div className="live-project-status"><i /> LIVE PROJECT</div>
      </div>
      <div className="client-case-visual">
        <ProjectVisual type={project.visual} image={project.image} title={project.title} />
        <span>INTERFACE PREVIEW · ILLUSTRATIVE MOCKUP</span>
      </div>
      <div className="client-case-overview">
        <div className="client-overview-copy"><span className="detail-label">PROJECT OVERVIEW</span><p>{project.description}</p></div>
        <dl>
          <div><dt>CLIENT</dt><dd>{project.client}</dd></div>
          <div><dt>DEVELOPED BY</dt><dd>{project.developedBy}</dd></div>
          <div><dt>PROJECT TYPE</dt><dd>{project.projectType}</dd></div>
          <div><dt>STATUS</dt><dd>{project.status}</dd></div>
        </dl>
      </div>
      <div className="client-case-problem">
        <div><span className="detail-label">BUSINESS PROBLEM</span><h4>Manual operations needed a clearer digital workflow.</h4><p>{project.problem}</p></div>
        <div><span className="detail-label">OUR SOLUTION</span><h4>One practical platform for daily attendance administration.</h4><p>{project.solution}</p></div>
      </div>
      <div className="client-case-columns">
        <div><span className="detail-label">MAIN FEATURES</span><ol>{project.details.map((detail, index) => <li key={detail}><span>{String(index + 1).padStart(2, '0')}</span>{detail}</li>)}</ol></div>
        <div><span className="detail-label">TECHNOLOGIES USED</span><div className="client-tech-grid">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div><span className="detail-label case-highlight-label">DELIVERY HIGHLIGHTS</span><ul>{project.highlights?.map((highlight) => <li key={highlight}>{highlight}</li>)}</ul></div>
      </div>
      <a className="button button-primary client-live-action" href={project.live} target="_blank" rel="noreferrer">VIEW LIVE PROJECT <Arrow diagonal /></a>
    </Reveal>
  )
}

function Projects({ projects }: { projects: Project[] }) {
  const [selected, setSelected] = useState<Project | null>(null)
  return (
    <section id="projects" className="reference-projects section-pad">
      <div className="section-shell">
        <Reveal className="project-editorial-heading"><p className="eyebrow">05 · SELECTED PROJECTS</p><h2>PROJECTS THAT<br />REFLECT MY <em>JOURNEY.</em></h2><p>Learning, problem-solving, and development — presented with the status and details that are actually known.</p></Reveal>
        <div className="reference-project-list">
          {projects.map((project, index) => (
            <Reveal key={project.title} className={`reference-project project-layout-${index + 1}`}>
              <div className="project-index"><span>{project.number}</span><p>{project.category}</p></div>
              <div className="reference-project-visual"><ProjectVisual type={project.visual} image={project.image} title={project.title} /></div>
              <div className="reference-project-copy">
                {project.client && <span className="client-project-label">CLIENT PROJECT</span>}
                <small>{project.status}</small><h3>{project.title}</h3><p>{project.description}</p>
                <div className="project-brief"><div><span>PROBLEM</span><p>{project.problem}</p></div><div><span>APPROACH</span><p>{project.solution}</p></div></div>
                <div className="inline-tech">{project.technologies.map((technology) => <span key={technology}>{technology}</span>)}</div>
                <div className="project-card-actions">{project.live && <a href={project.live} target="_blank" rel="noreferrer">VIEW LIVE PROJECT <Arrow diagonal /></a>}{project.visual === 'csc' ? <a href="#csc-project-details">VIEW PROJECT DETAILS <Arrow diagonal /></a> : <button type="button" onClick={() => setSelected(project)}>VIEW PROJECT DETAILS <Arrow diagonal /></button>}</div>
              </div>
            </Reveal>
          ))}
        </div>
        <ClientProjectDetails project={projects[0]} />
      </div>
      {selected && <ProjectModal project={selected} close={() => setSelected(null)} />}
    </section>
  )
}

function Story() {
  return (
    <section id="story" className="story-section section-pad">
      <div className="section-shell story-heading"><Reveal><p className="eyebrow">06 · MY STORY</p><h2>LET'S GO<br />BACK IN TIME.</h2><p>Every project, challenge, and lesson becomes part of the journey.</p></Reveal><span className="story-year" aria-label="Timeline feature year 2026">2026</span></div>
      <div className="section-shell story-layout">
        <div className="story-intro"><span>2024—2028</span><h3>Nandha Engineering College</h3><p>Information Technology</p></div>
        <div className="story-timeline">{storyMilestones.map(([label, title, text], index) => <Reveal className="story-item" key={title} delay={index * 60}><i /><span>{label}</span><div><h3>{title}</h3><p>{text}</p></div></Reveal>)}</div>
      </div>
    </section>
  )
}

function Achievements({ achievements }: { achievements: Achievement[] }) {
  return (
    <section id="achievements" className="reference-achievements section-pad">
      <div className="section-shell">
        <Reveal className="achievement-heading"><p className="eyebrow">07 · ACHIEVEMENTS</p><h2>SMALL WINS.<br /><em>REAL MOMENTUM.</em></h2></Reveal>
        <div className="achievement-pair">
          {achievements.map((achievement, index) => (
            <Reveal key={achievement.title} className={`reference-achievement ${achievement.accent}`} delay={index * 100}>
              <span>{achievement.number}</span>
              <div>
                <small>{achievement.label}</small>
                <h3>{achievement.title}</h3>
                <p>{achievement.description}</p>
                {achievement.image && <img className="achievement-uploaded-image" src={achievement.image} alt={`${achievement.title} achievement`} />}
                <i>{String(index + 1).padStart(2, '0')}</i>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  )
}

function Contact({ socials }: { socials: [string, string][] }) {
  return (
    <section id="contact" className="reference-contact section-pad">
      <div className="section-shell contact-reference-grid">
        <Reveal className="contact-reference-copy"><p className="eyebrow">08 · LET'S CONNECT</p><p className="contact-question">HAVE AN IDEA?</p><h2>LET'S BUILD<br /><em>SOMETHING.</em></h2><p>I'm interested in learning, building meaningful projects, and connecting with people who enjoy solving problems through technology.</p><MagneticLink className="button button-primary" href={socials[0][1]} external>LET'S CONNECT <Arrow diagonal /></MagneticLink></Reveal>
        <Reveal className="contact-art" delay={100}><div className="contact-door"><span>OPEN TO<br />IDEAS</span><i /></div><div className="contact-arrow">↗</div></Reveal>
      </div>
      <div className="section-shell contact-socials">{socials.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noreferrer"><span>{label}</span><Arrow diagonal /></a>)}</div>
    </section>
  )
}

function Footer({ profile }: { profile: PortfolioProfile }) {
  return (
    <footer className="reference-footer section-shell">
      <div><a href="#home">{profile.name}.</a><p>Learning, building, and improving — one project at a time.</p></div>
      <nav aria-label="Footer navigation">{navItems.map(([label, id]) => <a key={id} href={`#${id}`}>{label}</a>)}</nav>
      <div className="footer-bottom"><span>© {new Date().getFullYear()} {profile.name}</span><span>MADE WITH CURIOSITY · {profile.location}</span></div>
    </footer>
  )
}

function BackToTop() {
  const [visible, setVisible] = useState(false)
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 700)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])
  return <a href="#home" className={visible ? 'back-top is-visible' : 'back-top'} aria-label="Back to top">↑</a>
}

function AdminAccessPanel({ onUnlock }: { onUnlock: (csrfToken: string) => void }) {
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!code.trim()) {
      setError('Enter your private passphrase.')
      return
    }

    setPending(true)
    setError('')

    try {
      const response = await fetch(`${API_BASE}/auth`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passphrase: code.trim() }),
      })

      const payload = (await response.json().catch(() => null)) as { error?: string; ok?: boolean; csrfToken?: string } | null
      if (!response.ok || !payload?.ok || !payload.csrfToken) {
        setError(payload?.error || 'Incorrect secret passphrase.')
        setPending(false)
        return
      }

      onUnlock(payload.csrfToken)
    } catch {
      setError('Unable to verify the passphrase right now.')
    } finally {
      setPending(false)
    }
  }

  return (
    <div className="admin-access-wrap">
      <div className="admin-access-card">
        <p className="eyebrow">SECRET ACCESS</p>
        <h3>Portfolio editor</h3>
        <form onSubmit={handleSubmit}>
          <label htmlFor="admin-secret">Private passphrase</label>
          <input id="admin-secret" type="password" value={code} onChange={(event) => setCode(event.target.value)} placeholder="Enter your configured passphrase" />
          {error && <small>{error}</small>}
          <button type="submit" disabled={pending}>{pending ? 'Verifying...' : 'Open editor'}</button>
        </form>
      </div>
    </div>
  )
}

function ImageUploadField({
  label,
  value,
  onChange,
  csrfToken,
}: {
  label: string
  value: string
  onChange: (imageUrl: string) => void
  csrfToken: string
}) {
  const [uploading, setUploading] = useState(false)
  const [error, setError] = useState('')

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    const supportedTypes = ['image/jpeg', 'image/png', 'image/webp']
    if (!supportedTypes.includes(file.type)) {
      setError('Choose a JPEG, PNG, or WebP image.')
      return
    }
    if (file.size > 5 * 1024 * 1024) {
      setError('Choose an image smaller than 5 MB.')
      return
    }

    setUploading(true)
    setError('')

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onerror = () => reject(new Error('Could not read the selected image.'))
        reader.onload = () => {
          if (typeof reader.result !== 'string') {
            reject(new Error('Could not read the selected image.'))
            return
          }
          resolve(reader.result)
        }
        reader.readAsDataURL(file)
      })

      const response = await fetch(`${API_BASE}/uploads`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrfToken },
        body: JSON.stringify({ dataUrl }),
      })
      const payload = (await response.json().catch(() => null)) as { error?: string; url?: string } | null
      if (!response.ok || !payload?.url) {
        throw new Error(payload?.error || 'Image upload failed. Please try again.')
      }

      onChange(payload.url)
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : 'Image upload failed. Please try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="image-upload-field full-width">
      <label>{label}</label>
      {value && <img className="image-upload-preview" src={value} alt={`${label} preview`} />}
      <div className="image-upload-actions">
        <label className="image-upload-button">
          {uploading ? 'Uploading…' : value ? 'Replace image' : 'Upload image'}
          <input type="file" accept="image/jpeg,image/png,image/webp" disabled={uploading} onChange={handleUpload} />
        </label>
        {value && <button type="button" className="image-remove-button" disabled={uploading} onClick={() => { setError(''); onChange('') }}>Remove image</button>}
      </div>
      <small>JPEG, PNG, or WebP · up to 5 MB</small>
      {error && <span className="image-upload-error" role="alert">{error}</span>}
    </div>
  )
}

function PortfolioEditor({
  portfolio,
  csrfToken,
  onClose,
  onUpdate,
}: {
  portfolio: PortfolioData
  csrfToken: string
  onClose: () => void
  onUpdate: (next: PortfolioData) => void
}) {
  const updateProfile = (field: keyof typeof portfolio.profile, value: string) => {
    onUpdate({ ...portfolio, profile: { ...portfolio.profile, [field]: value } })
  }

  const updateSkillGroup = (group: 'frontend' | 'programming', index: number, field: 'icon' | 'label', value: string) => {
    const nextGroup = [...portfolio.skills[group]]
    nextGroup[index] = { ...nextGroup[index], [field]: value }
    onUpdate({ ...portfolio, skills: { ...portfolio.skills, [group]: nextGroup } })
  }

  const addSkill = (group: 'frontend' | 'programming') => {
    onUpdate({
      ...portfolio,
      skills: {
        ...portfolio.skills,
        [group]: [...portfolio.skills[group], { icon: '✦', label: `New ${group} skill` }],
      },
    })
  }

  const removeSkill = (group: 'frontend' | 'programming', index: number) => {
    const nextGroup = portfolio.skills[group].filter((_, itemIndex) => itemIndex !== index)
    onUpdate({ ...portfolio, skills: { ...portfolio.skills, [group]: nextGroup } })
  }

  const updateSocial = (index: number, value: string, field: '0' | '1') => {
    const nextSocials = [...portfolio.socials]
    nextSocials[index] = [nextSocials[index][0], value] as [string, string]
    if (field === '0') {
      nextSocials[index] = [value, nextSocials[index][1]]
    }
    onUpdate({ ...portfolio, socials: nextSocials })
  }

  const updateProject = (index: number, field: keyof Project, value: string | string[]) => {
    const nextProjects = [...portfolio.projects]
    nextProjects[index] = { ...nextProjects[index], [field]: value }
    onUpdate({ ...portfolio, projects: nextProjects })
  }

  const addProject = () => {
    const newProject: Project = {
      number: String(portfolio.projects.length + 1).padStart(2, '0'),
      title: 'New Project',
      category: 'NEW PROJECT',
      status: 'In progress',
      description: 'Describe your new project here.',
      problem: 'State the problem this project solves.',
      solution: 'Explain the approach or solution.',
      technologies: ['React', 'TypeScript'],
      details: ['Feature one', 'Feature two'],
      visual: 'career',
    }
    onUpdate({ ...portfolio, projects: [...portfolio.projects, newProject] })
  }

  const removeProject = (index: number) => {
    const nextProjects = portfolio.projects.filter((_, itemIndex) => itemIndex !== index)
    onUpdate({ ...portfolio, projects: nextProjects })
  }

  const updateAchievement = (index: number, field: 'number' | 'label' | 'title' | 'description' | 'accent', value: string) => {
    const nextAchievements = [...portfolio.achievements]
    nextAchievements[index] = { ...nextAchievements[index], [field]: value }
    onUpdate({ ...portfolio, achievements: nextAchievements })
  }

  const addAchievement = () => {
    onUpdate({
      ...portfolio,
      achievements: [
        ...portfolio.achievements,
        { number: '00', label: 'NEW MILESTONE', title: 'NEW TITLE', description: 'Describe this achievement.', accent: 'sage' },
      ],
    })
  }

  const removeAchievement = (index: number) => {
    const nextAchievements = portfolio.achievements.filter((_, itemIndex) => itemIndex !== index)
    onUpdate({ ...portfolio, achievements: nextAchievements })
  }

  return (
    <div className="admin-panel-backdrop" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <div className="admin-panel" role="dialog" aria-modal="true" aria-label="Portfolio editor">
        <div className="admin-panel-header">
          <div>
            <p className="eyebrow">ADMIN MODE</p>
            <h3>Portfolio content editor</h3>
          </div>
          <button type="button" className="admin-close" onClick={onClose}>×</button>
        </div>

        <div className="admin-section">
          <h4>Profile</h4>
          <div className="admin-grid">
            <label>Full name<input value={portfolio.profile.name} onChange={(event) => updateProfile('name', event.target.value)} /></label>
            <label>Role<input value={portfolio.profile.role} onChange={(event) => updateProfile('role', event.target.value)} /></label>
            <label className="full-width">Headline<input value={portfolio.profile.headline} onChange={(event) => updateProfile('headline', event.target.value)} /></label>
            <label className="full-width">Description<textarea value={portfolio.profile.description} onChange={(event) => updateProfile('description', event.target.value)} /></label>
            <label>Location<input value={portfolio.profile.location} onChange={(event) => updateProfile('location', event.target.value)} /></label>
            <ImageUploadField label="Profile photo" value={portfolio.profile.photo} csrfToken={csrfToken} onChange={(imageUrl) => updateProfile('photo', imageUrl)} />
            <label className="full-width">Photo alt text<input value={portfolio.profile.photoAlt} onChange={(event) => updateProfile('photoAlt', event.target.value)} /></label>
          </div>
        </div>

        <div className="admin-section">
          <h4>Skills</h4>
          <div className="admin-stack">
            <div className="skill-editor-block">
              <h5>Frontend skills</h5>
              {portfolio.skills.frontend.map((skill, index) => (
                <div key={`${skill.label}-${index}`} className="mini-editor-row">
                  <input value={skill.icon} onChange={(event) => updateSkillGroup('frontend', index, 'icon', event.target.value)} />
                  <input value={skill.label} onChange={(event) => updateSkillGroup('frontend', index, 'label', event.target.value)} />
                  <button type="button" onClick={() => removeSkill('frontend', index)}>Remove</button>
                </div>
              ))}
              <button type="button" className="secondary-button" onClick={() => addSkill('frontend')}>Add frontend skill</button>
            </div>
            <div className="skill-editor-block">
              <h5>Programming skills</h5>
              {portfolio.skills.programming.map((skill, index) => (
                <div key={`${skill.label}-${index}`} className="mini-editor-row">
                  <input value={skill.icon} onChange={(event) => updateSkillGroup('programming', index, 'icon', event.target.value)} />
                  <input value={skill.label} onChange={(event) => updateSkillGroup('programming', index, 'label', event.target.value)} />
                  <button type="button" onClick={() => removeSkill('programming', index)}>Remove</button>
                </div>
              ))}
              <button type="button" className="secondary-button" onClick={() => addSkill('programming')}>Add programming skill</button>
            </div>
            <label className="full-width">Quote<textarea value={portfolio.skills.quote} onChange={(event) => onUpdate({ ...portfolio, skills: { ...portfolio.skills, quote: event.target.value } })} /></label>
          </div>
        </div>

        <div className="admin-section">
          <h4>Projects</h4>
          <div className="admin-stack">
            {portfolio.projects.map((project, index) => (
              <div key={`${project.title}-${index}`} className="project-editor-card">
                <div className="mini-editor-row project-row">
                  <input value={project.number} onChange={(event) => updateProject(index, 'number', event.target.value)} />
                  <input value={project.title} onChange={(event) => updateProject(index, 'title', event.target.value)} />
                  <button type="button" onClick={() => removeProject(index)}>Remove</button>
                </div>
                <div className="admin-grid compact">
                  <label>Category<input value={project.category} onChange={(event) => updateProject(index, 'category', event.target.value)} /></label>
                  <label>Status<input value={project.status} onChange={(event) => updateProject(index, 'status', event.target.value)} /></label>
                  <label>Live URL<input value={project.live ?? ''} onChange={(event) => updateProject(index, 'live', event.target.value)} /></label>
                  <label>Visual<input value={project.visual} onChange={(event) => updateProject(index, 'visual', event.target.value)} /></label>
                  <ImageUploadField label="Project thumbnail" value={project.image ?? ''} csrfToken={csrfToken} onChange={(imageUrl) => updateProject(index, 'image', imageUrl)} />
                  <label className="full-width">Description<textarea value={project.description} onChange={(event) => updateProject(index, 'description', event.target.value)} /></label>
                  <label className="full-width">Problem<textarea value={project.problem} onChange={(event) => updateProject(index, 'problem', event.target.value)} /></label>
                  <label className="full-width">Solution<textarea value={project.solution} onChange={(event) => updateProject(index, 'solution', event.target.value)} /></label>
                  <label className="full-width">Technologies<input value={project.technologies.join(', ')} onChange={(event) => updateProject(index, 'technologies', event.target.value.split(',').map((value) => value.trim()).filter(Boolean))} /></label>
                  <label className="full-width">Details<input value={project.details.join(' | ')} onChange={(event) => updateProject(index, 'details', event.target.value.split('|').map((value) => value.trim()).filter(Boolean))} /></label>
                </div>
              </div>
            ))}
            <button type="button" className="secondary-button" onClick={addProject}>Add project</button>
          </div>
        </div>

        <div className="admin-section">
          <h4>Achievements</h4>
          <div className="admin-stack">
            {portfolio.achievements.map((achievement, index) => (
              <div key={`${achievement.title}-${index}`} className="project-editor-card">
                <div className="mini-editor-row project-row">
                  <input value={achievement.number} onChange={(event) => updateAchievement(index, 'number', event.target.value)} />
                  <input value={achievement.title} onChange={(event) => updateAchievement(index, 'title', event.target.value)} />
                  <button type="button" onClick={() => removeAchievement(index)}>Remove</button>
                </div>
                <div className="admin-grid compact">
                  <label>Label<input value={achievement.label} onChange={(event) => updateAchievement(index, 'label', event.target.value)} /></label>
                  <label>Accent<input value={achievement.accent} onChange={(event) => updateAchievement(index, 'accent', event.target.value)} /></label>
                  <label className="full-width">Description<input value={achievement.description} onChange={(event) => updateAchievement(index, 'description', event.target.value)} /></label>
                  <ImageUploadField label="Achievement image / certificate" value={achievement.image ?? ''} csrfToken={csrfToken} onChange={(imageUrl) => {
                    const nextAchievements = [...portfolio.achievements]
                    nextAchievements[index] = { ...nextAchievements[index], image: imageUrl }
                    onUpdate({ ...portfolio, achievements: nextAchievements })
                  }} />
                </div>
              </div>
            ))}
            <button type="button" className="secondary-button" onClick={addAchievement}>Add achievement</button>
          </div>
        </div>

        <div className="admin-section">
          <h4>Social links</h4>
          <div className="admin-stack">
            {portfolio.socials.map(([label, href], index) => (
              <div key={`${label}-${index}`} className="mini-editor-row">
                <input value={label} onChange={(event) => updateSocial(index, event.target.value, '0')} />
                <input value={href} onChange={(event) => updateSocial(index, event.target.value, '1')} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

function EditModeToolbar({
  isPreviewing,
  isSaving,
  onSave,
  onPreview,
  onUndo,
  onExit,
}: {
  isPreviewing: boolean
  isSaving: boolean
  onSave: () => void
  onPreview: () => void
  onUndo: () => void
  onExit: () => void
}) {
  return (
    <div className="edit-toolbar" aria-live="polite">
      <span className="edit-mode-indicator">EDIT MODE</span>
      <button type="button" onClick={onSave}>{isSaving ? 'SAVING...' : 'SAVE CHANGES'}</button>
      <button type="button" onClick={onPreview}>{isPreviewing ? 'LIVE VIEW' : 'PREVIEW'}</button>
      <button type="button" onClick={onUndo}>UNDO</button>
      <button type="button" className="exit-edit" onClick={onExit}>EXIT</button>
    </div>
  )
}

export default function App() {
  const [portfolio, setPortfolio] = useState<PortfolioData>(defaultPortfolio)
  const [isUnlocked, setIsUnlocked] = useState(false)
  const [csrfToken, setCsrfToken] = useState('')
  const [showSecretPrompt, setShowSecretPrompt] = useState(false)
  const [showEditor, setShowEditor] = useState(false)
  const [isPreviewing, setIsPreviewing] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [undoStack, setUndoStack] = useState<PortfolioData[]>([])

  useEffect(() => {
    let active = true

    async function initializePortfolio() {
      const nextPortfolio = await fetchPortfolioFromServer()
      if (!active) return
      setPortfolio(nextPortfolio)
      if (typeof window !== 'undefined') {
        window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify(nextPortfolio))
      }

      try {
        const sessionResponse = await fetch(`${API_BASE}/auth/session`, { credentials: 'include' })
        if (!sessionResponse.ok) return
        const sessionPayload = (await sessionResponse.json()) as { authenticated?: boolean; csrfToken?: string }
        if (sessionPayload.authenticated && sessionPayload.csrfToken) {
          setCsrfToken(sessionPayload.csrfToken)
          setIsUnlocked(true)
          setShowEditor(true)
        }
      } catch {
        // Session is not currently available; keep site in public view.
      }
    }

    void initializePortfolio()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      const isTyping = target && (target instanceof HTMLInputElement || target instanceof HTMLTextAreaElement || target.isContentEditable)
      if (isTyping) return

      if (event.shiftKey && event.key.toLowerCase() === 'i') {
        event.preventDefault()
        setShowSecretPrompt(true)
      }

      if (event.key === 'Escape') {
        setShowSecretPrompt(false)
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [])

  const updatePortfolioState = (nextPortfolio: PortfolioData) => {
    setUndoStack((current) => [...current.slice(-9), portfolio])
    setPortfolio(nextPortfolio)
  }

  const handleUnlock = (nextCsrfToken: string) => {
    setShowSecretPrompt(false)
    setShowEditor(true)
    setIsUnlocked(true)
    setIsPreviewing(false)
    setCsrfToken(nextCsrfToken)
  }

  const handleSave = async () => {
    setIsSaving(true)
    try {
      await savePortfolioToServer(portfolio, csrfToken)
      setShowEditor(true)
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'Unable to save the portfolio right now.')
    } finally {
      setIsSaving(false)
    }
  }

  const handleUndo = () => {
    setUndoStack((current) => {
      if (current.length === 0) return current
      const previous = current[current.length - 1]
      setPortfolio(previous)
      return current.slice(0, -1)
    })
  }

  const handlePreview = () => {
    setIsPreviewing((current) => {
      const nextValue = !current
      setShowEditor(!nextValue)
      return nextValue
    })
  }

  const handleExitEditMode = async () => {
    setShowEditor(false)
    setIsUnlocked(false)
    setShowSecretPrompt(false)
    setIsPreviewing(false)
    setCsrfToken('')

    try {
      await fetch(`${API_BASE}/auth/logout`, {
        method: 'POST',
        credentials: 'include',
      })
    } catch {
      // Best-effort logout; editing access ends on the client regardless.
    }
  }

  return (
    <>
      {showSecretPrompt && !isUnlocked && <AdminAccessPanel onUnlock={handleUnlock} />}
      {isUnlocked && showEditor && <PortfolioEditor portfolio={portfolio} csrfToken={csrfToken} onClose={() => setShowEditor(false)} onUpdate={updatePortfolioState} />}
      <Navbar onSecretAccess={() => setShowSecretPrompt(true)} />
      <main>
        <Hero profileData={portfolio.profile} />
        <PortfolioCustomizeNote />
        <DoorExperience doors={portfolio.doors} />
        <WebDevelopment />
        <AppDevelopment />
        <Skills skills={portfolio.skills} />
        <Projects projects={portfolio.projects} />
        <Story />
        <Achievements achievements={portfolio.achievements} />
        <Contact socials={portfolio.socials} />
      </main>
      <Footer profile={portfolio.profile} />
      <BackToTop />
      {isUnlocked && (
        <EditModeToolbar
          isPreviewing={isPreviewing}
          isSaving={isSaving}
          onSave={handleSave}
          onPreview={handlePreview}
          onUndo={handleUndo}
          onExit={handleExitEditMode}
        />
      )}
    </>
  )
}
