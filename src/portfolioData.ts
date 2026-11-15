export const socials: [string, string][] = [
  ['LinkedIn', 'https://www.linkedin.com/in/kalai-kannan-0693a0342/'],
  ['GitHub', 'https://github.com/kalaikannan0181'],
  ['LeetCode', 'https://leetcode.com/u/kalaikannan01/'],
]

export const navItems = [
  ['Home', 'home'],
  ['Web Development', 'web-development'],
  ['App Development', 'app-development'],
  ['Skills', 'skills'],
  ['Projects', 'projects'],
  ['My Story', 'story'],
  ['Achievements', 'achievements'],
  ['Contact', 'contact'],
] as const

export const profile = {
  name: 'KALAI KANNAN',
  role: 'INFORMATION TECHNOLOGY STUDENT',
  headline: 'Building Ideas Into Digital Experiences.',
  description: 'I enjoy building digital experiences, exploring modern web technologies, and solving problems through code.',
  location: 'TAMIL NADU, INDIA',
  photo: '',
  photoAlt: 'Portrait placeholder for Kalai Kannan',
}

export const doors = [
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
]

export const projects = [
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
]

export const storyMilestones = [
  ['2024—2028', 'INFORMATION TECHNOLOGY', 'Pursuing an Information Technology degree at Nandha Engineering College.'],
  ['LEARNING', 'PROGRAMMING & THE WEB', 'Building foundations in Java, frontend development, and modern web technologies.'],
  ['BUILDING', 'CAREERGPS', 'Exploring career readiness and student opportunity discovery through an EdTech project.'],
  ['HACKATHON', 'MOZHILEARN · SIH26042', 'Participating in a Smart India Hackathon project and learning through collaboration.'],
  ['ONGOING', 'IMPROVING EVERY DAY', 'Continuing to learn, code, experiment, and improve technical skills.'],
]

export const skills = {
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
}

export const achievements = [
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
]
