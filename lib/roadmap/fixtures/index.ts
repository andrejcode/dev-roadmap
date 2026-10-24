import type { RoadmapDefinition } from '../types'
import { backendRoadmap } from './backend'
import { frontendRoadmap } from './frontend'

export const roadmaps: RoadmapDefinition[] = [frontendRoadmap, backendRoadmap]
