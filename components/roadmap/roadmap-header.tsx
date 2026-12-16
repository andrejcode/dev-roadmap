import type { ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import type { RoadmapDefinition } from '@/lib/roadmap/types'

export function RoadmapHeader({
  roadmap,
  visibility,
  editing,
  attribution,
  actions,
  children,
}: {
  roadmap: RoadmapDefinition
  visibility?: string
  editing?: boolean
  attribution?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}) {
  return (
    <div
      data-roadmap-chrome
      className="flex shrink-0 flex-col gap-2 py-3 sm:py-5"
    >
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1
              id={`${roadmap.id}-title`}
              className="min-w-0 font-heading text-xl font-semibold wrap-anywhere sm:text-2xl"
            >
              {roadmap.title || 'New roadmap'}
            </h1>
            {visibility && <Badge variant="outline">{visibility}</Badge>}
            {roadmap.tags.map((tag) => (
              <Badge key={tag} variant="secondary">
                {tag}
              </Badge>
            ))}
            {editing && <Badge>Editing</Badge>}
          </div>
          {(roadmap.description || attribution) && (
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted-foreground wrap-anywhere">
              {roadmap.description && <p>{roadmap.description}</p>}
              {attribution}
            </div>
          )}
        </div>
        {actions && (
          <div
            role="group"
            aria-label="Roadmap actions"
            className="flex min-w-0 flex-wrap items-center justify-end gap-2 lg:max-w-sm max-sm:[&_button]:h-10 max-sm:[&>a]:h-10"
          >
            {actions}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}
