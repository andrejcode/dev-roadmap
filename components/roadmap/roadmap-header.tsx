import { cn } from 'cn'
import { ChevronDown } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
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
  const [expanded, setExpanded] = useState(false)
  const collapsed = !editing && !expanded

  return (
    <div
      data-roadmap-chrome
      data-collapsed={collapsed}
      className="group/header flex shrink-0 flex-col gap-2 py-3 max-sm:data-[collapsed=true]:gap-1 max-sm:data-[collapsed=true]:py-2 sm:py-5"
    >
      <div className="flex min-w-0 flex-col gap-3 lg:flex-row lg:items-start lg:gap-6">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <h1
              id={`${roadmap.id}-title`}
              className={cn(
                'min-w-0 font-heading text-xl font-semibold wrap-anywhere sm:text-2xl',
                !editing && 'max-sm:flex-1 max-sm:text-base',
              )}
            >
              {roadmap.title || 'New roadmap'}
            </h1>
            {visibility && <Badge variant="outline">{visibility}</Badge>}
            {!editing && (
              <Button
                variant="ghost"
                size="icon"
                className="size-10 sm:hidden"
                aria-label="Roadmap details"
                aria-expanded={expanded}
                onClick={() => setExpanded(!expanded)}
              >
                <ChevronDown className={cn(expanded && 'rotate-180')} />
              </Button>
            )}
            {!editing && expanded && <div className="basis-full sm:hidden" />}
            {roadmap.tags.map((tag) => (
              <Badge
                key={tag}
                variant="secondary"
                className={cn(collapsed && 'max-sm:hidden')}
              >
                {tag}
              </Badge>
            ))}
            {editing && <Badge>Editing</Badge>}
          </div>
          {(roadmap.description || attribution) && (
            <div
              className={cn(
                'flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm text-muted-foreground wrap-anywhere',
                collapsed && !attribution && 'max-sm:hidden',
              )}
            >
              {roadmap.description && (
                <p className={cn(collapsed && 'max-sm:hidden')}>
                  {roadmap.description}
                </p>
              )}
              {attribution}
            </div>
          )}
        </div>
        {actions && (
          <div
            role="group"
            aria-label="Roadmap actions"
            className={cn(
              'flex min-w-0 flex-wrap items-center justify-end gap-2 lg:max-w-sm max-sm:[&_button]:h-10 max-sm:[&>a]:h-10',
              collapsed && visibility && 'max-sm:hidden',
            )}
          >
            {actions}
          </div>
        )}
      </div>
      {children}
    </div>
  )
}
