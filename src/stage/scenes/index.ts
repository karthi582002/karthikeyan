import type { ComponentType } from 'react'
import type { SceneName, SceneProps } from '../types'
import { AboutScene } from './AboutScene'
import { BackendScene } from './BackendScene'
import { DataScene } from './DataScene'
import { AlignScene, ClimbScene, CoreScene } from './ScrollScenes'
import { CarScene } from './CarScene'
import { StoryScene } from './StoryScene'
import { RocketScene } from './RocketScene'
import { TowerScene } from './TowerScene'
import { MedallionScene } from './MedallionScene'
import { CatalystScene, ErpScene } from './ProjectScenes'
import { FlagshipScene } from './FlagshipScene'

export const scenes: Record<SceneName, ComponentType<SceneProps>> = {
  story: StoryScene, tower: TowerScene, rocket: RocketScene, car: CarScene, about: AboutScene, data: DataScene, medallion: MedallionScene, backend: BackendScene,
  flagship: FlagshipScene, erp: ErpScene, catalyst: CatalystScene, core: CoreScene, climb: ClimbScene, align: AlignScene,
}
