export interface SceneProps {
  /** -1 as the stage enters from below, 0 when centred, 1 as it leaves. The story counts 0 to 1 instead. */
  progress: { current: number }
  /** Selected step, layer or branch, where the scene has one. */
  active?: number
  onSelect?: (i: number) => void
}

export type SceneName = 'story' | 'tower' | 'rocket' | 'car' | 'about' | 'data' | 'medallion' | 'backend' | 'flagship' | 'erp' | 'catalyst' | 'core' | 'climb' | 'align'

/** Shape and ground of each stage. The still image is rendered to the same shape. */
export const stages: Record<SceneName, { ratio: number; ground: string }> = {
  story: { ratio: 9.9 / 5.9, ground: '#ffffff' },
  tower: { ratio: 5.2 / 10, ground: '#ffffff' },
  rocket: { ratio: 9 / 14.4, ground: '#ffffff' },
  car: { ratio: 23 / 10, ground: '#ffffff' },
  about: { ratio: 6.5 / 6.1, ground: '#ffffff' },
  data: { ratio: 20.6 / 5.8, ground: '#f5f8fc' },
  medallion: { ratio: 11.2 / 6.5, ground: '#ffffff' },
  backend: { ratio: 6.3 / 8.35, ground: '#fafbfd' },
  flagship: { ratio: 18.9 / 7.4, ground: '#ffffff' },
  erp: { ratio: 7.1 / 6.3, ground: '#ffffff' },
  catalyst: { ratio: 6.4 / 5.6, ground: '#f5f8fc' },
  core: { ratio: 7.1 / 6.2, ground: '#ffffff' },
  climb: { ratio: 8.6 / 5, ground: '#ffffff' },
  align: { ratio: 1, ground: '#f5f8fc' },
}

/** The same grounds at night. They match the section colors in the stylesheet. */
const NIGHT: Record<string, string> = { '#ffffff': '#101826', '#f5f8fc': '#152032', '#fafbfd': '#121c2c' }
export const groundOf = (name: SceneName, dark: boolean) => (dark ? NIGHT[stages[name].ground] : stages[name].ground)
