export interface Entry {
  year: string
  dates: string
  place: string
  role: string
  note?: string
  work?: { title: string; body: string }[]
  body?: string
}

export const experience: Entry[] = [
  {
    year: '2026', dates: 'March 2026 – Present', place: 'Tech Panda', role: 'Data Engineering responsibilities',
    note: 'Official designation: Full Stack Developer',
    work: [
      { title: 'Enterprise data integration', body: 'Pipelines in Python and SQL that bring ERP, CRM and Tally-related data from seven branches into one centralized view.' },
      { title: 'Centralized ERP application', body: 'Architecture and development of a Spring Boot and PostgreSQL application for the student lifecycle.' },
    ],
  },
  {
    year: '2024', dates: 'March 2024 – May 2024', place: 'GUVI', role: 'UI/UX Design Intern',
    body: 'User research, usability testing and responsive Figma prototypes for an e‑learning platform.',
  },
]

export const education: Entry[] = [
  { year: '2025', dates: 'March 2025', place: 'MEASI Institute of Information Technology', role: 'Master of Computer Applications', note: 'CGPA 8.4' },
  { year: '2023', dates: 'May 2023', place: 'New College', role: 'B.Sc. Chemistry', note: 'CGPA 8.6' },
]
