export const ROADMAP_TAGS = [
  'frontend',
  'backend',
  'mobile',
  'desktop',
  'fullstack',
  'devops',
  'data',
  'ai',
  'game-development',
  'security',
  'html',
  'css',
  'javascript',
  'typescript',
  'python',
  'java',
  'c',
  'cpp',
  'csharp',
  'go',
  'rust',
  'php',
  'ruby',
  'swift',
  'kotlin',
  'sql',
] as const

export type RoadmapTag = (typeof ROADMAP_TAGS)[number]

export function isRoadmapTag(value: string): value is RoadmapTag {
  return ROADMAP_TAGS.some((tag) => tag === value)
}
