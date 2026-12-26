export const process = [
  { name: 'Created', title: 'Seven branches, written seven ways', body: 'Records begin in ERP, CRM and Tally-related systems, each with its own shape.' },
  { name: 'Collected', title: 'One way in', body: 'The pipeline extracts them into a single flow.' },
  { name: 'Cleaned', title: 'One definition for every field', body: 'Cleaning, standardizing and validation give each record the same form.' },
  { name: 'Modeled', title: 'Arranged by meaning', body: 'Branch-level data becomes structured, centralized datasets.' },
  { name: 'Reported', title: 'The same records, now an answer', body: 'What started scattered across seven branches can be read on one dashboard.' },
]

/** How a scroll through the hero (0 to 1) maps to the story (0 to 1). It holds briefly at both ends. */
export const storyAt = (p: number, tall = false) => Math.max(0, Math.min(1, tall ? (p - 0.07) / 0.83 : (p - 0.01) / 0.89))
export const scrollFor = (story: number, tall = false) => (story === 0 ? 0 : tall ? 0.07 + story * 0.83 : 0.01 + story * 0.89)
