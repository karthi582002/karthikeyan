/** Development page for tuning one scene and rendering its still: /studio.html?scene=story&active=2&p=-0.4 */
import { createRoot } from 'react-dom/client'
import '@fontsource-variable/manrope'
import StageCanvas from './StageCanvas'
import type { SceneName } from './types'

const q = new URLSearchParams(location.search)
await Promise.all([500, 600, 700].map((w) => document.fonts.load(`${w} 40px "Manrope Variable"`)))
createRoot(document.getElementById('root')!).render(
  <StageCanvas
    look={{ dark: q.has('dark'), festive: q.has('festive') }} name={(q.get('scene') ?? 'story') as SceneName} active={q.has('active') ? Number(q.get('active')) : undefined} progress={{ current: Number(q.get('p') ?? 0) }}
    running still={q.has('still')} light={q.has('light')} onReady={() => { document.title = 'ready' }} onLost={() => {}}
  />,
)
